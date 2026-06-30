<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SiswaKelas extends Model
{
    use HasFactory;

    protected $table = 'siswa_kelas';
    protected $primaryKey = 'ID_SISWA_KELAS';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'ID_SISWA_TETAP',
        'ID_KELAS',
        'KODE_TA',
    ];

    protected $casts = [
        'ID_SISWA_KELAS' => 'integer',
        'ID_SISWA_TETAP' => 'integer',
        'ID_KELAS' => 'integer',
        'KODE_TA' => 'integer',
    ];

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public function kelas()
    {
        return $this->belongsTo(Kelas::class, 'ID_KELAS', 'ID_KELAS');
    }

    public function tahunAjaran()
    {
        return $this->belongsTo(TahunAjaran::class, 'KODE_TA', 'KODE_TA');
    }
}
