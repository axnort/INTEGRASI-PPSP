<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstTujuanPembelajaran;
use App\Models\Kurikulum\GuruMapel;
use App\Models\Kurikulum\MstProta;
use App\Models\Kurikulum\TrLessonPlan;
use App\Models\Kurikulum\MstKriteriaKetuntasan;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class MstArahTujuanPembelajaran extends Model
{
    use HasFactory;

    protected $table = 'mst_arah_tujuan_pembelajaran';
    protected $primaryKey = 'ID_ATP';
    public $incrementing = true;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_TUJUAN_PEMB',
        'ID_GURU_MAPEL',
        'DESKRIPSI_ATP',
        'IS_DELETE'
    ];

    public function tujuanPembelajaran()
    {
        return $this->belongsTo(MstTujuanPembelajaran::class, 'ID_TUJUAN_PEMB');
    }

    public function guru()
    {
        return $this->belongsTo(GuruMapel::class, 'ID_GURU_MAPEL');
    }

    public function lessonPlan()
    {
        return $this->hasMany(TrLessonPlan::class, 'ID_ATP');
    }

    public function kktp()
    {
        return $this->hasMany(MstKriteriaKetuntasan::class, 'ID_ATP');
    }

    public function protaProsem()
    {
        return $this->hasMany(MstProta::class, 'ID_ATP');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_ATP = AutoIncrementManual::generateId('mst_arah_tujuan_pembelajaran', 'ID_ATP');
    //         });
    //     });
    // }
}
