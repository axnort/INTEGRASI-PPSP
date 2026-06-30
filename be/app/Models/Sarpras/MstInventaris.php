<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class MstInventaris extends Model
{
    use HasFactory;

    public $timestamps = false;
    protected $table = 'mst_inventaris';
    protected $primaryKey = 'ID_INVENTARIS';
    public $incrementing = false;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_INVENTARIS',
        'ID_KAT_BARANG',
        'ID_PEMBELIAN',
        'ID_TR_LAPORAN',
        'KODE_INVENTARIS',
        'NAMA_INVENTARIS',
        'NILAI_INVENTARIS',
        'TGL_HABIS_GARANSI',
        'LINK_FOTO_BARANG',
        'MEREK_INV',
        'NO_SERI_INV',
        'DIMENSI_INV',
        'KETERANGAN_INV',
        'TGL_BELI_INV',
        'KONDISI_TERAKHIR_INV',
        'STATUS_INV',
        'IS_DELETE',
    ];

    public function kategoriBarang()
    {
        return $this->belongsTo(RefKategoriBarang::class, 'ID_KAT_BARANG', 'ID_KAT_BARANG');
    }

    public function pembelianInventaris()
    {
        return $this->belongsTo(TrPembelianInventaris::class, 'ID_PEMBELIAN', 'ID_PEMBELIAN');
    }

    public function laporanKerusakan()
    {
        return $this->belongsTo(TrLaporanKerusakan::class, 'ID_TR_LAPORAN', 'ID_TR_LAPORAN');
    }

    public function penghapusanInventaris()
    {
        return $this->hasMany(TrPenghapusanInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    public function stockOpname()
    {
        return $this->hasMany(TrStockOpname::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    public function penempatanInventaris()
    {
        return $this->hasMany(TrPenempatanInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    public function detailPeminjaman()
    {
        return $this->hasMany(DtPeminjamanInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }
}
