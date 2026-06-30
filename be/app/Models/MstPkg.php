<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Table(name: 'mst_pkg', key: 'ID_MST_PKG', keyType: 'integer', timestamps: false)]
class MstPkg extends Model
{
    use HasFactory;

    protected $fillable = [
        'NAMA_KOMPETENSI_PKG',
        'JENIS_KOMPETENSI_PKG',
        'BOBOT_KOMPETENSI_PKG',
        'IS_DELETE',
    ];

    protected function casts(): array
    {
        return [
            'BOBOT_KOMPETENSI_PKG' => 'float',
            'IS_DELETE'            => 'boolean',
        ];
    }
}
