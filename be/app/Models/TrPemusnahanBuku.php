<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_pemusnahan_buku', key: 'ID_PEMUSNAHAN_BUKU', keyType: 'integer', incrementing: false, timestamps: false)]
class TrPemusnahanBuku extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $attributes = [
        'IS_DELETE' => false,
    ];

    protected $fillable = [
        'ID_PEMUSNAHAN_BUKU',
        'ID_CP_KOLEKSI',
        'KET_PEMUSNAHAN_BUKU',
        'TGL_PEMUSNAHAN_BUKU',
        'IS_DELETE',
    ];

    protected function casts(): array
    {
        return [
            'ID_PEMUSNAHAN_BUKU' => 'integer',
            'ID_CP_KOLEKSI' => 'integer',
            'TGL_PEMUSNAHAN_BUKU' => 'datetime',
            'IS_DELETE' => 'boolean',
        ];
    }

    public function cpKoleksi(): BelongsTo
    {
        return $this->belongsTo(CpKoleksi::class, 'ID_CP_KOLEKSI', 'ID_CP_KOLEKSI');
    }
}
