<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class DtEvaluasiMandiri extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'dt_evaluasi_mandiri';
    protected $primaryKey = 'ID_DT_EVALUASI_MANDIRI';
    public $timestamps = false;

    protected $fillable = [
        'ID_DT_EVALUASI_MANDIRI',
        'ID_MST_EVALUASI_MANDIRI',
        'ID_TR_EVALUASI_MANDIRI',
        'NILAI_EVALUASI_MANDIRI',
        'CATATAN_KHUSUS_EVALUASI',
        'REKOMENDASI_EVALUASI',
        'TINDAKLANJUT_EVALUASI',
        'KETERANGAN_EVALUASI',
    ];

    /**
     * Relasi ke MstEvaluasiMandiri.
     */
    public function mstEvaluasi()
    {
        return $this->belongsTo(MstEvaluasiMandiri::class, 'ID_MST_EVALUASI_MANDIRI', 'ID_MST_EVALUASI_MANDIRI');
    }

    /**
     * Relasi ke TrEvaluasiMandiri.
     */
    public function trEvaluasi()
    {
        return $this->belongsTo(TrEvaluasiMandiri::class, 'ID_TR_EVALUASI_MANDIRI', 'ID_TR_EVALUASI_MANDIRI');
    }
}
