<?php

// namespace App\Models;

// use Illuminate\Database\Eloquent\Model;
// use Illuminate\Database\Eloquent\Attributes\Table;

// #[Table(name: 'MST_KELAS', key: 'ID_KELAS', keyType: 'integer', timestamps: false)]
// class MstKelas extends Model
// {
//     protected $fillable = [
//         'ID_KELAS',
//         'KODE_KELAS',
//         'KUOTA_KELAS',
//     ];
// }

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\SiswaKelas;
use App\Models\Kurikulum\MstTingkat;
use App\Models\Kurikulum\RefProgramKeahlian;
use App\Models\Kurikulum\TrLessonPlan;
use App\Models\Karyawan;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class MstKelas extends Model
{
    use HasFactory;

    protected $table = 'mst_kelas';
    protected $primaryKey = 'ID_KELAS';
    public $incrementing = true;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_TINGKAT',
        'ID_PROG_KEAHLIAN',
        'KODE_KELAS',
        'IS_DELETE',
        'KUOTA_KELAS',
        'NIP_KARYAWAN'
    ];

    public function tingkat()
    {
        return $this->belongsTo(MstTingkat::class, 'ID_TINGKAT');
    }

    public function programKeahlian()
    {
        return $this->belongsTo(RefProgramKeahlian::class, 'ID_PROG_KEAHLIAN', 'ID_PROG_KEAHLIAN');
    }

    public function siswaKelas()
    {
        return $this->hasMany(SiswaKelas::class, 'ID_KELAS');
    }

    public function lessonPlan()
    {
        return $this->hasMany(TrLessonPlan::class, 'ID_KELAS');
    }

    public function waliKelas()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_KELAS = AutoIncrementManual::generateId('mst_kelas', 'ID_KELAS');
    //         });
    //     });
    // }
}
