<?php

namespace App\Models\Keuangan;

use App\Models\Siswa;
use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefTa extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_ta';
    protected $primaryKey = 'KODE_TA';
    public $timestamps = false;

    protected $fillable = [
        'KODE_TA',
        'TA',
        'SEMESTER',
        'IS_CURRENT',
    ];

    /**
     * Relasi ke TrPembayaran.
     */
    public function pembayarans()
    {
        return $this->hasMany(TrPembayaran::class, 'KODE_TA', 'KODE_TA');
    }

    /**
     * Relasi ke MstSiswa.
     */
    public function siswas()
    {
        return $this->hasMany(Siswa::class, 'KODE_TA', 'KODE_TA');
    }

    /**
     * Cek apakah tahun akademik sudah dipakai di pembayaran.
     */
    public function hasUsage(): bool
    {
        return $this->pembayarans()->exists();
    }
}
