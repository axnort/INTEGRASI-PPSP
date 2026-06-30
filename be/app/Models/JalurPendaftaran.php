<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class JalurPendaftaran extends Model
{
    use HasFactory;

    protected $table = 'ref_jalur_pendaftaran';
    protected $primaryKey = 'ID_JALUR_PENDAFTARAN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'KODE_TA',
        'NAMA_JALUR',
        'TGL_MULAI_JALUR',
        'TGL_SELESAI_JALUR',
        'KETERANGAN_JALUR',
    ];

    protected $casts = [
        'ID_JALUR_PENDAFTARAN' => 'integer',
        'KODE_TA' => 'integer',
        'TGL_MULAI_JALUR' => 'datetime',
        'TGL_SELESAI_JALUR' => 'datetime',
    ];

    protected function setNamaJalurAttribute($value)
    {
        $this->attributes['NAMA_JALUR'] = ucwords(strtolower(trim($value)));
    }

    protected function setKeteranganJalurAttribute($value)
    {
        $this->attributes['KETERANGAN_JALUR'] = $value ? strip_tags(trim($value)) : null;
    }

    protected static function booted()
    {
        static::deleting(function ($jalur) {
            $jalur->pendaftarans()->delete();
        });
    }

    public function pendaftarans()
    {
        return $this->hasMany(Pendaftaran::class, 'JALUR_PENDAF', 'ID_JALUR_PENDAFTARAN');
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(TahunAjaran::class, 'KODE_TA', 'KODE_TA');
    }
}
