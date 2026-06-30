<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_ijin_cuti', key: 'ID_TR_IC', keyType: 'integer', timestamps: false)]
class TrIjinCuti extends Model
{
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'TGL_AWAL',
        'TGL_SELESAI',
        'KETERANGAN_IJIN_CUTI',
        'LINK_BUKTI_IJIN_CUTI',
        'STATUS_IJIN_CUTI',
    ];

    protected $appends = ['status_ijin', 'jenis_ijin', 'keterangan_ijin_cuti'];

    public function getStatusIjinAttribute()
    {
        $status = trim((string) ($this->attributes['STATUS_IJIN_CUTI'] ?? ''));
        if ($status !== '') {
            return $status;
        }

        // Kompatibilitas untuk data lama yang menyimpan status dan pesan
        // di dalam KETERANGAN_IJIN_CUTI.
        $parts = explode('#', $this->attributes['KETERANGAN_IJIN_CUTI'] ?? '', 4);
        if (count($parts) === 4) {
            return $parts[1] !== '' ? $parts[0].'#'.$parts[1] : $parts[0];
        }

        return '';
    }

    public function getJenisIjinAttribute()
    {
        $parts = explode('#', $this->attributes['KETERANGAN_IJIN_CUTI'] ?? '', 4);
        if (count($parts) === 4) {
            return $parts[2];
        }

        return '';
    }

    public function getKeteranganIjinCutiAttribute()
    {
        $raw = $this->attributes['KETERANGAN_IJIN_CUTI'] ?? '';
        if (! $raw) {
            return null;
        }
        $parts = explode('#', $raw, 4);

        return count($parts) === 4 ? $parts[3] : null;
    }

    protected function casts(): array
    {
        return [
            'TGL_AWAL' => 'date',
            'TGL_SELESAI' => 'date',
        ];
    }

    public function karyawan(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    public function validator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }
}
