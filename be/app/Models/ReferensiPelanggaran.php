<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ReferensiPelanggaran extends Model
{
    use HasFactory;

    protected $table = 'ref_pelanggaran';
    protected $primaryKey = 'ID_REF_PELANGGARAN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'NAMA_PELANGGARAN',
        'JENIS_PELANGGARAN',
        'POIN_PELANGGARAN',
    ];

    protected $casts = [
        'ID_REF_PELANGGARAN' => 'integer',
        'POIN_PELANGGARAN' => 'integer',
    ];

    protected function getIdKategoriPelanggaranAttribute()
    {
        return $this->kategoriPelanggaran?->ID_REF_KAT_PELANGGARAN;
    }

    protected function setNamaPelanggaranAttribute($value): void
    {
        $this->attributes['NAMA_PELANGGARAN'] = ucwords(strtolower(trim($value)));
    }

    protected function setJenisPelanggaranAttribute($value): void
    {
        $this->attributes['JENIS_PELANGGARAN'] = $value ? ucwords(strtolower(trim($value))) : null;
    }

    protected static function booted(): void
    {
        static::deleting(function (ReferensiPelanggaran $referensiPelanggaran) {
            if (!Schema::hasTable('tr_prestasi_pelanggaran_siswa')) {
                return;
            }

            $isUsed = DB::table('tr_prestasi_pelanggaran_siswa')
                ->where('NAMA_PELANGGARAN_SISWA', $referensiPelanggaran->NAMA_PELANGGARAN)
                ->exists();

            if ($isUsed) {
                throw new \RuntimeException('Data poin pelanggaran tidak bisa dihapus karena sudah tercatat dalam riwayat poin siswa.');
            }
        });
    }

    public function kategoriPelanggaran()
    {
        return $this->belongsTo(KategoriPelanggaran::class, 'JENIS_PELANGGARAN', 'NAMA_KAT_PELANGGARAN');
    }
}
