<?php

namespace App\Models;

use App\Models\Karyawan;
use App\Models\MstSiswa;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class JadwalCoffeeshop extends Model
{
    use HasFactory;

    protected $table = 'jadwal_coffeeshop';
    protected $primaryKey = 'ID_JADWAL_COFFEESHOP';
    protected $keyType = 'int';
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = [
        'ID_JADWAL_COFFEESHOP',
        'ID_ROLE_COFFEESHOP',
        'ID_SISWA_TETAP',
        'NIP_KARYAWAN',
        'ID_NILAI_KINERJA',
        'TANGGAL_JADWAL_COFFEESHOP',
        'STATUS_PRESENSI',
        'NIP_VALIDATOR_PRESENSI',
    ];

    protected $casts = [
        'TANGGAL_JADWAL_COFFEESHOP' => 'date',
    ];

    public function roleCoffeeshop()
    {
        return $this->belongsTo(RoleCoffeeshop::class, 'ID_ROLE_COFFEESHOP', 'ID_ROLE_COFFEESHOP');
    }

    public function siswaTetap()
    {
        return $this->belongsTo(MstSiswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function karyawan()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    public function validatorPresensi()
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_PRESENSI', 'NIP_KARYAWAN');
    }

    public function nilaiKinerja()
    {
        return $this->belongsTo(NilaiKinerjaCoffeeshop::class, 'ID_NILAI_KINERJA', 'ID_NILAI_KINERJA');
    }

    public function daftarNilaiKinerja()
    {
        return $this->hasMany(NilaiKinerjaCoffeeshop::class, 'ID_JADWAL_COFFEESHOP', 'ID_JADWAL_COFFEESHOP');
    }

    public function pembelianBahanBaku()
    {
        return $this->hasMany(TrPembelianBahanBaku::class, 'ID_JADWAL_COFFEESHOP', 'ID_JADWAL_COFFEESHOP');
    }

    public function penjualan()
    {
        return $this->hasMany(TrPenjualanCoffeeshop::class, 'ID_JADWAL_COFFEESHOP', 'ID_JADWAL_COFFEESHOP');
    }
}
