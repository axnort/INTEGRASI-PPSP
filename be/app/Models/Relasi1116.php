<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'relation_1116', key: 'ID_REF_KOLEKSI', keyType: 'integer', incrementing: false, timestamps: false)]
class Relasi1116 extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_REF_KOLEKSI',
        'ISBN',
    ];

    protected function casts(): array
    {
        return [
            'ID_REF_KOLEKSI' => 'integer',
        ];
    }

    protected function setKeysForSelectQuery($query): Builder
    {
        return $query
            ->where('ID_REF_KOLEKSI', $this->getKeyForSaveQuery('ID_REF_KOLEKSI'))
            ->where('ISBN', $this->getKeyForSaveQuery('ISBN'));
    }

    protected function setKeysForSaveQuery($query): Builder
    {
        return $this->setKeysForSelectQuery($query);
    }

    protected function getKeyForSaveQuery(?string $keyName = null)
    {
        $keyName ??= $this->getKeyName();

        return $this->getOriginal($keyName) ?? $this->getAttribute($keyName);
    }

    public function refKoleksi(): BelongsTo
    {
        return $this->belongsTo(RefKoleksi::class, 'ID_REF_KOLEKSI', 'ID_REF_KOLEKSI');
    }

    public function mstKoleksiBuku(): BelongsTo
    {
        return $this->belongsTo(MstKoleksiBuku::class, 'ISBN', 'ISBN');
    }
}
