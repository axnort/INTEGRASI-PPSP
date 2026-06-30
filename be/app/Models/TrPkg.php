<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table(name: 'tr_pkg', key: 'ID_TR_PKG', keyType: 'integer', timestamps: false)]
class TrPkg extends Model
{
    use HasFactory;

    protected $fillable = [
        'NIP_KARYAWAN',
        'TGL_TR_PKG',
        'NIP_EVALUATOR_PKG',
        'CATATAN_EVALUATOR',
        'NIP_VALIDATOR_PKG',
        'NILAI_AKHIR_PKG',
        'STATUS_TR_PKG',
    ];

    protected function casts(): array
    {
        return [
            'TGL_TR_PKG'     => 'date',
            'NILAI_AKHIR_PKG'=> 'float',
        ];
    }

    /**
     * Guru yang dinilai.
     */
    public function guru(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_KARYAWAN', 'NIP_KARYAWAN');
    }

    /**
     * Evaluator / asesor yang menilai.
     */
    public function evaluator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_EVALUATOR_PKG', 'NIP_KARYAWAN');
    }

    /**
     * Validator yang mengesahkan PKG.
     */
    public function validator(): BelongsTo
    {
        return $this->belongsTo(Karyawan::class, 'NIP_VALIDATOR_PKG', 'NIP_KARYAWAN');
    }

    /**
     * Detail penilaian per kompetensi.
     */
    public function detailPkg(): HasMany
    {
        return $this->hasMany(DtTrPkg::class, 'ID_TR_PKG', 'ID_TR_PKG');
    }

    /**
     * Automatically update the status of 'Dijadwalkan' evaluations whose date has passed or is today to 'Menunggu'.
     */
    public static function updateStatusMenungguIfPassed(): void
    {
        $today = now()->toDateString();
        self::where('STATUS_TR_PKG', 'Dijadwalkan')
            ->whereDate('TGL_TR_PKG', '<=', $today)
            ->update(['STATUS_TR_PKG' => 'Menunggu']);
    }
}
