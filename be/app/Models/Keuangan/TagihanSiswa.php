<?php

namespace App\Models\Keuangan;

use App\Models\Siswa;
use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class TagihanSiswa extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tagihan_siswa';
    protected $primaryKey = 'ID_TAGIHAN_SISWA';
    public $timestamps = false;

    protected $casts = [
        'DUEDATETIME_TAGIHAN_SISWA' => 'datetime',
    ];

    protected $fillable = [
        'ID_TAGIHAN_SISWA',
        'ID_SISWA_TETAP',
        'ID_JENIS_TAGIHAN',
        'BULAN_TAGIHAN_SISWA',
        'TAHUN_TAGIHAN_SISWA',
        'JUMLAH_TAGIHAN_SISWA',
        'STATUS_TAGIHAN_SISWA',
        'DUEDATETIME_TAGIHAN_SISWA',
    ];

    /**
     * Relasi ke MstSiswa.
     */
    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    /**
     * Relasi ke RefJenisTagihan.
     */
    public function jenisTagihan()
    {
        return $this->belongsTo(RefJenisTagihan::class, 'ID_JENIS_TAGIHAN', 'ID_JENIS_TAGIHAN');
    }

    /**
     * Relasi ke TrPembayaran.
     */
    public function trPembayarans()
    {
        return $this->hasMany(TrPembayaran::class, 'ID_TAGIHAN_SISWA', 'ID_TAGIHAN_SISWA');
    }
}
