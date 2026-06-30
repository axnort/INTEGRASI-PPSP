<?php

namespace App\Models\Keuangan;

use Illuminate\Database\Eloquent\Model;
use App\Models\Keuangan\Traits\HasManualAutoIncrement;

class DtlFpd extends Model
{
    use HasManualAutoIncrement;

    protected $table = 'dtl_fpd';
    protected $primaryKey = 'ID_DT_FPD';
    protected $keyType = 'int';
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = [
        'ID_DT_FPD',
        'ID_FPD',
        'ID_DT_PROGKER',
        'QTY',
        'HARGA_SATUAN',
        'VOLUME',
        'SATUAN',
        'TOTAL',
        'LINK_BUKTI_NOTA_FPD',
    ];

    protected $casts = [
        'QTY' => 'integer',
        'VOLUME' => 'integer',
        'HARGA_SATUAN' => 'float',
        'TOTAL' => 'float',
    ];

    protected static function boot()
    {
        parent::boot();

        static::saving(function (self $model) {
            $model->TOTAL = ($model->QTY ?? 0)
                * ($model->VOLUME ?? 0)
                * ($model->HARGA_SATUAN ?? 0);
        });
    }

    public function fpdAnggaran()
    {
        return $this->belongsTo(FpdAnggaran::class, 'ID_FPD', 'ID_FPD');
    }

    public function detailProgramKerja()
    {
        return $this->belongsTo(DtlProgramKerja::class, 'ID_DT_PROGKER', 'ID_DT_PROGKER');
    }
}