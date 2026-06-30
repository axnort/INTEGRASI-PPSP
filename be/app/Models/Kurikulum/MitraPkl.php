<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\PklSiswa;

class MitraPkl extends Model
{
    use HasFactory;

    protected $table = 'mitra_pkl';
    protected $primaryKey = 'ID_MITRA_PKL';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NAMA_MITRA_PKL',
        'STATUS_MITRA_PKL',
        'ALAMAT_MITRA_PKL',
        'NO_TELP_MITRA_PKL',
        'NO_MOU_PKL',
        'KUOTA_PKL',
        'ID_SISWA_TETAP',
    ];

    public function pklSiswa()
    {
        return $this->hasMany(PklSiswa::class, 'ID_MITRA_PKL', 'ID_MITRA_PKL');
    }

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_MITRA_PKL = AutoIncrementManual::generateId('mitra_pkl', 'ID_MITRA_PKL');
    //         });
    //     });
    // }
}
