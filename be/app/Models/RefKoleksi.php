<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'ref_koleksi', key: 'ID_REF_KOLEKSI', keyType: 'integer', incrementing: true, timestamps: false)]
class RefKoleksi extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $attributes = [
        'IS_DELETE' => false,
    ];

    protected $fillable = [
        'NO_KATEGORI_BUKU',
        'DESKRIPSI_KATEGORI',
        'IS_DELETE',
    ];

    protected function casts(): array
    {
        return [
            'ID_REF_KOLEKSI' => 'integer',
            'IS_DELETE' => 'boolean',
        ];
    }

    public function mstKoleksiBuku(): BelongsToMany
    {
        return $this->belongsToMany(
            MstKoleksiBuku::class,
            'relation_1116',
            'ID_REF_KOLEKSI',
            'ISBN',
            'ID_REF_KOLEKSI',
            'ISBN'
        );
    }

    public function relasi1116(): HasMany
    {
        return $this->hasMany(Relasi1116::class, 'ID_REF_KOLEKSI', 'ID_REF_KOLEKSI');
    }
}
