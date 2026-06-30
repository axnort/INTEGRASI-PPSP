<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class RefJenisTarif extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'ref_jenis_tarif';
    protected $primaryKey = 'ID_JENIS_TARIF';
    public $timestamps = false;

    protected $fillable = [
        'ID_JENIS_TARIF',
        'DESKRIPSI_JENIS_TARIF',
    ];

    /**
     * Relasi ke RefTarif (Master Tarif).
     */
    public function masterTarifs()
    {
        return $this->hasMany(RefTarif::class, 'ID_JENIS_TARIF', 'ID_JENIS_TARIF');
    }
}
