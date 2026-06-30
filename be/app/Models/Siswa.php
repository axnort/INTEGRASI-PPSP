<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class Siswa extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $table = 'mst_siswa';
    protected $primaryKey = 'ID_SISWA_TETAP';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_PENDAFTARAN',
        'KODE_TA',
        'KODE_CALON_SISWA',
        'NISN_SISWA',
        'NAMA_SISWA_TETAP',
        'TGL_LAHIR_SISWA',
        'TEMPAT_LAHIR_SISWA',
        'GENDER_SISWA',
        'GOLDAR_SISWA',
        'NO_HP_SISWA',
        'EMAIL_SISWA',
        'ALAMAT_JALAN_SISWA',
        'RT_SISWA',
        'RW_SISWA',
        'KELURAHAN_SISWA',
        'KECAMATAN_SISWA',
        'KOTA_KAB_SISWA',
        'PROVINSI_SISWA',
        'KODE_POS_SISWA',
        'NIK_SISWA',
        'TAHUN_LULUS',
        'PASSWORD_SISWA',
        'NAMA_AYAH_SISWA',
        'NAMA_IBU_SISWA',
        'NAMA_WALI_SISWA',
        'PEKERJAAN_AYAH_SISWA',
        'PEKERJAAN_IBU_SISWA',
        'PEKERJAAN_WALI_SISWA',
        'IS_DELETE',
        'ID_PROG_KEAHLIAN',
    ];

    protected $hidden = [
        'PASSWORD_SISWA',
    ];

    protected $casts = [
        'ID_SISWA_TETAP' => 'integer',
        'ID_PENDAFTARAN' => 'integer',
        'KODE_TA' => 'integer',
        'TGL_LAHIR_SISWA' => 'datetime',
        'IS_DELETE' => 'integer',
        'ID_PROG_KEAHLIAN' => 'integer',
    ];

    protected function setNamaSiswaTetapAttribute($value): void
    {
        $this->attributes['NAMA_SISWA_TETAP'] = ucwords(strtolower(trim($value)));
    }

    protected function setEmailSiswaAttribute($value): void
    {
        $this->attributes['EMAIL_SISWA'] = strtolower(trim($value));
    }

    protected static function booted(): void
    {
        static::addGlobalScope('active', function (Builder $builder) {
            $builder->where('IS_DELETE', 0);
        });
    }

    public function getAuthPassword(): string
    {
        return $this->PASSWORD_SISWA;
    }

    public function pendaftaran()
    {
        return $this->belongsTo(Pendaftaran::class, 'ID_PENDAFTARAN', 'ID_PENDAFTARAN');
    }

    public function programKeahlian()
    {
        return $this->belongsTo(ProgramKeahlian::class, 'ID_PROG_KEAHLIAN', 'ID_PROG_KEAHLIAN');
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(TahunAjaran::class, 'KODE_TA', 'KODE_TA');
    }

    public function siswaKelas()
    {
        return $this->hasMany(SiswaKelas::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function riwayatKelas()
    {
        return $this->hasMany(RiwayatKelas::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function tracers()
    {
        return $this->hasMany(Tracer::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function prestasiPelanggaranSiswas()
    {
        return $this->hasMany(PrestasiPelanggaranSiswa::class, 'ID_SISWA_TERCATAT', 'ID_SISWA_TETAP');
    }

    public function suratPeringatanSiswas()
    {
        return $this->hasMany(SuratPeringatanSiswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    //TODO ini perpustakaan
        public function peminjaman()
    {
        return $this->hasMany(TrPeminjaman::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function kunjunganPerpus()
    {
        return $this->hasMany(TrKunjunganPerpus::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function booking()
    {
        return $this->hasMany(TrBooking::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

}

