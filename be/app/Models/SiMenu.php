<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

#[Table(name: 'mst_si_menu', key: 'ID_SI_ROLE_MENU', keyType: 'integer', timestamps: false)]
class SiMenu extends Model
{
    use HasFactory;

    protected $fillable = [
        'NAMA_MENU',
        'DESKRIPSI_MENU',
        'IS_DELETE',
        'ID_SI'
    ];

    protected $perPage = 10;

    protected function casts(): array
    {
        return [
            'IS_DELETE' => 'boolean',
        ];
    }

    public function si(): BelongsTo
    {
        return $this->belongsTo(SI::class, 'ID_SI', 'ID_SI');
    }

    public function jabatanStr(): BelongsToMany
    {
        return $this->belongsToMany(
            JabatanStr::class,
            'jabatan_menu',
            'ID_SI_ROLE_MENU',
            'ID_JABATAN',
            'ID_SI_ROLE_MENU',
            'ID_JABATAN'
        );
    }

    public function getNamaMenuAttribute()
    {
        return $this->attributes['NAMA_MENU'] ?? null;
    }
}
