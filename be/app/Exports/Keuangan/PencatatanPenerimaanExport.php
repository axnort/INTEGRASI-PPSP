<?php

namespace App\Exports\Keuangan;

use Maatwebsite\Excel\Concerns\FromCollection;
use Maatwebsite\Excel\Concerns\WithHeadings;
use Maatwebsite\Excel\Concerns\WithMapping;

class PencatatanPenerimaanExport implements FromCollection, WithHeadings, WithMapping
{
    protected $penerimaanList;

    public function __construct($penerimaanList)
    {
        $this->penerimaanList = $penerimaanList;
    }

    public function collection()
    {
        return $this->penerimaanList;
    }

    public function headings(): array
    {
        return [
            'No',
            'ID Penerimaan',
            'Kategori Penerimaan',
            'Sumber Dana',
            'Deskripsi',
            'Tanggal',
            'Jumlah',
            'Saldo',
            'Penerima',
        ];
    }

    public function map($penerimaan): array
    {
        static $rowNumber = 0;
        $rowNumber++;

        return [
            $rowNumber,
            $penerimaan->ID_TR_PENERIMAAN,
            optional($penerimaan->refPenerimaan)->DESKRIPSI_REF_PENERIMAAN ?? '-',
            optional($penerimaan->sumberDana)->DESKRIPSI_REF_PENERIMAAN ?? '-',
            $penerimaan->DESKRIPSI_TR_PENERIMAAN ?? '-',
            $penerimaan->TANGGAL_TR_PENERIMAAN,
            (double) $penerimaan->JUMLAH_TR_PENERIMAAN,
            (double) ($penerimaan->SALDO ?? 0),
            optional($penerimaan->penerima)->NAMA_KARYAWAN ?? '-',
        ];
    }
}
