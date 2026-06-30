<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class DtlProgramKerja extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'dtl_program_kerja';
    protected $primaryKey = 'ID_DT_PROGKER';
    public $timestamps = false;

    protected $casts = [
        'TGL_AWAL' => 'datetime',
        'TGL_AKHIR' => 'datetime',
    ];

    protected $fillable = [
        'ID_DT_PROGKER',
        'ID_PROGRAM_KERJA',
        'ID_REF_DANA',
        'NOMINAL',
        'TGL_AWAL',
        'TGL_AKHIR',
        'QTY',
        'HARGA_SATUAN',
        'VOLUME',
        'SATUAN',
    ];

    /**
     * Relasi ke MstProgramKerja.
     */
    public function programKerja()
    {
        return $this->belongsTo(MstProgramKerja::class, 'ID_PROGRAM_KERJA', 'ID_PROGRAM_KERJA');
    }

    /**
     * Relasi ke RefSumberDana.
     */
    public function sumberDana()
    {
        return $this->belongsTo(RefSumberDana::class, 'ID_REF_DANA', 'ID_REF_DANA');
    }

    /**
     * Relasi ke DtlFpd.
     */
    public function detailFpds()
    {
        return $this->hasMany(DtlFpd::class, 'ID_DT_PROGKER', 'ID_DT_PROGKER');
    }
}
