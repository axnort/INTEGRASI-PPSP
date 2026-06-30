<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'ref_jabatan_str', key: 'ID_JABATAN', keyType: 'integer', timestamps: false)]
class JabatanStr extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $fillable = [
        'DESKRIPSI_JABATAN',
        'IS_VALID_JABATAN',
    ];

    protected function casts(): array
    {
        return [
            'IS_VALID_JABATAN' => 'boolean',
        ];
    }

    public function karyawan(): BelongsToMany
    {
        return $this->belongsToMany(
            Karyawan::class,
            'tr_jabatan',
            'ID_JABATAN',
            'NIP_KARYAWAN',
            'ID_JABATAN',
            'NIP_KARYAWAN'
        )->withPivot('TGL_MULAI_JABATAN', 'TGL_SELESAI_JABATAN', 'NO_SK_JABATAN');
    }

    public function si_menu(): BelongsToMany
    {
        return $this->belongsToMany(
            SiMenu::class,
            'jabatan_menu',
            'ID_JABATAN',
            'ID_SI_ROLE_MENU',
            'ID_JABATAN',
            'ID_SI_ROLE_MENU'
        );
    }
}
