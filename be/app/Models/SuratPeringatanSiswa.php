<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

class SuratPeringatanSiswa extends Model
{
    use HasFactory;

    private const DEFAULT_NOMOR_SURAT_START_SEQUENCE = 443;
    private const DEFAULT_NOMOR_SURAT_PREFIX_SUFFIX = 'G/SMK B 2';
    private const STATUS_BERHASIL_CETAK = 'BERHASIL CETAK';
    private const NEXT_NOMOR_SURAT_ERROR_MESSAGE = 'Gagal mengambil nomor surat terbaru. Pastikan status surat BERHASIL CETAK';

    protected $table = 'tr_surat_peringatan';
    protected $primaryKey = 'ID_SURAT_PERINGATAN';
    public $timestamps = false;
    public $incrementing = true;
    protected $keyType = 'int';

    protected $fillable = [
        'KODE_TA',
        'ID_SISWA_TETAP',
        'NOMOR_SURAT',
        'TINGKAT_SURAT',
        'STATUS_SURAT',
        'TGL_SURAT_TERBIT',
    ];

    protected $casts = [
        'TGL_SURAT_TERBIT' => 'datetime',
    ];

    public function tahunAjaran()
    {
        return $this->belongsTo(TahunAjaran::class, 'KODE_TA', 'KODE_TA');
    }

    public function siswa()
    {
        return $this->belongsTo(Siswa::class, 'ID_SISWA_TETAP', 'ID_SISWA_TETAP');
    }

    public static function generateNextNomorSurat(): string
    {
        foreach (
            static::query()
                ->whereNotNull('NOMOR_SURAT')
                ->where('NOMOR_SURAT', '!=', '')
                ->orderByDesc('ID_SURAT_PERINGATAN')
                ->cursor() as $suratPeringatan
        ) {
            $components = static::parseNomorSuratComponents($suratPeringatan->NOMOR_SURAT);

            if ($components === null) {
                continue;
            }

            if (static::normalizeStatus($suratPeringatan->STATUS_SURAT) !== self::STATUS_BERHASIL_CETAK) {
                throw new \RuntimeException(self::NEXT_NOMOR_SURAT_ERROR_MESSAGE);
            }

            $nextSequence = max($components['sequence'] + 1, self::DEFAULT_NOMOR_SURAT_START_SEQUENCE);

            return $nextSequence . '/' . $components['suffix'];
        }

        $today = Carbon::today();

        return self::DEFAULT_NOMOR_SURAT_START_SEQUENCE . '/' . self::DEFAULT_NOMOR_SURAT_PREFIX_SUFFIX . '/' . $today->format('m/Y');
    }

    private static function parseNomorSuratComponents(?string $nomorSurat): ?array
    {
        if (!preg_match('/^\s*(\d+)\s*\/\s*(.+?)\s*$/u', (string) $nomorSurat, $matches)) {
            return null;
        }

        return [
            'sequence' => (int) $matches[1],
            'suffix' => trim($matches[2]),
        ];
    }

    private static function normalizeStatus(?string $status): string
    {
        return match (strtoupper(trim((string) $status))) {
            'BERHASIL CETAK', 'TERBIT' => self::STATUS_BERHASIL_CETAK,
            default => trim((string) $status),
        };
    }
}
