<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstKelas;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class MstTingkat extends Model
{
    use HasFactory;

    protected $table = 'mst_tingkat';
    protected $primaryKey = 'ID_TINGKAT';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NAMA_TINGKATAN',
        'IS_DELETE'
    ];

    public function kelas()
    {
        return $this->hasMany(MstKelas::class, 'ID_TINGKAT');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_TINGKAT = AutoIncrementManual::generateId('mst_tingkat', 'ID_TINGKAT');
    //         });
    //     });
    // }
}
