<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefTahunAnggaran extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_tahun_anggaran';
    protected $primaryKey = 'ID_TA_ANGGARAN';
    public $timestamps = false;

    protected $fillable = [
        'ID_TA_ANGGARAN',
        'IS_CURRENT',
        'DESKRIPSI_TAHUN_ANGGARAN',
    ];

    public function programKerjas()
    {
        return $this->hasMany(MstProgramKerja::class, 'ID_TA_ANGGARAN', 'ID_TA_ANGGARAN');
    }

    public function tarifs()
    {
        return $this->hasMany(RefTarif::class, 'ID_TA_ANGGARAN', 'ID_TA_ANGGARAN');
    }
}