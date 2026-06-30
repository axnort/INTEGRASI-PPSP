<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TrPenjualanCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'tr_penjualan_coffeeshop';
    protected $primaryKey = 'ID_TR_PENJUALAN';
    protected $keyType = 'int';
    public $timestamps = false;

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
        'SESSION_TOKEN',
        'LINK_BUKTI_DP',
        'LINK_BUKTI_LUNAS',
        'BUKTI_DP',
        'BUKTI_LUNAS',
    ];

    protected $casts = [
        'TGL_TR_PENJUALAN' => 'date',
        'TGL_PEMESANAN' => 'date',
        'DP_PENJUALAN' => 'float',
        'TOTAL_PENJUALAN' => 'float',
        'POTONGAN_DISKON' => 'float',
    ];

    public function jadwalCoffeeshop()
    {
        return $this->belongsTo(JadwalCoffeeshop::class, 'ID_JADWAL_COFFEESHOP', 'ID_JADWAL_COFFEESHOP');
    }

    public function diskon()
    {
        return $this->belongsTo(Diskon::class, 'ID_DISKON', 'ID_DISKON');
    }

    public function detailPenjualan()
    {
        return $this->hasMany(DtPenjualan::class, 'ID_TR_PENJUALAN', 'ID_TR_PENJUALAN');
    }

    public function keranjang()
    {
        return $this->hasMany(KeranjangCoffeeshop::class, 'ID_TR_PENJUALAN', 'ID_TR_PENJUALAN');
    }

    public function getBuktiDpAttribute()
    {
        return $this->attributes['LINK_BUKTI_DP'] ?? null;
    }

    public function setBuktiDpAttribute($value)
    {
        $this->attributes['LINK_BUKTI_DP'] = $value;
    }

    public function getBuktiLunasAttribute()
    {
        return $this->attributes['LINK_BUKTI_LUNAS'] ?? null;
    }

    public function setBuktiLunasAttribute($value)
    {
        $this->attributes['LINK_BUKTI_LUNAS'] = $value;
    }
}

