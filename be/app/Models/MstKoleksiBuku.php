<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'mst_koleksi_buku', key: 'ISBN', keyType: 'string', incrementing: false, timestamps: false)]
class MstKoleksiBuku extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $attributes = [
        'IS_DELETE' => false,
    ];

    protected $fillable = [
        'ISBN',
        'JUDUL_KOLEKSI',
        'PENGARANG',
        'PENERBIT',
        'TAHUN',
        'TGL_MASUK_KOLEKSI',
        'JUMLAH_EKSEMPLAR',
        'JUMLAH_HALAMAN',
        'UKURAN_BUKU',
        'BIBLIOGRAFI',
        'INDEKS_AWAL_AKHIR',
        'KETERANGAN_BUKU',
        'NO_RAK_BUKU',
        'LINK_COVER_BUKU',
        'IS_DELETE',
    ];

    protected function casts(): array
    {
        return [
            'TGL_MASUK_KOLEKSI' => 'datetime',
            'JUMLAH_EKSEMPLAR' => 'integer',
            'JUMLAH_HALAMAN' => 'integer',
            'INDEKS_AWAL_AKHIR' => 'integer',
            'IS_DELETE' => 'boolean',
        ];
    }

    public function cpKoleksi(): HasMany
    {
        return $this->hasMany(CpKoleksi::class, 'ISBN', 'ISBN');
    }

    public function refKoleksis(): BelongsToMany
    {
        return $this->belongsToMany(
            RefKoleksi::class,
            'relation_1116',
            'ISBN',
            'ID_REF_KOLEKSI',
            'ISBN',
            'ID_REF_KOLEKSI'
        );
    }

    public function relasi1116(): HasMany
    {
        return $this->hasMany(Relasi1116::class, 'ISBN', 'ISBN');
    }
}
