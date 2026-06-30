<?php

namespace App\Exports\Keuangan;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\NumberFormat;

class YayasanExport implements WithEvents
{
    private Collection $transactions;
    private float $totalMasuk;
    private float $totalKeluar;
    private float $saldo;
    private string $taLabel;

    public function __construct(
        Collection $transactions,
        float $totalMasuk,
        float $totalKeluar,
        float $saldo,
        string $taLabel = 'semua'
    ) {
        $this->transactions = $transactions;
        $this->totalMasuk = $totalMasuk;
        $this->totalKeluar = $totalKeluar;
        $this->saldo = $saldo;
        $this->taLabel = $taLabel;
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet;

                /*
                =====================================
                TITLE (Row 1-3)
                =====================================
                */
                $sheet->mergeCells('B1:G1');
                $sheet->setCellValue('B1', 'LAPORAN KEUANGAN YAYASAN');

                $sheet->mergeCells('B2:G2');
                $sheet->setCellValue('B2', 'SMK BOPKRI 2 YOGYAKARTA');

                $sheet->mergeCells('B3:G3');
                $sheet->setCellValue('B3', 'Tahun Anggaran: ' . $this->taLabel);

                $sheet->getStyle('B1:B2')->applyFromArray([
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
                    'font' => ['bold' => true, 'size' => 14],
                ]);

                $sheet->getStyle('B3')->applyFromArray([
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
                    'font' => ['bold' => true, 'size' => 11, 'italic' => true],
                ]);

                /*
                =====================================
                TABLE HEADER (Row 5)
                =====================================
                */
                $headers = [
                    'B' => 'NO',
                    'C' => 'TIPE',
                    'D' => 'KETERANGAN / ITEM',
                    'E' => 'TANGGAL',
                    'F' => 'PETUGAS',
                    'G' => 'MASUK (BKM)',
                    'H' => 'KELUAR (BKK)',
                ];

                foreach ($headers as $col => $label) {
                    $sheet->setCellValue("{$col}5", $label);
                }

                $headerStyle = [
                    'alignment' => [
                        'horizontal' => Alignment::HORIZONTAL_CENTER,
                        'vertical' => Alignment::VERTICAL_CENTER,
                        'wrapText' => true,
                    ],
                    'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => 'FFFFFF']],
                    'fill' => [
                        'fillType' => Fill::FILL_SOLID,
                        'startColor' => ['rgb' => '2D5F2D'],
                    ],
                    'borders' => [
                        'allBorders' => ['borderStyle' => Border::BORDER_THIN],
                    ],
                ];

                $sheet->getStyle('B5:H5')->applyFromArray($headerStyle);

                /*
                =====================================
                DATA ROWS
                =====================================
                */
                $row = 6;
                $no = 0;

                foreach ($this->transactions as $trx) {
                    $no++;
                    $sheet->setCellValue("B{$row}", $no);
                    $sheet->setCellValue("C{$row}", $trx['type']);
                    $sheet->setCellValue("D{$row}", $trx['label']);
                    $sheet->setCellValue("E{$row}", $trx['tanggal']);
                    $sheet->setCellValue("F{$row}", $trx['petugas'] ?? '-');

                    if ($trx['type'] === 'BKM') {
                        $sheet->setCellValue("G{$row}", (float) $trx['nominal']);
                        $sheet->setCellValue("H{$row}", 0);
                    } else {
                        $sheet->setCellValue("G{$row}", 0);
                        $sheet->setCellValue("H{$row}", (float) $trx['nominal']);
                    }

                    // Alternate row coloring
                    if ($no % 2 === 0) {
                        $sheet->getStyle("B{$row}:H{$row}")->applyFromArray([
                            'fill' => [
                                'fillType' => Fill::FILL_SOLID,
                                'startColor' => ['rgb' => 'F2F2F2'],
                            ],
                        ]);
                    }

                    // BKM rows get green tint on type column, BKK get red tint
                    if ($trx['type'] === 'BKM') {
                        $sheet->getStyle("C{$row}")->applyFromArray([
                            'font' => ['bold' => true, 'color' => ['rgb' => '1B7A1B']],
                        ]);
                    } else {
                        $sheet->getStyle("C{$row}")->applyFromArray([
                            'font' => ['bold' => true, 'color' => ['rgb' => 'CC3333']],
                        ]);
                    }

                    $row++;
                }

                /*
                =====================================
                TOTALS SECTION
                =====================================
                */
                $totalRow = $row;

                // Total Masuk row
                $sheet->mergeCells("B{$totalRow}:F{$totalRow}");
                $sheet->setCellValue("B{$totalRow}", 'TOTAL MASUK (BKM)');
                $sheet->setCellValue("G{$totalRow}", $this->totalMasuk);
                $sheet->setCellValue("H{$totalRow}", '');

                $sheet->getStyle("B{$totalRow}:H{$totalRow}")->applyFromArray([
                    'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => '1B7A1B']],
                    'fill' => [
                        'fillType' => Fill::FILL_SOLID,
                        'startColor' => ['rgb' => 'D5F5D5'],
                    ],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_RIGHT],
                    'borders' => [
                        'allBorders' => ['borderStyle' => Border::BORDER_THIN],
                    ],
                ]);

