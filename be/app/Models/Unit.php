<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'mst_unit', key: 'ID_UNIT', keyType: 'integer', timestamps: false)]
class Unit extends Model
{
    use HasFactory;

    protected $attributes = [
        'IS_DELETE' => false,
    ];

    protected $fillable = [
        'KODE_UNIT',
        'NAMA_UNIT',
        'NIP_KARYAWAN',
    ];
}
