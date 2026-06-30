<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_jabatan', key: 'ID_TR_JABATAN', keyType: 'integer', timestamps: false)]
class Jabatan extends Model
{
    use HasFactory;

    protected $perPage = 10;

    protected $fillable = [
        'ID_JABATAN',
        'NIP_KARYAWAN',
        'TGL_MULAI_JABATAN',
        'TGL_SELESAI_JABATAN',
        'NO_SK_JABATAN',
    ];

    protected function casts(): array
    {
        return [
            'TGL_MULAI_JABATAN' => 'date',
            'TGL_SELESAI_JABATAN' => 'date',
        ];
    }

    public function jabatanStr(): BelongsTo
    {
        return $this->belongsTo(JabatanStr::class, 'ID_JABATAN', 'ID_JABATAN');
    }
}
