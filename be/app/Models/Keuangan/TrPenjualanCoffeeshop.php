<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class TrPenjualanCoffeeshop extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tr_penjualan_coffeeshop';
    protected $primaryKey = 'ID_TR_PENJUALAN';
    public $timestamps = false;

    protected $casts = [
        'TGL_TR_PENJUALAN' => 'datetime',
        'TGL_PEMESANAN' => 'datetime',
    ];

    protected $fillable = [
        'ID_JADWAL_COFFEESHOP',
        'ID_DISKON',
        'TGL_TR_PENJUALAN',
        'NAMA_PEMBELI',
        'TGL_PEMESANAN',
        'JENIS_PENJUALAN',
        'DP_PENJUALAN',
        'METODE_BAYAR',
        'ALAMAT_PEMBELI',
        'TOTAL_PENJUALAN',
        'POTONGAN_DISKON',
        'STATUS_TR_PENJUALAN',
    ];

    /**
     * Relasi ke jadwalCoffeeshop
     */
    public function jadwalCoffeeshop()
    {
        return $this->belongsTo(JadwalCoffeeshop::class, 'ID_JADWAL_COFFEESHOP', 'ID_JADWAL_COFFEESHOP');
    }

    /**
     * Relasi ke diskon
     */
    public function diskon()
    {
        return $this->belongsTo(Diskon::class, 'ID_DISKON', 'ID_DISKON');
    }

    /**
     * Relasi ke dtPenjualan
     */
    public function dtPenjualan()
    {
        return $this->hasMany(DtPenjualan::class, 'ID_TR_PENJUALAN', 'ID_TR_PENJUALAN');
    }
}
