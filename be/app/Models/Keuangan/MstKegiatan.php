<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class MstKegiatan extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'mst_kegiatan';
    protected $primaryKey = 'ID_KEGIATAN';
    public $timestamps = false;

    protected $fillable = [
        'MST_ID_KEGIATAN',
        'DESKRIPSI_KEGIATAN',
        'IS_DELETE',
    ];

    /**
     * Relasi self-referential untuk struktur hierarkis kegiatan.
     */
    public function parent()
    {
        return $this->belongsTo(MstKegiatan::class, 'MST_ID_KEGIATAN', 'ID_KEGIATAN');
    }

    /**
     * Relasi self-referential untuk child kegiatan.
     */
    public function children()
    {
        return $this->hasMany(MstKegiatan::class, 'MST_ID_KEGIATAN', 'ID_KEGIATAN');
    }

    public function programKerjas()
    {
        return $this->hasMany(MstProgramKerja::class, 'ID_KEGIATAN', 'ID_KEGIATAN');
    }
}
