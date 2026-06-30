<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefJabatanStr extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_jabatan_str';
    protected $primaryKey = 'ID_JABATAN';
    public $timestamps = false;

    protected $fillable = [
        'DESKRIPSI_JABATAN',
        'IS_VALID_JABATAN',
    ];

    /**
     * Relasi ke TrJabatan.
     */
    public function trJabatans()
    {
        return $this->hasMany(TrJabatan::class, 'ID_JABATAN', 'ID_JABATAN');
    }

    /**
     * Relasi ke JabatanMenu.
     */
    public function menus()
    {
        return $this->hasMany(JabatanMenu::class, 'ID_JABATAN', 'ID_JABATAN');
    }
}
