<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Siswa;
class RefTa extends Model
{
    use HasFactory;

    protected $table = 'ref_ta';
    protected $primaryKey = 'KODE_TA';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'KODE_TA',
        'TA',
        'SEMESTER',
        'IS_CURRENT'
    ];

    public function siswa()
    {
        return $this->hasMany(Siswa::class, 'KODE_TA');
    }

    public function pklSiswa()
    {
        return $this->hasMany(PklSiswa::class, 'KODE_TA');
    }

    public function mapel()
    {
        return $this->hasMany(MstMapel::class, 'KODE_TA');
    }
    
    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->KODE_TA = AutoIncrementManual::generateId('ref_ta', 'KODE_TA');
    //         });
    //     });
    // }
}
