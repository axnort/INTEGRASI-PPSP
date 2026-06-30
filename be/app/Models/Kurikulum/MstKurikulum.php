<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstMapel;
use App\Models\Kurikulum\RefProgramKeahlian;
use Illuminate\Support\Facades\DB;
use App\Services\AutoIncrementManual;

class MstKurikulum extends Model
{
    use HasFactory;

    protected $table = 'mst_kurikulum';
    protected $primaryKey = 'ID_KURIKULUM';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NAMA_KURIKULUM',
        'NO_SK_PENETAPAN',
        'STATUS_KURIKULUM',
        // 'STATUS_PENGAJUAN',
        'IS_DELETE'
    ];

    public function mapel()
    {
        return $this->hasMany(MstMapel::class, 'ID_KURIKULUM');
    }

    public function programKeahlian()
    {
        return $this->hasMany(RefProgramKeahlian::class, 'ID_KURIKULUM');
    }

    // // auto generate id
    // protected static function booted()
    // {
    //     static::creating(function ($model) {
    //         DB::transaction(function () use ($model) {
    //             $model->ID_KURIKULUM = AutoIncrementManual::generateId('mst_kurikulum', 'ID_KURIKULUM');
    //         });
    //     });
    // }
}
