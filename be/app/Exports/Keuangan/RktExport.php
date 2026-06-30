<?php

namespace App\Exports\Keuangan;

use App\Models\Keuangan\RefTa;
use Carbon\Carbon;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithCustomStartCell;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;

class RktExport implements FromCollection, WithEvents, WithCustomStartCell, WithColumnWidths
{
    protected Collection $rktList;

    public function __construct($rktList)
    {
        $this->rktList = collect($rktList);
    }

    public function collection(): Collection
    {
        return $this->rktList->values()->map(function ($item, $index) {
            return [
                $index + 1,
                $item->PROGRAM_KERJA ?? '-',
                optional($item->kegiatan)->DESKRIPSI_KEGIATAN ?? '-',
                $item->INDIKATOR ?? '-',
                $item->SASARAN ?? '-',
                optional($item->penanggungJawab)->NAMA_LENGKAP_GELAR
                    ?: optional($item->penanggungJawab)->NAMA_KARYAWAN
                    ?: ($item->NIP_PENANGGUNG_JAWAB ?? '-'),
                (float) ($item->TOTAL_PROGKER ?? 0),
                $this->formatPeriode($item->WAKTU_AWAL ?? null, $item->WAKTU_AKHIR ?? null),
                $item->KELUARAN_PROGKER ?? '-',
                $this->formatKeterangan($item),
            ];
        });
    }

    public function startCell(): string
    {
        return 'A7';
    }

    public function columnWidths(): array
    {
        return [
            'A' => 6, 'B' => 30, 'C' => 30, 'D' => 34, 'E' => 26,
            'F' => 24, 'G' => 16, 'H' => 18, 'I' => 34, 'J' => 26,
        ];
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
                $dataStartRow = 7;
                $headerRow = 6;
                $lastDataRow = max($dataStartRow, $dataStartRow + $this->rktList->count() - 1);
                $totalRow = $lastDataRow + 1;

                $titleYear = $this->resolveTitleYear();

                // Header Judul
                $sheet->mergeCells('A1:J3');
                $sheet->setCellValue(
                    'A1',
                    "RENCANA KERJA TAHUNAN UNIT SEKOLAH\nSMK BOPKRI 2 YOGYAKARTA\n{$titleYear}"
                );

                $sheet->mergeCells('A4:J4');

                $headers = [
                    'A6' => 'NO', 'B6' => 'PROGRAM', 'C6' => 'KEGIATAN', 'D6' => 'INDIKATOR',
                    'E6' => 'SASARAN', 'F6' => 'PENANGGUNG JAWAB', 'G6' => 'ANGGARAN',
                    'H6' => 'WAKTU', 'I6' => 'KELUARAN', 'J6' => 'KETERANGAN',
                ];

                foreach ($headers as $cell => $value) {
                    $sheet->setCellValue($cell, $value);
                }

                $sheet->mergeCells("A{$totalRow}:F{$totalRow}");
                $sheet->setCellValue("A{$totalRow}", 'TOTAL');
                $sheet->setCellValue("G{$totalRow}", '=SUM(G7:G' . $lastDataRow . ')');

                // Styling
                $sheet->getStyle('A1:J3')->applyFromArray([
                    'font' => ['bold' => true, 'size' => 14],
                    'alignment' => [
                        'horizontal' => Alignment::HORIZONTAL_CENTER,
                        'vertical' => Alignment::VERTICAL_CENTER,
                        'wrapText' => true,
                    ],
                ]);

                $sheet->getStyle("A{$headerRow}:J{$headerRow}")->applyFromArray([
                    'font' => ['bold' => true],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '00FF00']],
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN]],
                ]);

                $sheet->getStyle("A{$dataStartRow}:J{$totalRow}")->applyFromArray([
                    'alignment' => ['vertical' => Alignment::VERTICAL_TOP, 'wrapText' => true],
                    'borders' => ['allBorders' => ['borderStyle' => Border::BORDER_THIN]],
                ]);

                $sheet->getStyle("G{$dataStartRow}:G{$totalRow}")
                    ->getNumberFormat()
                    ->setFormatCode(NumberFormat::FORMAT_NUMBER_COMMA_SEPARATED1);

                $sheet->freezePane('A7');
                $sheet->getRowDimension(1)->setRowHeight(65); 
            },
        ];
    }

    private function resolveTitleYear(): string
    {
        // Ambil data TA yang sedang aktif
        $ta = RefTa::where('IS_CURRENT', 1)->first();

        $namaTahun = optional($ta)->TAHUN_ANGGARAN
            ?? optional($ta)->KETERANGAN
            ?? optional($ta)->NAMA_TA
            ?? optional($this->rktList->first()?->tahunAnggaran)->TAHUN_ANGGARAN // Fallback dari relasi
            ?? date('Y');

        $output = strtoupper((string) $namaTahun);

        // Jika data dari DB sudah mengandung kata "TAHUN", langsung kembalikan
        if (str_contains($output, 'TAHUN')) {
            return $output;
        }

        return "TAHUN ANGGARAN " . $output;
    }

    private function formatPeriode($waktuAwal, $waktuAkhir): string
    {
        if (!$waktuAwal && !$waktuAkhir) return '-';
        $awal = $this->formatTanggal($waktuAwal);
        $akhir = $this->formatTanggal($waktuAkhir);
        return ($awal === $akhir) ? $awal : trim("{$awal} - {$akhir}", ' -');
    }

    private function formatTanggal($tanggal): string
    {
        if (!$tanggal) return '-';
        try {
            return Carbon::parse($tanggal)->translatedFormat('F Y');
        } catch (\Throwable $e) {
            return (string) $tanggal;
        }
    }

    private function formatKeterangan($item): string
    {
        $parent = optional(optional($item->kegiatan)->parent)->DESKRIPSI_KEGIATAN;
        if ($parent) return 'Beririsan dengan ' . $parent;
        if (optional($item->coa)->DESKRIPSI_COA) return 'Sumber pembiayaan: ' . $item->coa->DESKRIPSI_COA;
        return '-';
    }
}