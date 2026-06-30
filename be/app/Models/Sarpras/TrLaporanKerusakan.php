<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Karyawan as MstKaryawan;
use App\Models\Sarpras\MstInventaris;

class TrLaporanKerusakan extends Model
{
    use HasFactory;

    public $timestamps = false;
    public $incrementing = false;
    protected $keyType = 'int';
    protected $table = 'tr_laporan_kerusakan';
    protected $primaryKey = 'ID_TR_LAPORAN';

    protected $fillable = [
        'ID_TR_LAPORAN',
        'NIP_KARYAWAN',
        'TGL_LAPORAN_KERUSAKAN',
        'KETERANGAN_LAPORAN',
        'STATUS_LAPORAN_KERUSAKAN',
        'TINDAKLANJUT_LAPORAN',
    ];
    
    public function karyawan()
    {
        return $this->belongsTo(MstKaryawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Relasi ke inventaris melalui mst_inventaris.ID_TR_LAPORAN
     * (tabel tr_laporan_kerusakan tidak memiliki ID_INVENTARIS)
     */
    public function inventaris()
    {
        return $this->hasOne(MstInventaris::class, 'ID_TR_LAPORAN', 'ID_TR_LAPORAN');
    }
}
