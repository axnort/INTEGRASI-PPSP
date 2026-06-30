<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'tr_evaluasi_mandiri', key: 'ID_TR_EVALUASI_MANDIRI', keyType: 'integer', timestamps: false)]
class EvaluasiMandiri extends Model
{
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'TGL_EVALUASI_MANDIRI',
        'NIP_VALIDATOR_EVALUASI_MANDIRI',
        'STATUS_EVAL_MANDIRI',
    ];

    protected function casts(): array
    {
        return [
            'TGL_EVALUASI_MANDIRI' => 'date',
        ];
    }

    /**
     * Karyawan yang mengisi evaluasi mandiri.
     */
    public function karyawan(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Validator yang mengesahkan evaluasi.
     */
    public function validator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_EVALUASI_MANDIRI', 'NIP_KARYAWAN');
    }

    /**
     * Detail evaluasi per kompetensi.
     */
    public function detailEvaluasi(): HasMany
    {
        return $this->hasMany(DtEvaluasiMandiri::class, 'ID_TR_EVALUASI_MANDIRI', 'ID_TR_EVALUASI_MANDIRI');
    }
}
