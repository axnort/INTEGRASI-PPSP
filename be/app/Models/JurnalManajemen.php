<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'tr_jurnal_manajemen', key: 'ID_JURNAL_MANAJEMEN', keyType: 'integer', timestamps: false)]
class JurnalManajemen extends Model
{
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'KETUGASAN_MANAJEMEN',
        'MINGGU_MANAJEMEN',
        'TGL_PENYERAHAN_MANAJEMEN',
        'NIP_VALIDATOR_MANAJEMEN',
        'STATUS_JURNAL_MANAJEMEN',
    ];

    /**
     * Karyawan manajemen yang menulis jurnal.
     */
    public function penulis(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Validator yang mengesahkan jurnal.
     */
    public function validator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_MANAJEMEN', 'NIP_KARYAWAN');
    }

    /**
     * Detail harian jurnal manajemen.
     */
    public function detailJurnal(): HasMany
    {
        return $this->hasMany(DtJurnalManajemen::class, 'ID_JURNAL_MANAJEMEN', 'ID_JURNAL_MANAJEMEN');
    }
}
