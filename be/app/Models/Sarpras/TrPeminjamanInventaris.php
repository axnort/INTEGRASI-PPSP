<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use App\Models\Karyawan as MstKaryawan;

class TrPeminjamanInventaris extends Model
{
    use HasFactory;

    public $timestamps = false;
    public $incrementing = false;
    protected $table = 'tr_peminjaman_inventaris';
    protected $primaryKey = 'ID_TR_PEMINJAMAN_INV';
    protected $keyType = 'int';

    protected $fillable = [
        'ID_TR_PEMINJAMAN_INV',
        'NIP_KARYAWAN',
        'TGL_MULAI_PINJAM',
        'TGL_SELESAI_PINJAM',
        'STATUS_PEMINJAMAN_INV',
        'KETERANGAN_PEMINJAMAN_INV',
        'LINK_SURAT_PERMOHONAN',
        'NIP_VALIDATOR_PEMINJAMAN',
    ];

    public function karyawan()
    {
        return $this->belongsTo(MstKaryawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    public function validator()
    {
        return $this->belongsTo(MstKaryawan::class, 'NIP_VALIDATOR_PEMINJAMAN', 'NIP_KARYAWAN');
    }

    public function detailPeminjaman()
    {
        return $this->hasMany(DtPeminjamanInventaris::class, 'ID_TR_PEMINJAMAN_INV', 'ID_TR_PEMINJAMAN_INV');
    }
}
