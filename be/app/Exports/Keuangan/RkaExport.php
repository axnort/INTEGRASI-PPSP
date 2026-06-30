<?php

namespace App\Exports\Keuangan;

use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class RkaExport implements FromView, WithColumnWidths, WithStyles
{
    protected $rkaList;

    public function __construct($rkaList)
    {
        $this->rkaList = $rkaList;
    }

    public function view(): View
    {
        return view('exports.rka_excel', [
            'rkaList' => $this->rkaList
        ]);
    }

    public function columnWidths(): array
    {
        return [
            'A' => 3,   // Margin kiri
            'B' => 3,   // Margin kiri
            'C' => 5,   // NO
            'D' => 20,  // KODE TUJUAN
            'E' => 12,  // KODE AKUN
            'F' => 45,  // PROGRAM KEGIATAN
            'G' => 8,   // QTY
            'H' => 15,  // HARGA SATUAN
            'I' => 10,  // VOLUME
            'J' => 12,  // SATUAN
            'K' => 15,  // JUMLAH
            'L' => 15,  // ORANGTUA SISWA
            'M' => 15,  // BOSNAS
            'N' => 15,  // BOSDA
            'O' => 15,  // APBN
            'P' => 15,  // APBD
            'Q' => 15,  // YAYASAN
            'R' => 15,  // LAIN-LAIN
            'S' => 15,  // NOMINAL
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $lastRow = $this->rkaList->count() + 10; // Row 9 is header, data starts at 10, plus total row

        // Title styling (starts at C1)
        $sheet->getStyle('C1')->getFont()->setBold(true)->setSize(14);
        
        // Table Header (Row 9, Column C to S)
        $sheet->getStyle('C9:S9')->applyFromArray([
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

        // Table Borders (C9 down to the last row, S column)
        $sheet->getStyle('C9:S' . $lastRow)->applyFromArray([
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
        $sheet->getStyle('C' . $lastRow . ':S' . $lastRow)->getFont()->setBold(true);

        return [];
    }
}
