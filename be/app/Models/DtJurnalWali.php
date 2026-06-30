<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'dt_jurnal_walikelas', key: 'ID_DT_JURNAL_WALI', keyType: 'integer', timestamps: false)]
class DtJurnalWali extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_JURNAL_WALI',
        'DT_TGL_JURNAL_WALI',
        'DT_PROGRAM_WALI',
        'DT_KEGIATAN_WALI',
        'DT_INDIKATOR_WALI',
        'DT_SASARAN_WALI',
        'DT_TARGET_WALI',
        'DT_KENDALA_WALI',
        'DT_SARAN_WALI',
        'DT_SOLUSI_WALI',
        'DT_KET_WALI',
    ];

    protected function casts(): array
    {
        return [
            'DT_TGL_JURNAL_WALI' => 'date',
        ];
    }

    /**
     * Header jurnal wali kelas yang memiliki detail ini.
     */
    public function jurnalWali(): BelongsTo
    {
        return $this->belongsTo(JurnalWali::class, 'ID_JURNAL_WALI', 'ID_JURNAL_WALI');
    }
}
