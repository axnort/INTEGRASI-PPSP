<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;
use App\Models\Karyawan;

class TrEvaluasiMandiri extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tr_evaluasi_mandiri';
    protected $primaryKey = 'ID_TR_EVALUASI_MANDIRI';
    public $timestamps = false;

    protected $casts = [
        'TGL_EVALUASI_MANDIRI' => 'datetime',
    ];

    protected $fillable = [
        'ID_TR_EVALUASI_MANDIRI',
        'NIP_KARYAWAN',
        'TGL_EVALUASI_MANDIRI',
        'NIP_VALIDATOR_EVALUASI_MANDIRI',
        'STATUS_EVAL_MANDIRI',
    ];

    /**
     * Relasi ke Karyawan (yang dievaluasi).
     */
    public function karyawan()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Relasi ke Karyawan (validator).
     */
    public function validator()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_EVALUASI_MANDIRI', 'NIP_KARYAWAN');
    }

    /**
     * Relasi ke DtEvaluasiMandiri.
     */
    public function detailEvaluasis()
    {
        return $this->hasMany(DtEvaluasiMandiri::class, 'ID_TR_EVALUASI_MANDIRI', 'ID_TR_EVALUASI_MANDIRI');
    }
}
