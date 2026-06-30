<?php

namespace App\Models\Sarpras;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class DtPeminjamanInventaris extends Model
{
    use HasFactory;

    public $timestamps = false;
    public $incrementing = false;
    protected $table = 'dt_peminjaman_inventaris';
    protected $primaryKey = 'ID_DT_PINJAM_INV';
    protected $keyType = 'int';

    protected $fillable = [
        'ID_DT_PINJAM_INV',
        'ID_TR_PEMINJAMAN_INV',
        'ID_INVENTARIS',
        'ID_RUANG',
        'KONDISI_SEBELUM',
        'KONDISI_SESUDAH',
    ];

    public function headerPeminjaman()
    {
        return $this->belongsTo(
            TrPeminjamanInventaris::class,
            'ID_TR_PEMINJAMAN_INV',
            'ID_TR_PEMINJAMAN_INV'
        );
    }

    public function peminjamanInventaris()
    {
        return $this->belongsTo(TrPeminjamanInventaris::class, 'ID_TR_PEMINJAMAN_INV', 'ID_TR_PEMINJAMAN_INV');
    }

    public function inventaris()
    {
        return $this->belongsTo(MstInventaris::class, 'ID_INVENTARIS', 'ID_INVENTARIS');
    }

    public function ruang()
    {
        return $this->belongsTo(MstRuang::class, 'ID_RUANG', 'ID_RUANG');
    }
}
