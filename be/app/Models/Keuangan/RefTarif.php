<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefTarif extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_tarif';
    protected $primaryKey = 'ID_REF_TARIF';
    public $timestamps = false;

    protected $fillable = [
        'ID_JENIS_TARIF',
        'ID_TA_ANGGARAN',
        'NOMINAL',
        'DESKRIPSI_TARIF',
        'TGL_PENETAPAN',
    ];

    protected $casts = [
        'NOMINAL' => 'double',
        'TGL_PENETAPAN' => 'datetime',
    ];

    /**
     * Relasi ke RefJenisTarif.
     */
    public function jenisTarif()
    {
        return $this->belongsTo(RefJenisTarif::class, 'ID_JENIS_TARIF', 'ID_JENIS_TARIF');
    }

    /**
     * Relasi ke RefTahunAnggaran.
     */
    public function tahunAnggaran()
    {
        return $this->belongsTo(RefTahunAnggaran::class, 'ID_TA_ANGGARAN', 'ID_TA_ANGGARAN');
    }
}
