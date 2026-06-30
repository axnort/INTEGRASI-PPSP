<?php

namespace App\Exports\Keuangan;

use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class LaporanKmExport implements FromView, WithColumnWidths, WithStyles
{
    protected $dataList;

    public function __construct($dataList)
    {
        $this->dataList = $dataList;
    }

    public function view(): View
    {
        return view('exports.laporan_km_excel', [
            'dataList' => $this->dataList
        ]);
    }

    public function columnWidths(): array
    {
        return [
            'A' => 3,   // Margin kiri
            'B' => 5,   // NO
            'C' => 15,  // ID TRANSAKSI
            'D' => 15,  // TANGGAL
            'E' => 25,  // KATEGORI PENERIMAAN
            'F' => 22,  // SUMBER DANA
            'G' => 35,  // DESKRIPSI
            'H' => 18,  // JUMLAH
            'I' => 25,  // PENERIMA
            'J' => 18,  // STATUS VALIDASI
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $lastRow = $this->dataList->count() + 7; // Row 7 is header, data starts at 8

        // Title styling (starts at B1)
        $sheet->getStyle('B1')->getFont()->setBold(true)->setSize(14);

        // Table Header (Row 7, Column B to J)
        $sheet->getStyle('B7:J7')->applyFromArray([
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

        // Table Borders (B7 down to the last row, J column)
        $sheet->getStyle('B7:J' . $lastRow)->applyFromArray([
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
