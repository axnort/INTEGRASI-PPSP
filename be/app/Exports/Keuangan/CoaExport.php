<?php

namespace App\Exports\Keuangan;

use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class CoaExport implements FromView, WithColumnWidths, WithStyles
{
    protected $coaList;

    public function __construct($coaList)
    {
        $this->coaList = $coaList;
    }

    public function view(): View
    {
        return view('exports.coa_excel', [
            'coaList' => $this->coaList
        ]);
    }

    public function columnWidths(): array
    {
        return [
            'A' => 3,   // Margin kiri
            'B' => 3,   // Margin kiri
            'C' => 5,   // NO
            'D' => 10,  // ID COA
            'E' => 12,  // PARENT ID
            'F' => 15,  // KODE COA
            'G' => 40,  // DESKRIPSI COA
            'H' => 15,  // KODE PARENT
            'I' => 40,  // DESKRIPSI PARENT
            'J' => 12,  // DIGUNAKAN
        ];
    }

    public function styles(Worksheet $sheet)
    {
        // First table = 5 rows, gap row = 1, so header is at row 7, data starts at row 8
        $lastRow = $this->coaList->count() + 7;

        // Title styling (starts at C1)
        $sheet->getStyle('C1')->getFont()->setBold(true)->setSize(14);

        // Table Header (Row 7, Column C to J)
        $sheet->getStyle('C7:J7')->applyFromArray([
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

        // Table Borders (C7 down to the last data row)
        $sheet->getStyle('C7:J' . $lastRow)->applyFromArray([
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

        return [];
    }
}
