<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'tr_jurnal_walikelas', key: 'ID_JURNAL_WALI', keyType: 'integer', timestamps: false)]
class JurnalWali extends Model
{
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'KETUGASAN_WALI',
        'MINGGU_WALI',
        'TGL_PENYERAHAN_WALI',
        'NIP_VALIDATOR_WALI',
        'STATUS_JURNAL_WALI',
    ];

    /**
     * Wali Kelas yang menulis jurnal.
     */
    public function waliKelas(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Validator yang mengesahkan jurnal.
     */
    public function validator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_WALI', 'NIP_KARYAWAN');
    }

    /**
     * Detail harian jurnal wali kelas.
     */
    public function detailJurnal(): HasMany
    {
        return $this->hasMany(DtJurnalWali::class, 'ID_JURNAL_WALI', 'ID_JURNAL_WALI');
    }
}
