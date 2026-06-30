<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class PrestasiPelanggaranSiswa extends Model
{
    use HasFactory;

    protected $table = 'tr_prestasi_pelanggaran_siswa';
    protected $primaryKey = 'ID_PRESTASI_PELANGGARAN_SISWA';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'KODE_TA',
        'ID_SISWA_TERCATAT',
        'NAMA_PRESTASI_SISWA',
        'POIN_PRESTASI_SISWA',
        'NAMA_PELANGGARAN_SISWA',
        'POIN_PELANGGARAN',
    ];

    protected $casts = [
        'ID_PRESTASI_PELANGGARAN_SISWA' => 'integer',
        'KODE_TA' => 'integer',
        'ID_SISWA_TERCATAT' => 'integer',
        'POIN_PRESTASI_SISWA' => 'integer',
        'POIN_PELANGGARAN' => 'integer',
    ];

    protected function setNamaPrestasiSiswaAttribute($value): void
    {
        $this->attributes['NAMA_PRESTASI_SISWA'] = $value ? trim($value) : null;
    }

    protected function setNamaPelanggaranSiswaAttribute($value): void
    {
        $this->attributes['NAMA_PELANGGARAN_SISWA'] = $value ? trim($value) : null;
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(TahunAjaran::class, 'KODE_TA', 'KODE_TA');
    }

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TERCATAT', 'ID_SISWA_TETAP');
    }

    public function referensiPrestasi()
    {
        return $this->belongsTo(ReferensiPrestasi::class, 'NAMA_PRESTASI_SISWA', 'NAMA_PRESTASI');
    }

    public function referensiPelanggaran()
    {
        return $this->belongsTo(ReferensiPelanggaran::class, 'NAMA_PELANGGARAN_SISWA', 'NAMA_PELANGGARAN');
    }
}
