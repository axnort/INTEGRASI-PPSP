<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\TrJadwal;
use App\Models\Kurikulum\SiswaKelas;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;
class PresensiSiswa extends Model
{
    use HasFactory;

    protected $table = 'presensi_siswa';
    protected $primaryKey = 'ID_PRESENSI_SISWA';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_TR_JADWAL',
        'ID_SISWA_KELAS',
        'STATUS_PRESENSI_SISWA'
    ];

    public function jadwal()
    {
        return $this->belongsTo(TrJadwal::class, 'ID_TR_JADWAL');
    }

    public function siswaKelas()
    {
        return $this->belongsTo(SiswaKelas::class, 'ID_SISWA_KELAS');
    }

    protected static function booted()
    {
        static::creating(function ($model) {
            if (!$model->ID_PRESENSI_SISWA) {
                DB::transaction(function () use ($model) {
                    $model->ID_PRESENSI_SISWA = AutoIncrementManual::generateId('presensi_siswa', 'ID_PRESENSI_SISWA');
                });
            }
        });
    }
}
