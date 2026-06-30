<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_lesson_plan', key: 'ID_LESSON_PLAN', keyType: 'integer', timestamps: false)]
class TrLessonPlan extends Model
{
    protected $fillable = [
        'TGL_MULAI_LESSON_PLAN',
        'TGL_SELESAI_LESSON_PLAN',
        'MATERI_PELAJARAN',
        'STATUS_LESSON_PLAN',
        'NIP_VALIDATOR_LESSON_PLAN',
        'ID_ATP',
        'KODE_MAPEL',
        'ID_KELAS',
    ];

    protected function casts(): array
    {
        return [
            'TGL_MULAI_LESSON_PLAN' => 'date',
            'TGL_SELESAI_LESSON_PLAN' => 'date',
        ];
    }

    public function detailJurnalGuru(): HasMany
    {
        return $this->hasMany(DtJurnalGuru::class, 'ID_LESSON_PLAN', 'ID_LESSON_PLAN');
    }

    public function mapel(): BelongsTo
    {
        return $this->belongsTo(MstMapel::class, 'KODE_MAPEL', 'KODE_MAPEL');
    }

    public function atp(): BelongsTo
    {
        return $this->belongsTo(MstArahTujuanPembelajaran::class, 'ID_ATP', 'ID_ATP');
    }

    public function kelas(): BelongsTo
    {
        return $this->belongsTo(MstKelas::class, 'ID_KELAS', 'ID_KELAS');
    }

    public function validator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_LESSON_PLAN', 'NIP_KARYAWAN');
    }
}
