<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'dt_evaluasi_mandiri', key: 'ID_DT_EVALUASI_MANDIRI', keyType: 'integer', timestamps: false)]
class DtEvaluasiMandiri extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_MST_EVALUASI_MANDIRI',
        'ID_TR_EVALUASI_MANDIRI',
        'NILAI_EVALUASI_MANDIRI',
        'CATATAN_KHUSUS_EVALUASI',
        'REKOMENDASI_EVALUASI',
        'TINDAKLANJUT_EVALUASI',
        'KETERANGAN_EVALUASI',
    ];

    /**
     * Header evaluasi mandiri (transaksi).
     */
    public function evaluasiMandiri(): BelongsTo
    {
        return $this->belongsTo(EvaluasiMandiri::class, 'ID_TR_EVALUASI_MANDIRI', 'ID_TR_EVALUASI_MANDIRI');
    }

    /**
     * Master kompetensi yang dinilai.
     */
    public function kompetensi(): BelongsTo
    {
        return $this->belongsTo(MstEvaluasiMandiri::class, 'ID_MST_EVALUASI_MANDIRI', 'ID_MST_EVALUASI_MANDIRI');
    }
}
