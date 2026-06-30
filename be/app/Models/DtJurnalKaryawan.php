<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'dt_jurnal_karyawan', key: 'ID_DT_JURNAL_KARYAWAN', keyType: 'integer', timestamps: false)]
class DtJurnalKaryawan extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_TR_JURNAL_KARYAWAN',
        'TGL_DT_KARYAWAN',
        'WAKTU_MULAI_KARYAWAN',
        'WAKTU_SELESAI_KARYAWAN',
        'KEGIATAN_KARYAWAN',
        'INDIKATOR_KARYAWAN',
        'STATUS_KEGIATAN_KARYAWAN',
        'SARAN_KEGIATAN_KARYAWAN',
        'SOLUSI_KEGIATAN_KARYAWAN',
        'KETERANGAN_KEGIATAN_KARYAWAN',
    ];

    protected function casts(): array
    {
        return [
            'TGL_DT_KARYAWAN'       => 'date',
            'WAKTU_MULAI_KARYAWAN'  => 'datetime',
            'WAKTU_SELESAI_KARYAWAN'=> 'datetime',
        ];
    }

    /**
     * Header jurnal karyawan yang memiliki detail ini.
     */
    public function jurnalKaryawan(): BelongsTo
    {
        return $this->belongsTo(JurnalKaryawan::class, 'ID_TR_JURNAL_KARYAWAN', 'ID_TR_JURNAL_KARYAWAN');
    }
}
