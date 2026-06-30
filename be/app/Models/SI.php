<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'mst_si', key: 'ID_SI', keyType: 'integer', timestamps: false)]
class SI extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $fillable = [
        'NAMA_SI',
        'DESKRIPSI_SI',
        'IS_DELETE',
    ];

    protected function casts(): array
    {
        return [
            'IS_DELETE' => 'boolean',
        ];
    }

    public function si_menu(): HasMany
    {
        return $this->hasMany(SiMenu::class, 'ID_SI', 'ID_SI');
    }
}
