<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class KategoriPrestasi extends Model
{
    use HasFactory;

    protected $table = 'ref_kategori_prestasi';
    protected $primaryKey = 'ID_REF_KAT_PRESTASI';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'NAMA_KAT_PRESTASI',
    ];

    protected $casts = [
        'ID_REF_KAT_PRESTASI' => 'integer',
    ];

    protected function setNamaKatPrestasiAttribute($value): void
    {
        $this->attributes['NAMA_KAT_PRESTASI'] = ucwords(strtolower(trim($value)));
    }

    protected static function booted(): void
    {
        static::deleting(function (KategoriPrestasi $kategori) {
            $isUsed = DB::table('ref_prestasi')->where('JENIS_PRESTASI', $kategori->NAMA_KAT_PRESTASI)->exists();

            if ($isUsed) {
                throw new \RuntimeException('Kategori prestasi tidak bisa dihapus karena masih digunakan pada referensi prestasi');
            }
        });
    }

    public function referensiPrestasis()
    {
        return $this->hasMany(ReferensiPrestasi::class, 'JENIS_PRESTASI', 'NAMA_KAT_PRESTASI');
    }
}
