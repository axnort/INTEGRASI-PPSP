<?php

namespace App\Exports\Keuangan;

use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithColumnWidths;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;

class TarifExport implements FromView, WithColumnWidths, WithStyles
{
    protected $dataList;

    public function __construct($dataList)
    {
        $this->dataList = $dataList;
    }

    public function view(): View
    {
        
        return view('exports.tarif_excel', [
            'dataList' => $this->dataList
        ]);
    }

    public function columnWidths(): array
    {
        return [
            'A' => 3,   
            'B' => 3,   
            'C' => 5,  
            'D' => 30,  
            'E' => 20,  
            'F' => 18,  
            'G' => 18,  
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $headerRow = 7;
        $lastRow = $this->dataList->count() + 8;

        $sheet->getStyle('C1')->getFont()->setBold(true)->setSize(14);

        // HEADER
        $sheet->getStyle("C{$headerRow}:G{$headerRow}")->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['argb' => 'FFFFFFFF']
            ],
            'fill' => [
                'fillType' => \PhpOffice\PhpSpreadsheet\Style\Fill::FILL_SOLID,
                'startColor' => ['argb' => 'FF4472C4'],
            ],
            'alignment' => [
                'horizontal' => \PhpOffice\PhpSpreadsheet\Style\Alignment::HORIZONTAL_CENTER,
                'vertical' => \PhpOffice\PhpSpreadsheet\Style\Alignment::VERTICAL_CENTER,
                'wrapText' => true,
            ],
        ]);

        // BORDER
        $sheet->getStyle("C{$headerRow}:G{$lastRow}")
            ->applyFromArray([
                'borders' => [
                    'allBorders' => [
                        'borderStyle' => \PhpOffice\PhpSpreadsheet\Style\Border::BORDER_THIN,
                        'color' => ['argb' => 'FF000000'],
                    ],
                ],
            ]);

        // TOTAL ROW
        $sheet->getStyle("C{$lastRow}:G{$lastRow}")
            ->getFont()
            ->setBold(true);

        return [];
    }

    // public function collection()
    // {
    //     return $this->dataList;
    // }

    // public function headings(): array
    // {
    //     return [
    //         'No',
    //         'Jenis Tarif',
    //         'Tahun Anggaran',
    //         'Nominal',
    //         'Tanggal Penetapan',
    //     ];
    // }

    // public function map($item): array
    // {
    //     static $rowNumber = 0;
    //     $rowNumber++;

    //     return [
    //         $rowNumber,
    //         $item->jenisTarif->DESKRIPSI_JENIS_TARIF ?? '-',
    //         $item->tahunAnggaran->DESKRIPSI_TAHUN_ANGGARAN ?? '-',
    //         number_format($item->NOMINAL, 0, ',', '.'),
    //         $item->TGL_PENETAPAN ? $item->TGL_PENETAPAN->format('d-m-Y') : '-',
    //     ];
    // }
}
