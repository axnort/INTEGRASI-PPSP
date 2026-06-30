<?php

namespace App\Exports\Keuangan;

use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class LaporanKasUmumExport implements FromView, WithColumnWidths, WithStyles
{
    protected $dataList;

    public function __construct($dataList)
    {
        $this->dataList = $dataList;
    }

    public function view(): View
    {
        return view('exports.laporan_kas_umum_excel', [
            'dataList' => $this->dataList
        ]);
    }

    public function columnWidths(): array
    {
        return [
            'A' => 3,   // Margin kiri
            'B' => 5,   // NO
            'C' => 12,  // ID FPD
            'D' => 15,  // TANGGAL
            'E' => 30,  // PROGRAM KERJA
            'F' => 20,  // PAGU ANGGARAN
            'G' => 22,  // PENGELUARAN / FPD
            'H' => 20,  // SISA ANGGARAN
            'I' => 12,  // JENIS KAS
            'J' => 25,  // DIVALIDASI OLEH
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $hasTotal = $this->dataList->count() > 0;
        $lastRow = $this->dataList->count() + 8 + ($hasTotal ? 1 : 0); // Row 8 is header, data starts at 9, +1 for total row

        // Title styling (starts at B1)
        $sheet->getStyle('B1')->getFont()->setBold(true)->setSize(14);

        // Table Header (Row 8, Column B to J)
        $sheet->getStyle('B8:J8')->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['argb' => 'FFFFFFFF'],
            ],
            'fill' => [
                'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                'startColor' => [
                    'argb' => 'FF4472C4',
                ],
            ],
            'alignment' => [
                'horizontal' => \PhpOffice\PhpSpreadsheet\Style\Alignment::HORIZONTAL_CENTER,
                'vertical' => \PhpOffice\PhpSpreadsheet\Style\Alignment::VERTICAL_CENTER,
                'wrapText' => true,
            ],
        ]);

        // Table Borders (B8 down to the last row, J column)
        $sheet->getStyle('B8:J' . $lastRow)->applyFromArray([
            'borders' => [
                'allBorders' => [
                    'borderStyle' => \PhpOffice\PhpSpreadsheet\Style\Border::BORDER_THIN,
                    'color' => ['argb' => 'FF000000'],
                ],
            ],
            'alignment' => [
                'vertical' => \PhpOffice\PhpSpreadsheet\Style\Alignment::VERTICAL_TOP,
                'wrapText' => true,
            ],
        ]);

        // Bold Total Row (last row)
        if ($hasTotal) {
            $sheet->getStyle('B' . $lastRow . ':J' . $lastRow)->getFont()->setBold(true);
        }

        return [];
    }
}
