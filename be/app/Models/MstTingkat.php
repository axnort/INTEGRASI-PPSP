<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MstTingkat extends Model
{
    protected $table = 'mst_tingkat';
    protected $primaryKey = 'ID_TINGKAT';
    protected $keyType = 'int';
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = [
        'ID_TINGKAT',
        'NAMA_TINGKATAN',
    ];

    public function kelas(): HasMany
    {
        return $this->hasMany(MstKelas::class, 'ID_TINGKAT', 'ID_TINGKAT');
    }
}
