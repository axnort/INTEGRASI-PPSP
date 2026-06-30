<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'dt_jurnal_manajemen', key: 'ID_DT_JURNAL_MANAJEMEN', keyType: 'integer', timestamps: false)]
class DtJurnalManajemen extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_JURNAL_MANAJEMEN',
        'DT_TGL_JURNAL_MANAJEMEN',
        'DT_PROGRAM_MANAJEMEN',
        'DT_KEGIATAN_MANAJEMEN',
        'DT_INDIKATOR_MANAJEMEN',
        'DT_SASARAN_MANAJEMEN',
        'DT_TARGET_MANAJEMEN',
        'DT_KENDALA_MANAJEMEN',
        'DT_SARAN_MANAJEMEN',
        'DT_SOLUSI_MANAJEMEN',
        'DT_KET_MANAJEMEN',
    ];

    protected function casts(): array
    {
        return [
            'DT_TGL_JURNAL_MANAJEMEN' => 'date',
        ];
    }

    /**
     * Header jurnal manajemen yang memiliki detail ini.
     */
    public function jurnalManajemen(): BelongsTo
    {
        return $this->belongsTo(JurnalManajemen::class, 'ID_JURNAL_MANAJEMEN', 'ID_JURNAL_MANAJEMEN');
    }
}
