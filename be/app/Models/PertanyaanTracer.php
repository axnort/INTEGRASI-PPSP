<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;

class PertanyaanTracer extends Model
{
    use HasFactory;

    protected $table = 'mst_pertanyaan_tracer';
    protected $primaryKey = 'ID_MST_PERTANYAAN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'PERTANYAAN_TRACER',
        'IS_DELETE',
    ];

    protected $casts = [
        'ID_MST_PERTANYAAN' => 'integer',
        'IS_DELETE' => 'integer',
    ];

    protected function setPertanyaanTracerAttribute($value)
    {
        $this->attributes['PERTANYAAN_TRACER'] = strip_tags(trim($value));
    }

    protected static function booted()
    {

        static::addGlobalScope('active', function (Builder $builder) {
            $builder->where('IS_DELETE', 0);
        });

        static::deleting(function ($pertanyaan) {
            if ($pertanyaan->tracers()->exists()) {
                throw new \Exception("Pertanyaan ini tidak bisa dihapus karena sudah memiliki riwayat jawaban dari alumni.");
            }
        });
    }

    public function tracers()
    {
        return $this->hasMany(Tracer::class, 'ID_MST_PERTANYAAN', 'ID_MST_PERTANYAAN');
    }
}
