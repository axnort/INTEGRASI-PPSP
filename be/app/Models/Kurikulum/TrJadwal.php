<?php

// namespace App\Models;

// use Illuminate\Database\Eloquent\Attributes\Table;
// use Illuminate\Database\Eloquent\Factories\HasFactory;
// use Illuminate\Database\Eloquent\Model;

// #[Table(name: 'TR_JADWAL', key: 'ID_TR_JADWAL', keyType: 'integer', timestamps: false)]
// class TrJadwal extends Model
// {
//     /** @use HasFactory<\Database\Factories\TrJadwalFactory> */
//     use HasFactory;
// }

namespace App\Models\Kurikulum;

use App\Models\Kurikulum\AasSession;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\Karyawan;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class TrJadwal extends Model
{
    use HasFactory;

    protected $table = 'tr_jadwal';
    protected $primaryKey = 'ID_TR_JADWAL';
    public $incrementing = true;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_KELAS',
        'NIP_KARYAWAN',
        'KODE_MAPEL',
        'HARI_JADWAL',
        'TGL_JADWAL',
        'RUANGAN_MAPEL',
        'JAM_MULAI_MAPEL',
        'JAM_SELESAI_MAPEL',
        'IS_DELETE',
        'IS_REPEAT',
        'REPEAT_GROUP'
    ];

    public function kelas()
    {
        return $this->belongsTo(MstKelas::class, 'ID_KELAS');
    }

    public function mapel()
    {
        return $this->belongsTo(MstMapel::class, 'KODE_MAPEL');
    }

    public function presensi()
    {
        return $this->hasMany(PresensiSiswa::class, 'ID_TR_JADWAL');
    }

    public function karyawan()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN');
    }

    public function aasSessions()
    {
        return $this->hasMany(AasSession::class, 'ID_TR_JADWAL', 'ID_TR_JADWAL');
    }
    
    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_TR_JADWAL = AutoIncrementManual::generateId('tr_jadwal', 'ID_TR_JADWAL');
    //         });
    //     });
    // }
}
