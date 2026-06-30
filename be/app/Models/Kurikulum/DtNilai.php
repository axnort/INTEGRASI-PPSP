<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\SiswaKelas;
use App\Models\Kurikulum\MstMapel;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class DtNilai extends Model
{
    use HasFactory;

    protected $table = 'dt_nilai';
    protected $primaryKey = 'ID_DT_NILAI';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_SISWA_KELAS',
        'KODE_MAPEL',
        'JENIS_NILAI',
        'NILAI_KOMPONEN'
    ];

    public function siswaKelas()
    {
        return $this->belongsTo(SiswaKelas::class, 'ID_SISWA_KELAS');
    }

    public function mapel()
    {
        return $this->belongsTo(MstMapel::class, 'KODE_MAPEL');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_DT_NILAI = AutoIncrementManual::generateId('dt_nilai', 'ID_DT_NILAI');
    //         });
    //     });
    // }
}