<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Siswa;
use App\Models\Kurikulum\MstKelas;
use App\Models\Kurikulum\RefTa;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;
class SiswaKelas extends Model
{
    use HasFactory;

    protected $table = 'siswa_kelas';
    protected $primaryKey = 'ID_SISWA_KELAS';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_SISWA_TETAP',
        'ID_KELAS',
        'KODE_TA'
    ];

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP');
    }

    public function kelas()
    {
        return $this->belongsTo(MstKelas::class, 'ID_KELAS');
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(RefTa::class, 'KODE_TA');
    }

    public function nilai()
    {
        return $this->hasMany(DtNilai::class, 'ID_SISWA_KELAS');
    }
    
    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_SISWA_KELAS = AutoIncrementManual::generateId('siswa_kelas', 'ID_SISWA_KELAS');
    //         });
    //     });
    // }
}