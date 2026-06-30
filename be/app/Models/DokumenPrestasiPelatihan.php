<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'dokumen_prestasi_pelatihan', key: 'ID_DOK_PRESTASI_PELATIHAN', keyType: 'integer', timestamps: false)]
class DokumenPrestasiPelatihan extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_PRESTASI_PELATIHAN',
        'NAMA_DOK_PRESTASI_PELATIHAN',
        'LINK_DOK_PRESTASI_PELATIHAN',
    ];

    public function prestasiPelatihan(): BelongsTo
    {
        return $this->belongsTo(BuktiPelatihan::class, 'ID_PRESTASI_PELATIHAN', 'ID_PRESTASI_PELATIHAN');
    }
}