                $totalRow++;

                // Total Keluar row
                $sheet->mergeCells("B{$totalRow}:F{$totalRow}");
                $sheet->setCellValue("B{$totalRow}", 'TOTAL KELUAR (BKK)');
                $sheet->setCellValue("G{$totalRow}", '');
                $sheet->setCellValue("H{$totalRow}", $this->totalKeluar);

                $sheet->getStyle("B{$totalRow}:H{$totalRow}")->applyFromArray([
                    'font' => ['bold' => true, 'size' => 10, 'color' => ['rgb' => 'CC3333']],
                    'fill' => [
                        'fillType' => Fill::FILL_SOLID,
                        'startColor' => ['rgb' => 'FDDDDD'],
                    ],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_RIGHT],
                    'borders' => [
                        'allBorders' => ['borderStyle' => Border::BORDER_THIN],
                    ],
                ]);

                $totalRow++;

                // Saldo row
                $sheet->mergeCells("B{$totalRow}:F{$totalRow}");
                $sheet->setCellValue("B{$totalRow}", 'SALDO AKHIR (MASUK - KELUAR)');
                $sheet->mergeCells("G{$totalRow}:H{$totalRow}");
                $sheet->setCellValue("G{$totalRow}", $this->saldo);

                $sheet->getStyle("B{$totalRow}:H{$totalRow}")->applyFromArray([
                    'font' => ['bold' => true, 'size' => 11, 'color' => ['rgb' => '1A1A8C']],
                    'fill' => [
                        'fillType' => Fill::FILL_SOLID,
                        'startColor' => ['rgb' => 'D6D6F5'],
                    ],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_RIGHT],
                    'borders' => [
                        'allBorders' => ['borderStyle' => Border::BORDER_THIN],
                    ],
                ]);

                /*
                =====================================
                STYLE DATA AREA
                =====================================
                */
                $lastDataRow = max($row - 1, 6);

                $sheet->getStyle("B6:H{$lastDataRow}")->applyFromArray([
                    'alignment' => [
                        'vertical' => Alignment::VERTICAL_CENTER,
                        'wrapText' => true,
                    ],
                    'borders' => [
                        'allBorders' => ['borderStyle' => Border::BORDER_THIN],
                    ],
                    'font' => ['size' => 9],
                ]);

                // Number format for Masuk & Keluar columns
                $sheet->getStyle("G6:H{$totalRow}")
                    ->getNumberFormat()
                    ->setFormatCode('#,##0');

                // Center-align NO, TIPE, TANGGAL columns
                $sheet->getStyle("B6:B{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                $sheet->getStyle("C6:C{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                $sheet->getStyle("E6:E{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);

                // Right-align nominal columns
                $sheet->getStyle("G6:G{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
                $sheet->getStyle("H6:H{$lastDataRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);

                // Column widths
                $widths = [
                    'B' => 5,
                    'C' => 8,
                    'D' => 40,
                    'E' => 14,
                    'F' => 22,
                    'G' => 18,
                    'H' => 18,
                ];

                foreach ($widths as $col => $width) {
                    $sheet->getColumnDimension($col)->setWidth($width);
                }
            },
        ];
    }
}