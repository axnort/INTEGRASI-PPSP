<?php

namespace App\Exports\Keuangan;

use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class KegiatanExport implements FromView, WithColumnWidths, WithStyles
{
    protected $dataList;

    public function __construct($dataList)
    {
        $this->dataList = $dataList;
    }

    public function view(): View
    {
        return view('exports.kegiatan_excel', [
            'dataList' => $this->dataList
        ]);
    }

    public function columnWidths(): array
    {
        return [
            'A' => 3,
            'B' => 3,
            'C' => 6,
            'D' => 18,
            'E' => 40,
            'F' => 40,
            'G' => 18,
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $headerRow = 7;
        $lastRow = $this->dataList->count() + 8;

        $sheet->getStyle('C1')->getFont()->setBold(true)->setSize(14);

        $sheet->getStyle("C{$headerRow}:G{$headerRow}")
            ->applyFromArray([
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

        $sheet->getStyle("C{$headerRow}:G{$lastRow}")
            ->applyFromArray([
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

        $sheet->getStyle("C{$lastRow}:G{$lastRow}")
            ->getFont()
            ->setBold(true);

        return [];
    }
}
