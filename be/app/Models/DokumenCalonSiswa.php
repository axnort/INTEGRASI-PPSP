<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DokumenCalonSiswa extends Model
{
    use HasFactory;

    protected $table = 'dokumen_calon_siswa';
    protected $primaryKey = 'ID_DOKUMEN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_PENDAFTARAN',
        'NAMA_DOKUMEN',
        'JENIS_DOKUMEN',
        'LINK_DOKUMEN_CALON',
        'STATUS_VERIF_DOKUMEN',
    ];

    protected $casts = [
        'ID_DOKUMEN' => 'integer',
        'ID_PENDAFTARAN' => 'integer',
    ];

    protected function setNamaDokumenAttribute($value)
    {
        $this->attributes['NAMA_DOKUMEN'] = ucwords(strtolower(trim($value)));
    }

    protected function setStatusVerifDokumenAttribute($value)
    {
        $this->attributes['STATUS_VERIF_DOKUMEN'] = $value !== null ? strtoupper(trim($value)) : null;
    }

    protected function getStatusVerifDokumenAttribute($value)
    {
        return $value !== null ? strtoupper(trim($value)) : null;
    }

    protected static function booted()
    {
        static::deleting(function ($dokumen) {
            if (in_array($dokumen->STATUS_VERIF_DOKUMEN, ['TERVERIFIKASI', 'VERIFIED', 'DISETUJUI', '1'])) {
                throw new \Exception("Dokumen yang sudah diverifikasi tidak dapat dihapus untuk menjaga integritas data pendaftaran.");
            }
        });
    }

    public function pendaftaran()
    {
        return $this->belongsTo(Pendaftaran::class, 'ID_PENDAFTARAN', 'ID_PENDAFTARAN');
    }
}
