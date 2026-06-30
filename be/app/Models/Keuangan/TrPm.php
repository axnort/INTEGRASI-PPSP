<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;
use App\Models\Karyawan;

class TrPm extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'tr_pm';
    protected $primaryKey = 'ID_PM';
    public $timestamps = false;

    protected $casts = [
        'TGL_PM' => 'datetime',
    ];

    protected $fillable = [
        'ID_PROGRAM_KERJA',
        'ID_REF_PM',
        'TGL_PM',
        'DESKRIPSI_TR_PM',
    ];

    /**
     * Relasi ke MstProgramKerja.
     */
    public function programKerja()
    {
        return $this->belongsTo(MstProgramKerja::class, 'ID_PROGRAM_KERJA', 'ID_PROGRAM_KERJA');
    }

    /**
     * Relasi ke RefPm.
     */
    public function refPm()
    {
        return $this->belongsTo(RefPm::class, 'ID_REF_PM', 'ID_REF_PM');
    }

    public function validator()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_PM', 'NIP_KARYAWAN');
    }
}
