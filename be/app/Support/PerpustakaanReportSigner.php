<?php

namespace App\Support;

use App\Models\Karyawan;
use Carbon\Carbon;

class PerpustakaanReportSigner
{
    public static function viewData(): array
    {
        return [
            'kepalaSekolah' => self::kepalaSekolah(),
            'kepalaPerpustakaan' => self::kepalaPerpustakaan(),
        ];
    }

    public static function kepalaSekolah(): array
    {
        return self::formatPenandatangan(
            self::getKaryawanByJabatanStr('Kepala Sekolah'),
            'Kepala Sekolah'
        );
    }

    public static function kepalaPerpustakaan(): array
    {
        return self::formatPenandatangan(
            self::getKaryawanByJabatanStr('Kepala Perpustakaan'),
            'Kepala Perpustakaan'
        );
    }

    private static function getKaryawanByJabatanStr(string $jabatan): ?Karyawan
    {
        $today = Carbon::now('Asia/Jakarta')->toDateString();

        $karyawan = Karyawan::query()
            ->select('mst_karyawan.*')
            ->join('tr_jabatan', 'tr_jabatan.NIP_KARYAWAN', '=', 'mst_karyawan.NIP_KARYAWAN')
            ->join('ref_jabatan_str', 'ref_jabatan_str.ID_JABATAN', '=', 'tr_jabatan.ID_JABATAN')
            ->where(function ($query) {
                $query
                    ->where('mst_karyawan.IS_DELETE', false)
                    ->orWhereNull('mst_karyawan.IS_DELETE');
            })
            ->whereRaw('LOWER(TRIM(ref_jabatan_str.DESKRIPSI_JABATAN)) = ?', [strtolower($jabatan)])
            ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
            ->where('tr_jabatan.TGL_MULAI_JABATAN', '<=', $today)
            ->where(function ($query) use ($today) {
                $query
                    ->where('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $today)
                    ->orWhereNull('tr_jabatan.TGL_SELESAI_JABATAN');
            })
            ->orderByDesc('tr_jabatan.TGL_MULAI_JABATAN')
            ->orderBy('mst_karyawan.NIP_KARYAWAN')
            ->first();

        if ($karyawan) {
            return $karyawan;
        }

        return Karyawan::query()
            ->where(function ($query) {
                $query
                    ->where('IS_DELETE', false)
                    ->orWhereNull('IS_DELETE');
            })
            ->where(function ($query) use ($jabatan) {
                $query
                    ->whereRaw('LOWER(TRIM(JABATAN_FUNGSIONAL)) = ?', [strtolower($jabatan)])
                    ->orWhereRaw('LOWER(TRIM(NAMA_KARYAWAN)) = ?', [strtolower($jabatan)])
                    ->orWhereRaw('LOWER(TRIM(NAMA_LENGKAP_GELAR)) LIKE ?', [strtolower($jabatan).'%']);
            })
            ->orderByDesc('TANGGAL_MASUK')
            ->orderBy('NIP_KARYAWAN')
            ->first();
    }

    private static function formatPenandatangan(?Karyawan $karyawan, string $fallbackNama): array
    {
        $nama = trim((string) (
            $karyawan?->NAMA_LENGKAP_GELAR
            ?: $karyawan?->NAMA_KARYAWAN
            ?: $fallbackNama
        ));
        $nip = trim((string) ($karyawan?->NIP_KARYAWAN ?? '-'));

        return [
            'nama' => $nama !== '' ? $nama : $fallbackNama,
            'nip' => $nip !== '' ? $nip : '-',
            'niy' => $nip !== '' ? $nip : '-',
        ];
    }
}
