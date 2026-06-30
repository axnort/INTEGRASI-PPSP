<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'dt_tr_pkg', key: 'ID_DT_TR_PKG', keyType: 'integer', timestamps: false)]
class DtTrPkg extends Model
{
    use HasFactory;

    protected $fillable = [
        'ID_TR_PKG',
        'ID_MST_PKG',
        'NILAI_KOMPETENSI_PKG',
        'IS_VALID_PKG',
    ];

    protected function casts(): array
    {
        return [
            'IS_VALID_PKG' => 'boolean',
        ];
    }

    public static function getLabel($value): string
    {
        if ($value === null || $value === '') return '-';
        $val = (float) $value;
        if ($val >= 87.5) return 'BS (' . ($val == (int)$val ? (int)$val : number_format($val, 1)) . ')';
        if ($val >= 62.5) return 'B (' . ($val == (int)$val ? (int)$val : number_format($val, 1)) . ')';
        if ($val >= 37.5) return 'C (' . ($val == (int)$val ? (int)$val : number_format($val, 1)) . ')';
        return 'K (' . ($val == (int)$val ? (int)$val : number_format($val, 1)) . ')';
    }

    public static function getKeterangan($value): string
    {
        if ($value === null || $value === '') return '-';
        $val = (float) $value;
        if ($val >= 87.5) return 'Baik Sekali';
        if ($val >= 62.5) return 'Baik';
        if ($val >= 37.5) return 'Cukup';
        return 'Kurang';
    }

    /**
     * Header PKG (transaksi).
     */
    public function trPkg(): BelongsTo
    {
        return $this->belongsTo(TrPkg::class, 'ID_TR_PKG', 'ID_TR_PKG');
    }

    /**
     * Master kompetensi yang dinilai.
     */
    public function kompetensi(): BelongsTo
    {
        return $this->belongsTo(MstPkg::class, 'ID_MST_PKG', 'ID_MST_PKG');
    }
}
