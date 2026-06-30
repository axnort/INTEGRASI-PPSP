<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstTujuanPembelajaran;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class MstCapaianPembelajaran extends Model
{
    use HasFactory;

    protected $table = 'mst_capaian_pembelajaran';
    protected $primaryKey = 'ID_CAP_PEMB';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'DESKRIPSI_CAP_PEMB',
        'ELEMEN_CAP_PEMB',
        'IS_DELETE'
    ];

    public function tujuan()
    {
        return $this->hasMany(MstTujuanPembelajaran::class, 'ID_CAP_PEMB');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_CAP_PEMB = AutoIncrementManual::generateId('mst_capaian_pembelajaran', 'ID_CAP_PEMB');
    //         });
    //     });
    // }
}
