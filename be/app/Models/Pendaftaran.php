<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Pendaftaran extends Model
{
    use HasFactory;

    protected $table = 'tr_pendaftaran';
    protected $primaryKey = 'ID_PENDAFTARAN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'KODE_CALON',
        'KODE_TA',
        'NO_PENDAFTARAN',
        'TGL_DAFTAR',
        'BUKTI_BAYAR',
        'BAYAR_SPS',
        'NILAI_BHS_INDO',
        'NILAI_BHS_ING',
        'NILAI_MTK',
        'NILAI_IPA',
        'UKURAN_BAJU',
        'PILIHAN_PRODI',
        'SUMBER_INFO',
        'ALASAN_DAFTAR',
        'ALASAN_PRODI',
        'HOBI',
        'CITA_CITA',
        'ORANG_DIHORMATI',
        'ORGANISASI_DIIKUTI',
        'JALUR_PENDAF',
        'STATUS_PENDAF',
        'STATUS_VERIF_BAYAR',
    ];

    protected $casts = [
        'ID_PENDAFTARAN' => 'integer',
        'KODE_CALON' => 'integer',
        'KODE_TA' => 'integer',
        'JALUR_PENDAF' => 'integer',
        'TGL_DAFTAR' => 'datetime',
        'BAYAR_SPS' => 'integer',
        'NILAI_BHS_INDO' => 'float',
        'NILAI_BHS_ING' => 'float',
        'NILAI_MTK' => 'float',
        'NILAI_IPA' => 'float',
    ];

    protected function setAlasanDaftarAttribute($value): void
    {
        $this->attributes['ALASAN_DAFTAR'] = $value ? strip_tags(trim($value)) : null;
    }

    protected function setAlasanProdiAttribute($value): void
    {
        $this->attributes['ALASAN_PRODI'] = $value ? strip_tags(trim($value)) : null;
    }

    protected function setHobiAttribute($value): void
    {
        $this->attributes['HOBI'] = $value ? strip_tags(trim($value)) : null;
    }

    protected function setCitaCitaAttribute($value): void
    {
        $this->attributes['CITA_CITA'] = $value ? strip_tags(trim($value)) : null;
    }

    protected function setOrangDihormatiAttribute($value): void
    {
        $this->attributes['ORANG_DIHORMATI'] = $value ? strip_tags(trim($value)) : null;
    }

    protected function setOrganisasiDiikutiAttribute($value): void
    {
        $this->attributes['ORGANISASI_DIIKUTI'] = $value ? strip_tags(trim($value)) : null;
    }

    public function calonSiswa()
    {
        return $this->belongsTo(CalonSiswa::class, 'KODE_CALON', 'KODE_CALON');
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(TahunAjaran::class, 'KODE_TA', 'KODE_TA');
    }

    public function jalurPendaftaran()
    {
        return $this->belongsTo(JalurPendaftaran::class, 'JALUR_PENDAF', 'ID_JALUR_PENDAFTARAN');
    }

    public function dokumenCalonSiswas()
    {
        return $this->hasMany(DokumenCalonSiswa::class, 'ID_PENDAFTARAN', 'ID_PENDAFTARAN');
    }

    public function siswas()
    {
        return $this->hasMany(Siswa::class, 'ID_PENDAFTARAN', 'ID_PENDAFTARAN');
    }

    public function wawancaras()
    {
        return $this->hasMany(Wawancara::class, 'ID_PENDAFTARAN', 'ID_PENDAFTARAN');
    }
}
