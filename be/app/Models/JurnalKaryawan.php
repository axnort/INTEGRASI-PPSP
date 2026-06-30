<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'tr_jurnal_karyawan', key: 'ID_TR_JURNAL_KARYAWAN', keyType: 'integer', timestamps: false)]
class JurnalKaryawan extends Model
{
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'KETUGASAN_KARYAWAN',
        'MINGGU_KARYAWAN',
        'TGL_PENYERAHAN_KARYAWAN',
        'NIP_VALIDATOR_KARYAWAN',
        'STATUS_J_KARYAWAN',
    ];

    protected function casts(): array
    {
        return [
            'TGL_PENYERAHAN_KARYAWAN' => 'date',
        ];
    }

    /**
     * Karyawan yang menulis jurnal.
     */
    public function karyawan(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Validator yang mengesahkan jurnal.
     */
    public function validator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Detail harian jurnal karyawan.
     */
    public function detailJurnal(): HasMany
    {
        return $this->hasMany(DtJurnalKaryawan::class, 'ID_TR_JURNAL_KARYAWAN', 'ID_TR_JURNAL_KARYAWAN');
    }
}
