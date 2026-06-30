<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;
use App\Models\Kurikulum\ModulAjar;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class MstKriteriaKetuntasan extends Model
{
    use HasFactory;

    protected $table = 'mst_kriteria_ketuntasan';
    protected $primaryKey = 'ID_KKTP';
    public $incrementing = true;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $appends = ['BATAS_BAWAH', 'BATAS_ATAS', 'ID_MODUL_AJAR'];

    protected $fillable = [
        'ID_ATP',
        'INTERVAL_NILAI',
        'DESKRIPSI_INTERVAL',
        'IS_DELETE',
        'JUDUL_KKTP',
        'STATUS_KKTP'
    ];

    public function atp()
    {
        return $this->belongsTo(MstArahTujuanPembelajaran::class, 'ID_ATP');
    }

    public function moduls()
    {
        return $this->belongsToMany(
            ModulAjar::class,
            'relation_6028',
            'ID_KKTP',
            'ID_MODUL_AJAR'
        );
    }

    public function getIdModulAjarAttribute()
    {
        return $this->firstModul()?->ID_MODUL_AJAR;
    }

    public function getModulAttribute()
    {
        return $this->firstModul();
    }

    private function firstModul()
    {
        if ($this->relationLoaded('moduls')) {
            return $this->getRelation('moduls')->first();
        }

        if (!$this->exists) {
            return null;
        }

        return $this->moduls()->first();
    }

    public function getBatasBawahAttribute()
    {
        return explode('-', $this->INTERVAL_NILAI)[0] ?? null;
    }

    public function getBatasAtasAttribute()
    {
        return explode('-', $this->INTERVAL_NILAI)[1] ?? null;
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_KKTP = AutoIncrementManual::generateId('mst_kriteria_ketuntasan', 'ID_KKTP');
    //         });
    //     });
    // }
}
