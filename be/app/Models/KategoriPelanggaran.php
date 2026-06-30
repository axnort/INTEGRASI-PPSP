<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class KategoriPelanggaran extends Model
{
    use HasFactory;

    protected $table = 'ref_kat_pelanggaran';
    protected $primaryKey = 'ID_REF_KAT_PELANGGARAN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'NAMA_KAT_PELANGGARAN',
    ];

    protected $casts = [
        'ID_REF_KAT_PELANGGARAN' => 'integer',
    ];

    protected function setNamaKatPelanggaranAttribute($value): void
    {
        $this->attributes['NAMA_KAT_PELANGGARAN'] = ucwords(strtolower(trim($value)));
    }

    protected static function booted(): void
    {
        static::deleting(function (KategoriPelanggaran $kategori) {
            if (!Schema::hasTable('ref_pelanggaran')) {
                return;
            }

            $isUsed = DB::table('ref_pelanggaran')
                ->where('JENIS_PELANGGARAN', $kategori->NAMA_KAT_PELANGGARAN)
                ->exists();

            if ($isUsed) {
                throw new \RuntimeException('Kategori pelanggaran tidak bisa dihapus karena masih digunakan pada referensi pelanggaran.');
            }
        });
    }

    public function referensiPelanggarans()
    {
        return $this->hasMany(ReferensiPelanggaran::class, 'JENIS_PELANGGARAN', 'NAMA_KAT_PELANGGARAN');
    }
}
