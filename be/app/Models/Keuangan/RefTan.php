<?php

namespace App\Models\Keuangan;

use App\Models\Siswa;
use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefTan extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_tan';
    protected $primaryKey = 'ID_TAN';
    public $timestamps = false;

    protected $fillable = [
        'ID_TAN',
        'TAHUN',
        'IS_CURRENT',
        'DESKRIPSI_TAN',
    ];

    /**
     * Relasi ke MstProgramKerja.
     */
    public function programKerjas()
    {
        return $this->hasMany(MstProgramKerja::class, 'ID_TAN', 'ID_TAN');
    }

    /**
     * Relasi ke MstSiswa.
     */
    public function siswas()
    {
        return $this->hasMany(Siswa::class, 'KODE_TA', 'TAHUN');
    }
}
