<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use App\Models\Kurikulum\MstMapel;

#[Table(name: 'tr_jadwal', key: 'ID_TR_JADWAL', keyType: 'integer', timestamps: false)]
class TrJadwal extends Model
{
    /** @use HasFactory<\Database\Factories\TrJadwalFactory> */
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'KODE_MAPEL',
        'ID_KELAS',
        'HARI_JADWAL',
        'TGL_JADWAL',
        'RUANGAN_MAPEL',
        'JAM_MULAI_MAPEL',
        'JAM_SELESAI_MAPEL',
        'IS_DELETE',
        'IS_REPEAT',
        'REPEAT_GROUP',
    ];

    protected function casts(): array
    {
        return [
            'ID_TR_JADWAL' => 'integer',
            'ID_KELAS' => 'integer',
            'TGL_JADWAL' => 'date',
            'IS_DELETE' => 'boolean',
            'IS_REPEAT' => 'boolean',
        ];
    }

    public function karyawan(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    public function mapel(): BelongsTo
    {
        return $this->belongsTo(MstMapel::class, 'KODE_MAPEL', 'KODE_MAPEL');
    }

    public function kelas(): BelongsTo
    {
        return $this->belongsTo(Kelas::class, 'ID_KELAS', 'ID_KELAS');
    }
}
