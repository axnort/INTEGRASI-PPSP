<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstKurikulum;
use App\Models\Siswa;
use App\Models\Kurikulum\RefKonsentrasiKeahlian;
use App\Models\Kurikulum\MstMapel;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;
class RefProgramKeahlian extends Model
{
    use HasFactory;

    protected $table = 'ref_program_keahlian';
    protected $primaryKey = 'ID_PROG_KEAHLIAN';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_PROG_KEAHLIAN',
        'ID_KURIKULUM',
        'NAMA_PROG_KEAHLIAN'
    ];

    public function kurikulum()
    {
        return $this->belongsTo(MstKurikulum::class, 'ID_KURIKULUM');
    }

    public function konsentrasiKeahlian()
    {
        return $this->hasMany(RefKonsentrasiKeahlian::class, 'ID_PROG_KEAHLIAN');
    }

    public function mapel()
    {
        return $this->hasMany(MstMapel::class, 'ID_PROG_KEAHLIAN');
    }

    public function siswa()
    {
        return $this->hasMany(Siswa::class, 'ID_PROG_KEAHLIAN', 'ID_PROG_KEAHLIAN');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_PROG_KEAHLIAN = AutoIncrementManual::generateId('ref_program_keahlian', 'ID_PROG_KEAHLIAN');
    //         });
    //     });
    // }
}
