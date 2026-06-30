<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Models\Siswa;
use App\Models\TrJadwal;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiswaJadwalController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $siswa = $request->user();

        if (!$siswa instanceof Siswa || $siswa->TAHUN_LULUS !== null) {
            return ApiResponse::forbidden('Akses siswa tidak valid');
        }

        $siswaKelas = $siswa->siswaKelas()
            ->with(['kelas', 'tahunAjaran'])
            ->orderByDesc('KODE_TA')
            ->orderByDesc('ID_SISWA_KELAS')
            ->first();

        if (!$siswaKelas) {
            return ApiResponse::success([
                'kelas' => null,
                'tahun_ajaran' => null,
                'items' => [],
            ], 'Data kelas siswa belum tersedia');
        }

        $jadwals = TrJadwal::query()
            ->with(['mapel', 'karyawan', 'kelas'])
            ->where('ID_KELAS', $siswaKelas->ID_KELAS)
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')
                    ->orWhere('IS_DELETE', 0);
            })
            ->get()
            ->sortBy(fn (TrJadwal $jadwal) => $this->sortKey($jadwal))
            ->values();

        return ApiResponse::success([
            'kelas' => $this->formatKelas($siswaKelas->kelas),
            'tahun_ajaran' => $this->formatTahunAjaran($siswaKelas->tahunAjaran),
            'items' => $jadwals->map(fn (TrJadwal $jadwal) => $this->formatJadwal($jadwal)),
        ], 'Data jadwal pelajaran berhasil diambil');
    }

    private function formatJadwal(TrJadwal $jadwal): array
    {
        return [
            'id' => $jadwal->ID_TR_JADWAL,
            'hari' => $jadwal->HARI_JADWAL,
            'tanggal' => $this->formatDate($jadwal->TGL_JADWAL),
            'jam_mulai' => $this->formatTime($jadwal->JAM_MULAI_MAPEL),
            'jam_selesai' => $this->formatTime($jadwal->JAM_SELESAI_MAPEL),
            'kode_mapel' => $jadwal->KODE_MAPEL,
            'mata_pelajaran' => $jadwal->mapel?->NAMA_MAPEL,
            'guru' => $jadwal->karyawan?->NAMA_KARYAWAN,
            'kelas' => $jadwal->kelas?->KODE_KELAS,
            'ruangan' => $jadwal->RUANGAN_MAPEL,
        ];
    }

    private function formatKelas($kelas): ?array
    {
        if (!$kelas) {
            return null;
        }

        return [
            'id_kelas' => $kelas->ID_KELAS,
            'kode_kelas' => $kelas->KODE_KELAS,
        ];
    }

    private function formatTahunAjaran($tahunAjaran): ?array
    {
        if (!$tahunAjaran) {
            return null;
        }

        return [
            'kode_ta' => $tahunAjaran->KODE_TA,
            'tahun_ajaran' => $tahunAjaran->TA,
            'semester' => $tahunAjaran->SEMESTER,
        ];
    }

    private function sortKey(TrJadwal $jadwal): string
    {
        $hariOrder = [
            'Senin' => 1,
            'Selasa' => 2,
            'Rabu' => 3,
            'Kamis' => 4,
            'Jumat' => 5,
            'Sabtu' => 6,
            'Minggu' => 7,
        ];

        return sprintf(
            '%02d-%s-%010d',
            $hariOrder[$jadwal->HARI_JADWAL] ?? 99,
            $jadwal->JAM_MULAI_MAPEL ?? '99:99:99',
            $jadwal->ID_TR_JADWAL
        );
    }

    private function formatTime($time): ?string
    {
        return $time ? substr((string) $time, 0, 5) : null;
    }

    private function formatDate($date): ?string
    {
        return $date ? substr((string) $date, 0, 10) : null;
    }
}
