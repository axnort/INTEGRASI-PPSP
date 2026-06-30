<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Siswa;
use App\Models\Kurikulum\PklSiswa;

class MstKoleksiLaporan extends Model
{
    use HasFactory;

    protected $table = 'mst_koleksi_laporan';
    protected $primaryKey = 'ID_MST_LAPORAN';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_PKL_SISWA',
        'IS_DELETE',
    ];

    public function pklSiswa()
    {
        return $this->belongsTo(PklSiswa::class, 'ID_PKL_SISWA', 'ID_PKL_SISWA');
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
