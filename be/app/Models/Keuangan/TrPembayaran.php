<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;
use App\Models\Karyawan;
use App\Models\Siswa;

class TrPembayaran extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tr_pembayaran';
    protected $primaryKey = 'ID_PEMBAYARAN';
    public $incrementing = false;
    public $timestamps = false;

    protected $casts = [
        'TGL_BAYAR' => 'datetime',
    ];

    protected $fillable = [
        'ID_PEMBAYARAN',
        'ID_SISWA_TETAP',
        'KODE_TA',
        'ID_METODE_PEMBAYARAN',
        'ID_TAGIHAN_SISWA',
        'TGL_BAYAR',
        'JUMLAH_BAYAR',
        'LINK_BUKTI_BAYAR',
        'NIP_VALIDATOR_PEMBAYARAN',
    ];

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function tahunAkademik()
    {
        return $this->belongsTo(RefTa::class, 'KODE_TA', 'KODE_TA');
    }

    public function metodePembayaran()
    {
        return $this->belongsTo(RefMetodePembayaran::class, 'ID_METODE_PEMBAYARAN', 'ID_METODE_PEMBAYARAN');
    }

    public function tagihanSiswa()
    {
        return $this->belongsTo(TagihanSiswa::class, 'ID_TAGIHAN_SISWA', 'ID_TAGIHAN_SISWA');
    }

    public function validator()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_PEMBAYARAN', 'NIP_KARYAWAN');
    }

    public function cicilans()
    {
        return $this->hasMany(TrCicilan::class, 'ID_PEMBAYARAN', 'ID_PEMBAYARAN');
    }
}
