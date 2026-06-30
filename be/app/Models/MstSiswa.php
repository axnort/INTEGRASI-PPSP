<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

#[Table(name: 'mst_siswa', key: 'ID_SISWA_TETAP', keyType: 'int', incrementing: false, timestamps: false)]
class MstSiswa extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $table = 'mst_siswa';
    protected $primaryKey = 'ID_SISWA_TETAP';
    protected $keyType = 'int';
    public $incrementing = false;
    public $timestamps = false;

    protected $fillable = [
        'ID_SISWA_TETAP',
        'KODE_CALON_SISWA',
        'NISN_SISWA',
        'NAMA_SISWA_TETAP',
        'PASSWORD_SISWA',
        'NO_HP_SISWA',
        'IS_DELETE',
    ];

    protected $hidden = [
        'PASSWORD_SISWA',
    ];

    protected function casts(): array
    {
        return [
            'TGL_LAHIR_SISWA' => 'datetime',
            'PASSWORD_SISWA' => 'hashed',
            'IS_DELETE' => 'boolean',
        ];
    }

    public function getAuthIdentifierName()
    {
        return 'ID_SISWA_TETAP';
    }

    public function getAuthIdentifier()
    {
        return $this->ID_SISWA_TETAP;
    }

    public function getAuthPasswordName()
    {
        return 'PASSWORD_SISWA';
    }

    public function getAuthPassword()
    {
        return $this->PASSWORD_SISWA;
    }

    public function getNAMA_SISWAAttribute(): string
    {
        return (string) ($this->NAMA_SISWA_TETAP ?? '');
    }

    public function siswaKelas(): HasOne
    {
        return $this->hasOne(SiswaKelas::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP')
            ->latestOfMany('ID_SISWA_KELAS');
    }

    public function programKeahlian(): BelongsTo
    {
        return $this->belongsTo(ProgramKeahlian::class, 'ID_PROG_KEAHLIAN', 'ID_PROG_KEAHLIAN');
    }
}
