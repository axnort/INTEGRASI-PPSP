<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Laravel\Sanctum\HasApiTokens;

class CalonSiswa extends Authenticatable
{
    use HasApiTokens, HasFactory;

    protected $table = 'mst_calon_siswa';
    protected $primaryKey = 'KODE_CALON';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'KODE_TA',
        'NAMA_CALON',
        'EMAIL_CALON_SISWA',
        'NISN_CALON',
        'TGL_LAHIR_CALON',
        'GENDER_CALON',
        'TEMPAT_LAHIR_CALON',
        'NO_HP_CALON',
        'GOLDAR_CALON',
        'ALAMAT_JALAN_CALON',
        'RT_CALON',
        'RW_CALON',
        'KELURAHAN_CALON',
        'KECAMATAN_CALON',
        'KOTA_KAB_CALON',
        'PROVINSI_CALON',
        'KODE_POS_CALON',
        'STATUS_TINGGAL',
        'NIK_CALON',
        'AGAMA_CALON',
        'ASAL_SEKOLAH',
        'ALAMAT_ASAL_SEKOLAH',
        'STATUS_ASAL_SEKOLAH',
        'NAMA_AYAH',
        'NAMA_IBU',
        'NAMA_WALI',
        'PEKERJAAN_AYAH',
        'PEKERJAAN_IBU',
        'PENGHASILAN_AYAH',
        'PENGHASILAN_IBU',
        'JUMLAH_PENGHASILAN_ORTU',
        'JARAK_RUMAH',
        'JENIS_TRANSPORTASI',
        'ALAMAT_WALI',
        'PEKERJAAN_WALI',
        'IS_DELETE',
        'PASSWORD_CALON_SISWA',
    ];

    protected $hidden = [
        'PASSWORD_CALON_SISWA',
    ];

    protected $casts = [
        'KODE_CALON' => 'integer',
        'KODE_TA' => 'integer',
        'TGL_LAHIR_CALON' => 'datetime',
        'PENGHASILAN_AYAH' => 'integer',
        'PENGHASILAN_IBU' => 'integer',
        'JUMLAH_PENGHASILAN_ORTU' => 'integer',
        'BAYAR_SPS' => 'integer',
        'IS_DELETE' => 'boolean',
    ];

    protected function setNamaCalonAttribute($value) { $this->attributes['NAMA_CALON'] = ucwords(strtolower(trim($value))); }
    protected function setTempatLahirCalonAttribute($value) { $this->attributes['TEMPAT_LAHIR_CALON'] = ucwords(strtolower(trim($value))); }
    protected function setNamaAyahAttribute($value) { $this->attributes['NAMA_AYAH'] = ucwords(strtolower(trim($value))); }
    protected function setNamaIbuAttribute($value) { $this->attributes['NAMA_IBU'] = ucwords(strtolower(trim($value))); }
    protected function setNamaWaliAttribute($value) { $this->attributes['NAMA_WALI'] = $value ? ucwords(strtolower(trim($value))) : null; }
    protected function setKelurahanCalonAttribute($value) { $this->attributes['KELURAHAN_CALON'] = ucwords(strtolower(trim($value))); }
    protected function setKecamatanCalonAttribute($value) { $this->attributes['KECAMATAN_CALON'] = ucwords(strtolower(trim($value))); }
    protected function setKotaKabCalonAttribute($value) { $this->attributes['KOTA_KAB_CALON'] = ucwords(strtolower(trim($value))); }

    protected static function booted()
    {
        static::deleting(function ($calonSiswa) {
            $calonSiswa->pendaftarans()->delete();
            $calonSiswa->prestasis()->delete();
        });
    }

    public function getAuthPassword(): string
    {
        return $this->PASSWORD_CALON_SISWA;
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(TahunAjaran::class, 'KODE_TA', 'KODE_TA');
    }

    public function pendaftarans()
    {
        return $this->hasMany(Pendaftaran::class, 'KODE_CALON', 'KODE_CALON');
    }

    public function prestasis()
    {
        return $this->hasMany(PrestasiCalonSiswa::class, 'KODE_CALON', 'KODE_CALON');
    }
}
