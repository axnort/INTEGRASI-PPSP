<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstCapaianPembelajaran;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class MstTujuanPembelajaran extends Model
{
    use HasFactory;

    protected $table = 'mst_tujuan_pembelajaran';
    protected $primaryKey = 'ID_TUJUAN_PEMB';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_CAP_PEMB',
        'DESKRIPSI_TUJUAN_PEMB',
        'IS_DELETE'
    ];

    public function capaianPembelajaran()
    {
        return $this->belongsTo(MstCapaianPembelajaran::class, 'ID_CAP_PEMB');
    }

    public function atp()
    {
        return $this->hasMany(MstArahTujuanPembelajaran::class, 'ID_TUJUAN_PEMB');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_TUJUAN_PEMB = AutoIncrementManual::generateId('mst_tujuan_pembelajaran', 'ID_TUJUAN_PEMB');
    //         });
    //     });
    // }
}
