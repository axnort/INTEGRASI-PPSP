<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class MstInventaris extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'mst_inventaris';
    protected $primaryKey = 'ID_INVENTARIS';
    public $timestamps = false;

    protected $casts = [
        'TGL_HABIS_GARANSI' => 'datetime',
        'TGL_BELI_INV' => 'datetime',
    ];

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
        
    /**
     * Relasi ke MstInventaris.
     */
    public function inventaris()
    {
        return $this->belongsTo(MstInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }
    
    /**
     * Relasi ke refKategoriBarang.
     */
    public function refKategoriBarang()
    {
        return $this->belongsTo(RefKategoriBarang::class, 'ID_KAT_BARANG', 'ID_KAT_BARANG');
    }

    /**
     * Relasi ke trPembelianInventaris.
     */
    public function trPembelianInventaris()
    {
        return $this->belongsTo(TrPembelianInventaris::class, 'ID_PEMBELIAN', 'ID_PEMBELIAN');
    }

    /**
     * Relasi ke trLaporanKerusakan.
     */
    public function trLaporanKerusakan()
    {
        return $this->belongsTo(TrLaporanKerusakan::class, 'ID_TR_LAPORAN', 'ID_TR_LAPORAN');
    }



    /**
     * Relasi ke TrPenempatanInventaris.
     */
    public function trPenempatanInventaris()
    {
        return $this->hasMany(TrPenempatanInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    /**
     * Relasi ke TrStockOpname.
     */
    public function trStockOpname()
    {
        return $this->hasMany(TrStockOpname::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    /**
     * Relasi ke TrPenghapusanInventaris.
     */
    public function trPenghapusanInventaris()
    {
        return $this->hasMany(TrPenghapusanInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    /**
     * Relasi ke dtPeminjamanInventaris.
     */
    public function dtPeminjamanInventaris()
    {
        return $this->hasMany(DtPeminjamanInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }
}
