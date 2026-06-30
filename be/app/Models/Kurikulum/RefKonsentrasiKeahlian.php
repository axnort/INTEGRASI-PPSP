<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\RefProgramKeahlian;
use App\Models\Kurikulum\MstMapel;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;
class RefKonsentrasiKeahlian extends Model
{
    use HasFactory;

    protected $table = 'ref_konsentrasi_keahlian';
    protected $primaryKey = 'ID_KONSENTRASI_KEAHLIAN';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'ID_KONSENTRASI_KEAHLIAN',
        'ID_PROG_KEAHLIAN',
        'NAMA_KONSENTRASI_KEAHLIAN'
    ];

    public function programKeahlian()
    {
        return $this->belongsTo(RefProgramKeahlian::class, 'ID_PROG_KEAHLIAN');
    }

    public function mapel()
    {
        return $this->hasMany(MstMapel::class, 'ID_KONSENTRASI_KEAHLIAN');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_KONSENTRASI_KEAHLIAN = AutoIncrementManual::generateId('ref_konsentrasi_keahlian', 'ID_KONSENTRASI_KEAHLIAN');
    //         });
    //     });
    // }
}
