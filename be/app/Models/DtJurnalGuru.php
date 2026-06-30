<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\Kurikulum\TrLessonPlan;

#[Table(name: 'dt_jurnal_harian_guru', key: 'ID_DT_JURNAL_GURU', keyType: 'integer', timestamps: false)]
class DtJurnalGuru extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_JURNAL_MENGAJAR',
        'ID_LESSON_PLAN',
        'DT_TGL_JURNAL_GURU',
        'DT_WAKTU_MULAI_GURU',
        'DT_WAKTU_SELESAI_GURU',
        'DT_KEGIATAN_GURU',
        'DT_INDIKATOR_GURU',
        'DT_TARGET_GURU',
        'DT_KENDALA_GURU',
        'DT_SOLUSI_GURU',
        'DT_KET_GURU',
    ];

    protected function casts(): array
    {
        return [
            'DT_TGL_JURNAL_GURU' => 'date',
        ];
    }

    /**
     * Header jurnal mengajar yang memiliki detail ini.
     */
    public function jurnalMengajar(): BelongsTo
    {
        return $this->belongsTo(JurnalMengajar::class, 'ID_JURNAL_MENGAJAR', 'ID_JURNAL_MENGAJAR');
    }

    /**
     * Lesson plan terhubung.
     */
    public function lessonPlan(): BelongsTo
    {
        return $this->belongsTo(TrLessonPlan::class, 'ID_LESSON_PLAN', 'ID_LESSON_PLAN');
    }
}
