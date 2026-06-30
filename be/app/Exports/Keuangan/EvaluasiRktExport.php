<?php

namespace App\Exports\Keuangan;

use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Border;

class EvaluasiRktExport implements FromCollection, WithHeadings, WithEvents
{
    protected $dataList;
    protected $parameters;

    public function __construct($dataList)
    {
        $this->dataList = $dataList;

        $this->parameterColumns = $dataList
            ->map(fn ($item) => optional($item->refPm)->NAMA_PM)
            ->filter()
            ->unique()
            ->values();
    }

    public function headings(): array
    {
        return array_merge([
            'NO',
            'KODE COA',
            'DESKRIPSI COA',
            'PROGRAM KERJA (RKT)',
            'KEGIATAN',
            'SASARAN',
            'INDIKATOR',
            'ANGGARAN',
            'PENANGGUNG JAWAB',
            'WAKTU',
            'KELUARAN',
        ], $this->parameterColumns->toArray());
    }

    public function collection()
    {
        return $this->dataList
            ->groupBy('ID_PROGRAM_KERJA')
            ->values()
            ->map(function ($rows, $index) {

                $first = $rows->first();

                $rkt = $first->programKerja;

                $row = [
                    'NO' => $index + 1,

                    'KODE COA' => optional($rkt->coa)->KODE_COA ?? '',
                    'DESKRIPSI COA' => optional($rkt->coa)->DESKRIPSI_COA ?? '',

                    'PROGRAM KERJA (RKT)' => $rkt->PROGRAM_KERJA ?? '',
                    'KEGIATAN' => optional($rkt->kegiatan)->DESKRIPSI_KEGIATAN ?? '',
                    'SASARAN' => $rkt->SASARAN ?? '',
                    'INDIKATOR' => $rkt->INDIKATOR ?? '',

                    'ANGGARAN' => $rkt->TOTAL_PROGKER ?? '',

                    'PENANGGUNG JAWAB' =>
                        optional($rkt->penanggungJawab)->NAMA_LENGKAP_GELAR
                            ?: optional($rkt->penanggungJawab)->NAMA_KARYAWAN
                            ?: '',

                    'WAKTU' =>
                        ($rkt->WAKTU_AWAL?->format('d/m/Y') ?? '')
                        . ($rkt->WAKTU_AKHIR
                            ? ' - '.$rkt->WAKTU_AKHIR->format('d/m/Y')
                            : ''),

                    'KELUARAN' => $rkt->KELUARAN_PROGKER ?? '',
                ];

                foreach ($this->parameterColumns as $column) {
                    $row[$column] = '';
                }

                foreach ($rows as $item) {
                    $parameter = optional($item->refPm)->NAMA_PM;

                    if ($parameter) {
                        $row[$parameter] = $item->DESKRIPSI_TR_PM;
                    }
                }

                return $row;
            });
    }
    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {

                $sheet = $event->sheet->getDelegate();

                $highestColumn = $sheet->getHighestColumn();
                $highestRow = $sheet->getHighestRow();

                // Header style
                $sheet->getStyle("A1:{$highestColumn}1")->applyFromArray([
                    'font' => [
                        'bold' => true,
                    ],
                    'fill' => [
                        'fillType' => Fill::FILL_SOLID,
                        'startColor' => ['rgb' => '93C47D'],
                    ],
                    'alignment' => [
                        'horizontal' => Alignment::HORIZONTAL_CENTER,
                        'vertical' => Alignment::VERTICAL_CENTER,
                        'wrapText' => true,
                    ],
                ]);

                $sheet->getStyle("H2:H{$highestRow}")
                    ->getNumberFormat()
                    ->setFormatCode('"Rp" #,##0.00');

                // Borders for entire table
                $sheet->getStyle("A1:{$highestColumn}{$highestRow}")
                    ->getBorders()
                    ->getAllBorders()
                    ->setBorderStyle(Border::BORDER_THIN);

                // NO & KODE COA
                $sheet->getColumnDimension('A')->setWidth(5);
                $sheet->getColumnDimension('B')->setWidth(6);

                // Everything else
                $highestColumnIndex = Coordinate::columnIndexFromString($highestColumn);

                for ($i = 3; $i <= $highestColumnIndex; $i++) {
                    $col = Coordinate::stringFromColumnIndex($i);

                    $sheet->getColumnDimension($col)->setWidth(20);
                }

                $sheet->getColumnDimension('J')->setWidth(16);

                // Wrap text everywhere
                $sheet->getStyle("A1:{$highestColumn}{$highestRow}")
                    ->getAlignment()
                    ->setWrapText(true);

                // Align top so multi-line cells look nicer
                $sheet->getStyle("A1:{$highestColumn}{$highestRow}")
                    ->getAlignment()
                    ->setVertical(Alignment::VERTICAL_TOP);

                // Auto-height rows
                foreach (range(1, $highestRow) as $row) {
                    $sheet->getRowDimension($row)->setRowHeight(-1);
                }

                for ($row = 2; $row <= $highestRow; $row++) {
                    for ($col = 12; $col <= $highestColumnIndex; $col++) {

                        $columnLetter = Coordinate::stringFromColumnIndex($col);
                        $value = trim((string) $sheet->getCell($columnLetter . $row)->getValue());

                        if ($value === '') {
                            $sheet->getStyle($columnLetter . $row)
                                ->getFill()
                                ->setFillType(Fill::FILL_SOLID)
                                ->getStartColor()
                                ->setRGB('BFBFBF');
                        }
                    }
                }
            },
        ];
    }
}
