<?php

namespace App\Exports\Keuangan;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;
use Maatwebsite\Excel\Concerns\WithStyles;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Alignment;

class FpdExport implements FromCollection, WithHeadings, WithMapping, WithStyles
{
    protected $fpdList;
    protected int $rowNumber = 0;

    public function __construct($fpdList)
    {
        $this->fpdList = $fpdList;
    }

    public function collection()
    {
        $this->rowNumber = 0;
        return $this->fpdList;
    }

    public function headings(): array
    {
        return [
            'No',
            'ID FPD',
            'Tanggal FPD',
            'Program Kerja',
            'Kegiatan',
            'Kode COA',
            'Penanggung Jawab',
            'Pagu Anggaran',
            'Nominal FPD',
            'Sisa Pagu',
            'Validator',
            'Status',
        ];
    }

    public function map($fpd): array
    {
        $this->rowNumber++;

        return [
            $this->rowNumber,
            $fpd->ID_FPD,
            optional($fpd->TGL_FPD)->format('d-m-Y') ?? '-',
            optional($fpd->programKerja)->PROGRAM_KERJA ?? '-',
            optional(optional($fpd->programKerja)->kegiatan)->DESKRIPSI_KEGIATAN ?? '-',
            optional(optional($fpd->programKerja)->coa)->KODE_COA ?? '-',
            optional(optional($fpd->programKerja)->penanggungJawab)->NAMA_LENGKAP_GELAR
                ?: (optional(optional($fpd->programKerja)->penanggungJawab)->NAMA_KARYAWAN
                ?: optional($fpd->programKerja)->NIP_PENANGGUNG_JAWAB ?? '-'),
            (float) $fpd->NOMINAL_ANGGARAN,
            (float) $fpd->NOMINAL_FPD,
            (float) $fpd->NOMINAL_SISA,
            optional($fpd->validator)->NAMA_LENGKAP_GELAR
                ?: (optional($fpd->validator)->NAMA_KARYAWAN ?? '-'),
            $fpd->status,
        ];
    }

    public function styles(Worksheet $sheet)
    {
        $lastRow = $this->fpdList->count() + 1;
        $lastColumn = Coordinate::stringFromColumnIndex(count($this->headings()));

        $sheet->getStyle("A1:{$lastColumn}1")->applyFromArray([
            'font' => [
                'bold' => true,
                'color' => ['argb' => 'FFFFFFFF'],
            ],
            'fill' => [
                'fillType' => Fill::FILL_SOLID,
                'startColor' => ['argb' => 'FF4472C4'],
            ],
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
            ],
        ]);

        $sheet->getStyle("A1:{$lastColumn}{$lastRow}")->applyFromArray([
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_THIN,
                    'color' => ['argb' => 'FF000000'],
                ],
            ],
        ]);

        return [];
    }
}