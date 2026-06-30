<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstKriteriaKetuntasan;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class ModulAjar extends Model
{
    use HasFactory;

    protected $table = 'modul_ajar';
    protected $primaryKey = 'ID_MODUL_AJAR';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'JUDUL_MODUL',
        'KEGIATAN_AWAL',
        'KEGIATAN_INTI',
        'KEGIATAN_PENUTUP',
        'LAMPIRAN_MODUL',
    ];

    protected $appends = ['ID_KKTP'];

    public function kktps()
    {
        return $this->belongsToMany(
            MstKriteriaKetuntasan::class,
            'relation_6028',
            'ID_MODUL_AJAR',
            'ID_KKTP'
        );
    }

    public function getIdKktpAttribute()
    {
        return $this->firstKktp()?->ID_KKTP;
    }

    public function getKktpAttribute()
    {
        return $this->firstKktp();
    }

    private function firstKktp()
    {
        if ($this->relationLoaded('kktps')) {
            return $this->getRelation('kktps')->first();
        }

        if (!$this->exists) {
            return null;
        }

        return $this->kktps()->first();
    }

    // auto generate id
    protected static function booted()
    {
        static::creating(function ($model) {
            if ($model->ID_MODUL_AJAR) {
                return;
            }

            DB::transaction(function () use ($model) {
                $model->ID_MODUL_AJAR = AutoIncrementManual::generateId('modul_ajar', 'ID_MODUL_AJAR');
            });
        });
    }
}
