<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DtNilaiKinerjaCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'dt_nilai_kinerja_coffeeshop';
    protected $primaryKey = 'ID_DT_NILAI_KINERJA';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_NILAI_KINERJA',
        'KATEGORI_DT_KINERJA',
        'ELEMEN_KOMPETENSI',
        'NILAI_DT_KINERJA',
        'CAPAIAN_DT_KINERJA',
        'KET_DT_KINERJA',
    ];

    protected $casts = [
        'NILAI_DT_KINERJA' => 'float',
    ];


    public function nilaiKinerja()
    {
        return $this->belongsTo(NilaiKinerjaCoffeeshop::class, 'ID_NILAI_KINERJA', 'ID_NILAI_KINERJA');
    }
}
