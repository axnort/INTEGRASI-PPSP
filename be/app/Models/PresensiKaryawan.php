<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_presensi_karyawan', key: 'ID_PRESENSI_KARYAWAN', keyType: 'integer', timestamps: false)]
class PresensiKaryawan extends Model
{
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'STATUS_PRESENSI_KARYAWAN',
        'WAKTU_MASUK',
        'WAKTU_KELUAR',
    ];

    protected function casts(): array
    {
        return [
            'WAKTU_MASUK' => 'datetime',
            'WAKTU_KELUAR' => 'datetime',
        ];
    }

    /**
     * Karyawan/Guru yang melakukan presensi.
     */
    public function karyawan(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Scope untuk filter hanya guru (karyawan dengan jabatan Guru).
     */
    public function scopeGuru($query)
    {
        return $query->whereIn('NIP_KARYAWAN', 
            Karyawan::whereHas('jabatanStr', function($q) {
                $q->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', '%Guru%');
            })->pluck('NIP_KARYAWAN')
        );
    }
}
