<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'tr_jurnal_mengajar', key: 'ID_JURNAL_MENGAJAR', keyType: 'integer', timestamps: false)]
class JurnalMengajar extends Model
{
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'KETUGASAN_GURU',
        'MINGGU_KE',
        'TGL_PENYERAHAN',
        'NIP_VALIDATOR_PENGAJARAN',
        'STATUS_JURNAL_MENGAJAR',
    ];

    protected function casts(): array
    {
        return [
            'TGL_PENYERAHAN' => 'date',
        ];
    }

    /**
     * Guru yang menulis jurnal.
     */
    public function guru(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Validator yang mengesahkan jurnal.
     */
    public function validator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_PENGAJARAN', 'NIP_KARYAWAN');
    }

    /**
     * Detail harian jurnal guru.
     */
    public function detailJurnal(): HasMany
    {
        return $this->hasMany(DtJurnalGuru::class, 'ID_JURNAL_MENGAJAR', 'ID_JURNAL_MENGAJAR');
    }

}
