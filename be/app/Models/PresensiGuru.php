<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Table(name: 'tr_presensi_guru', key: 'id_presensi_guru', keyType: 'integer', timestamps: true)]
class PresensiGuru extends Model
{
    use HasFactory;

    protected $fillable = [
        'nip_karyawan',
        'id_jurnal_mengajar',
        'tgl_masuk',
        'jam_masuk',
        'jam_keluar',
        'status_presensi_guru',
    ];

    protected function casts(): array
    {
        return [
            'tgl_masuk' => 'date',
        ];
    }

    /**
     * Guru yang melakukan presensi.
     */
    public function guru(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'nip_karyawan', 'nip_karyawan');
    }

    /**
     * Jurnal mengajar terkait.
     */
    public function jurnalMengajar(): BelongsTo
    {
        return $this->belongsTo(JurnalMengajar::class, 'id_jurnal_mengajar', 'id_jurnal_mengajar');
    }
}
