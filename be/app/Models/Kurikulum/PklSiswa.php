<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Siswa;
use App\Models\Kurikulum\MitraPkl;
use App\Models\Kurikulum\RefTa;
use App\Models\Kurikulum\MstKoleksiLaporan;

class PklSiswa extends Model
{
    use HasFactory;

    protected $table = 'pkl_siswa';
    protected $primaryKey = 'ID_PKL_SISWA';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_SISWA_TETAP',
        'ID_MITRA_PKL',
        'NIP_KARYAWAN',
        'KODE_TA', 
        'STATUS_PKL_SISWA',
        'TGL_MULAI_PKL_SISWA',
        'TGL_SELESAI_PKL_SISWA',
        'NILAI_PKL',
        'JUDUL_LAPORAN_PKL',
        'LINK_LAPORAN_PKL',
        'LINK_GAMBAR_MAP',
        'JARAK_KE_MITRA',
    ];

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP');
    }

    public function mitra_pkl()
    {
        return $this->belongsTo(MitraPkl::class, 'ID_MITRA_PKL', 'ID_MITRA_PKL');
    }

    public function karyawan()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN');
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(RefTa::class, 'KODE_TA', 'KODE_TA');
    }
    
    public function koleksiLaporan()
    {
        return $this->hasMany(MstKoleksiLaporan::class, 'ID_PKL_SISWA', 'ID_PKL_SISWA');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_PKL_SISWA = AutoIncrementManual::generateId('pkl_siswa', 'ID_PKL_SISWA');
    //         });
    //     });
    // }
}
