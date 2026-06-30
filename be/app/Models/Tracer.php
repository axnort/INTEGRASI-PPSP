<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Tracer extends Model
{
    use HasFactory;

    protected $table = 'tr_tracer';
    protected $primaryKey = 'ID_TRACER';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_MST_PERTANYAAN',
        'ID_SISWA_TETAP',
        'JAWABAN_PERTANYAAN',
    ];

    protected $casts = [
        'ID_TRACER' => 'integer',
        'ID_MST_PERTANYAAN' => 'integer',
        'ID_SISWA_TETAP' => 'integer',
    ];

    protected function setJawabanPertanyaanAttribute($value)
    {
        $this->attributes['JAWABAN_PERTANYAAN'] = $value ? strip_tags(trim($value)) : null;
    }

    public function pertanyaanTracer()
    {
        return $this->belongsTo(PertanyaanTracer::class, 'ID_MST_PERTANYAAN', 'ID_MST_PERTANYAAN');
    }

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

}
