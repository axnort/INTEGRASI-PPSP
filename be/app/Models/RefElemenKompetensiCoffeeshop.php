<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RefElemenKompetensiCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'ref_elemen_kompetensi_coffeesh';
    protected $primaryKey = 'ID_ELEMEN_KOMPETENSI';
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'KET_ELEMEN_KOMPETENSI',
    ];
}
