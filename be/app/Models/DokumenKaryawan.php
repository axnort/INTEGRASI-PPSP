<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'dokumen_karyawan', key: 'ID_DOK_KARYAWAN', keyType: 'integer', incrementing: true, timestamps: false)]
class DokumenKaryawan extends Model
{
    protected $fillable = [
        'NIP_KARYAWAN',
        'NAMA_DOK_KARYAWAN',
        'STATUS_DOK_KARYAWAN',
        'LINK_DOK_KARYAWAN',
    ];

    public function karyawan(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }
}
