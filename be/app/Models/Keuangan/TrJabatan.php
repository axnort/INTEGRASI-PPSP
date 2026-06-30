<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;
use App\Models\Karyawan;

class TrJabatan extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tr_jabatan';
    protected $primaryKey = 'ID_TR_JABATAN';
    public $timestamps = false;

    protected $casts = [
        'TGL_MULAI_JABATAN' => 'datetime',
        'TGL_SELESAI_JABATAN' => 'datetime',
    ];

    protected $fillable = [
        'ID_JABATAN',
        'NIP_KARYAWAN',
        'TGL_MULAI_JABATAN',
        'TGL_SELESAI_JABATAN',
        'NO_SK_JABATAN',
    ];

    /**
     * Relasi ke RefJabatanStr.
     */
    public function jabatan()
    {
        return $this->belongsTo(RefJabatanStr::class, 'ID_JABATAN', 'ID_JABATAN');
    }

    /**
     * Relasi ke Karyawan.
     */
    public function karyawan()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }
}
