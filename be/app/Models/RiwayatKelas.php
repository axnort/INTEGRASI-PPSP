<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class RiwayatKelas extends Model
{
    use HasFactory;

    protected $table = 'hst_kelas';
    protected $primaryKey = 'ID_HST_KELAS';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_SISWA_TETAP',
        'KODE_TA',
        'KELAS',
    ];

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(TahunAjaran::class, 'KODE_TA', 'KODE_TA');
    }
}
