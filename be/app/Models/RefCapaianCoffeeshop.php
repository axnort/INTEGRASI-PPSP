<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RefCapaianCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'ref_capaian_coffeeshop';
    protected $primaryKey = 'ID_CAPAIAN_KINERJA';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'KET_CAPAIAN_KINERJA',
    ];
}
