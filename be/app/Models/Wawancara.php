<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Wawancara extends Model
{
    use HasFactory;

    protected $table = 'tr_wawancara';
    protected $primaryKey = 'ID_WAWANCARA';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_PENDAFTARAN',
        'NIP_KARYAWAN',
        'TGL_WAWANCARA',
        'WAKTU_WAWANCARA',
        'TEMPAT_WAWANCARA',
        'HASIL_WAWANCARA',
    ];

    protected $casts = [
        'ID_WAWANCARA' => 'integer',
        'ID_PENDAFTARAN' => 'integer',
        'TGL_WAWANCARA' => 'datetime',
    ];

    protected function setTempatWawancaraAttribute($value)
    {
        $this->attributes['TEMPAT_WAWANCARA'] = strip_tags(trim($value));
    }

    protected function setHasilWawancaraAttribute($value)
    {
        $this->attributes['HASIL_WAWANCARA'] = $value ? strip_tags(trim($value)) : null;
    }

    public function pendaftaran()
    {
        return $this->belongsTo(Pendaftaran::class, 'ID_PENDAFTARAN', 'ID_PENDAFTARAN');
    }

    public function karyawan()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }
}
