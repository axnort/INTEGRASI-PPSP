<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tingkat extends Model
{
    use HasFactory;

    protected $table = 'mst_tingkat';
    protected $primaryKey = 'ID_TINGKAT';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'NAMA_TINGKATAN',
        'IS_DELETE',
    ];

    public function kelas()
    {
        return $this->hasMany(Kelas::class, 'ID_TINGKAT', 'ID_TINGKAT');
    }
}
