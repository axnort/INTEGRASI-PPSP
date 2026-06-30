<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

#[Table(name: 'mst_evaluasi_mandiri', key: 'ID_MST_EVALUASI_MANDIRI', keyType: 'integer', timestamps: false)]
class MstEvaluasiMandiri extends Model
{
    use HasFactory;

    protected $fillable = [
        'NAMA_KOMPETENSI_EVALUASI',
        'IS_VALID_EVAL',
        'IS_DELETE',
    ];

    protected function casts(): array
    {
        return [
            'IS_VALID_EVAL' => 'boolean',
            'IS_DELETE'     => 'boolean',
        ];
    }
}
