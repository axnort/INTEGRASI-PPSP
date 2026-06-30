<?php

namespace App\Exports\Keuangan;

use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class LaporanRkasExport implements FromView, WithColumnWidths, WithStyles
{
    protected $dataList;

    public function __construct($dataList)
    {
        $this->dataList = $dataList;
    }

    public function view(): View
    {
        return view('exports.laporan_rkas_excel', [
            'dataList' => $this->dataList
        ]);
    }

    public function columnWidths(): array
    {
        return [
            'A' => 3,   // Margin kiri
            'B' => 5,   // NO
            'C' => 10,  // ID RKA
            'D' => 18,  // TAHUN ANGGARAN
            'E' => 28,  // PROGRAM KERJA
            'F' => 28,  // KEGIATAN
            'G' => 15,  // KODE COA
            'H' => 25,  // NAMA COA
            'I' => 20,  // SUMBER DANA
            'J' => 8,   // QTY
            'K' => 10,  // VOLUME
            'L' => 12,  // SATUAN
            'M' => 18,  // HARGA SATUAN
            'N' => 18,  // NOMINAL
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $lastRow = $this->dataList->count() + 8; // Row 7 is header, data starts at 8, +1 for total row

        // Title styling (starts at B1)
        $sheet->getStyle('B1')->getFont()->setBold(true)->setSize(14);

        // Table Header (Row 7, Column B to N)
        $sheet->getStyle('B7:N7')->applyFromArray([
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

        // Table Borders (B7 down to the last row, N column)
        $sheet->getStyle('B7:N' . $lastRow)->applyFromArray([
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
        $sheet->getStyle('B' . $lastRow . ':N' . $lastRow)->getFont()->setBold(true);

        return [];
    }
}
