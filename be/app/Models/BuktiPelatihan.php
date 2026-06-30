<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'tr_prestasi_pelatihan_karyawan', key: 'ID_PRESTASI_PELATIHAN', keyType: 'integer', timestamps: false)]
class BuktiPelatihan extends Model
{
    use HasFactory;

    public const JENIS = 'Pelatihan';

    protected $fillable = [
        'NIP_KARYAWAN',
        'JENIS_PRESTASI_PELATIHAN',
        'NAMA_PRETASI_PELATIHAN',
        'TEMPAT_PRESTASI_PELATIHAN',
        'TGL_PRESTASI_PELATIHAN',
        'KET_PRESTASI_PELATIHAN',
        'TGL_LAPOR',
        'STATUS_PRESTASI_PELATIHAN',
    ];

    protected function casts(): array
    {
        return [
            'TGL_PRESTASI_PELATIHAN' => 'date',
            'TGL_LAPOR' => 'date',
        ];
    }

    public function dokumen(): HasMany
    {
        return $this->hasMany(DokumenPrestasiPelatihan::class, 'ID_PRESTASI_PELATIHAN', 'ID_PRESTASI_PELATIHAN')
            ->orderByDesc('ID_DOK_PRESTASI_PELATIHAN');
    }
}
