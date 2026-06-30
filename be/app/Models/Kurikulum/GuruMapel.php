<?php

namespace App\Models\Kurikulum;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Kurikulum\MstMapel;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;
use App\Models\Karyawan;
use Illuminate\Support\Facades\DB;

class GuruMapel extends Model
{
    use HasFactory;

    protected $table = 'guru_mapel';
    protected $primaryKey = 'ID_GURU_MAPEL';
    public $incrementing = false;
    protected $keyType = 'int';
    public $timestamps = false;

    protected $fillable = [
        'NIP_KARYAWAN',
        'KODE_MAPEL'
    ];

    public function karyawan()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN');
    }

    public function mapel()
    {
        return $this->belongsTo(MstMapel::class, 'KODE_MAPEL');
    }

    public function atp()
    {
        return $this->hasMany(MstArahTujuanPembelajaran::class, 'ID_GURU_MAPEL');
    }
}
