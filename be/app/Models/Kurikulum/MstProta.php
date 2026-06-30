<?php

namespace App\Models\Kurikulum;
use Illuminate\Database\Eloquent\Model;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;

class MstProta extends Model
{
    protected $table = 'mst_prota';
    protected $primaryKey = 'ID_PROTA';
    public $incrementing = true;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_PROTA',
        'ID_ATP',
        'NAMA_MAPEL',
        'POKOK_MATERI',
        'ALOKASI_JP',
        'ALOKASI_TA',
        'NIP_VALIDATOR_PROTA',
        'IS_DELETE',
        'STATUS_PROTA',
    ];

    public function atp()
    {
        return $this->belongsTo(MstArahTujuanPembelajaran::class, 'ID_ATP');
    }

    public function prosem()
    {
        return $this->hasMany(MstProsem::class, 'ID_PROTA');
    }

    // buat export
    public function getMapelAttribute()
    {
        return $this->atp?->guru?->mapel;
    }
}
