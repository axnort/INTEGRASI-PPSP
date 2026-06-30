<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ReferensiPrestasi extends Model
{
    use HasFactory;

    protected $table = 'ref_prestasi';
    protected $primaryKey = 'ID_REF_PRESTASI';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'NAMA_PRESTASI',
        'JENIS_PRESTASI',
        'POIN_PRESTASI',
    ];

    protected $casts = [
        'ID_REF_PRESTASI' => 'integer',
        'POIN_PRESTASI' => 'integer',
    ];

    protected function getIdKategoriPrestasiAttribute()
    {
        return $this->kategoriPrestasi?->ID_REF_KAT_PRESTASI;
    }

    protected function setNamaPrestasiAttribute($value): void
    {
        $this->attributes['NAMA_PRESTASI'] = ucwords(strtolower(trim($value)));
    }

    protected function setJenisPrestasiAttribute($value): void
    {
        $this->attributes['JENIS_PRESTASI'] = $value ? ucwords(strtolower(trim($value))) : null;
    }

    protected static function booted(): void
    {
        static::deleting(function (ReferensiPrestasi $referensiPrestasi) {
            if (!Schema::hasTable('tr_prestasi_pelanggaran_siswa')) {
                return;
            }

            $isUsed = DB::table('tr_prestasi_pelanggaran_siswa')->where('NAMA_PRESTASI_SISWA', $referensiPrestasi->NAMA_PRESTASI)->exists();

            if ($isUsed) {
                throw new \RuntimeException('Data poin prestasi tidak bisa dihapus karena sudah tercatat dalam riwayat prestasi siswa.');
            }
        });
    }

    public function kategoriPrestasi()
    {
        return $this->belongsTo(KategoriPrestasi::class, 'JENIS_PRESTASI', 'NAMA_KAT_PRESTASI');
    }
}
