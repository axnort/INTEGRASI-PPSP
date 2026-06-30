<?php

namespace App\Exports\Keuangan;

use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class LaporanKkExport implements FromView, WithColumnWidths, WithStyles
{
    protected $dataList;

    public function __construct($dataList)
    {
        $this->dataList = $dataList;
    }

    public function view(): View
    {
        return view('exports.laporan_kk_excel', [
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
            'F' => 18,  // TAHUN ANGGARAN
            'G' => 20,  // NOMINAL ANGGARAN
            'H' => 22,  // NOMINAL PENGELUARAN
            'I' => 18,  // SISA ANGGARAN
            'J' => 25,  // VALIDATOR
            'K' => 15,  // STATUS
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $lastRow = $this->dataList->count() + 7; // Row 7 is header, data starts at 8

        // Title styling (starts at B1)
        $sheet->getStyle('B1')->getFont()->setBold(true)->setSize(14);

        // Table Header (Row 7, Column B to K)
        $sheet->getStyle('B7:K7')->applyFromArray([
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

        // Table Borders (B7 down to the last row, K column)
        $sheet->getStyle('B7:K' . $lastRow)->applyFromArray([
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
