<?php

namespace App\Models;

use App\Models\MstKaryawan;
use App\Models\MstSiswa;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class NilaiKinerjaCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'nilai_kinerja_coffeeshop';
    protected $primaryKey = 'ID_NILAI_KINERJA';
    protected $keyType = 'int';
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = [
        'ID_NILAI_KINERJA',
        'ID_SISWA_TETAP',
        'ID_JADWAL_COFFEESHOP',
        'KET_KINERJA',
        'NILAI_KINERJA',
        'NIP_VALIDATOR_KOORDINATOR',
    ];

    protected $casts = [
        'NILAI_KINERJA' => 'float',
    ];

    public function siswaTetap()
    {
        return $this->belongsTo(MstSiswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function jadwalCoffeeshop()
    {
        return $this->belongsTo(JadwalCoffeeshop::class, 'ID_JADWAL_COFFEESHOP', 'ID_JADWAL_COFFEESHOP');
    }

    public function validatorKoordinator()
    {
        return $this->belongsTo(MstKaryawan::class, 'NIP_VALIDATOR_KOORDINATOR', 'NIP_KARYAWAN');
    }

    public function detailPenilaian()
    {
        return $this->hasMany(DtPenilaianKinerjaCoffeeshop::class, 'ID_NILAI_KINERJA', 'ID_NILAI_KINERJA')
            ->orderBy('ID_DT_NILAI_KINERJA');
    }
}
