<?php

namespace App\Services\Impl;

use App\Models\Karyawan;
use App\Models\Kurikulum\TrJadwal;
use App\Services\JadwalGuruService;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Override;

class JadwalGuruServiceImpl implements JadwalGuruService {
    #[Override]
    public function getJadwalGuru($nip_karyawan, $tanggal)
    {
        return TrJadwal::query()
            ->where('NIP_KARYAWAN', $nip_karyawan)
            ->whereDate('TGL_JADWAL', Carbon::parse($tanggal))
            ->exists();
    }

    #[Override]
    public function getNearestTeachingSchedule($nipKaryawan, $tanggalMulai)
    {
        return TrJadwal::query()
            ->where('NIP_KARYAWAN', $nipKaryawan)
            ->whereDate('TGL_JADWAL', '>=', $tanggalMulai)
            ->orderBy('TGL_JADWAL')
            ->first();
    }

    #[Override]
    public function generateRandomSchedule($tanggal)
    {
        $karyawan = Karyawan::query()
            ->whereHas('jabatanStr.si_menu', function ($query) {
                $query->where(
                    'nama_menu',
                    \App\Menu::PKG_CREATE->value
                );
            })
            ->get();

        $jadwalPenilaian = [];

        foreach ($karyawan as $guru) {

            $jadwal = TrJadwal::query()
                ->where('NIP_KARYAWAN', $guru->NIP_KARYAWAN)
                ->whereDate('TGL_JADWAL', '>=', $tanggal)
                ->orderBy('TGL_JADWAL')
                ->first();

            if (!$jadwal) {
                continue;
            }

            $tglPenilaian = Carbon::parse(
                $jadwal->TGL_JADWAL
            )->format('Y-m-d');

            $jadwalPenilaian[$tglPenilaian][] = [
                'guru' => $guru,
                'jadwal' => $jadwal
            ];
        }

        $assignmentCount = [];

        foreach ($karyawan as $guru) {
            $assignmentCount[$guru->NIP_KARYAWAN] = 0;
        }

        $hasil = [];

        foreach ($jadwalPenilaian as $tanggalPenilaian => $guruDinilai) {

            $nipDinilai = collect($guruDinilai)
                ->pluck('guru.NIP_KARYAWAN')
                ->toArray();

            $kandidatPenilai = $karyawan
                ->filter(
                    fn($guru) =>
                        !in_array(
                            $guru->NIP_KARYAWAN,
                            $nipDinilai
                        )
                )
                ->values();

            foreach ($guruDinilai as $item) {

                $sorted = $kandidatPenilai
                    ->sortBy(
                        fn($guru) =>
                            $assignmentCount[$guru->NIP_KARYAWAN]
                    )
                    ->values();

                if ($sorted->count() < 2) {
                    continue;
                }

                $penilai1 = $sorted[0];
                $penilai2 = $sorted[1];

                $assignmentCount[$penilai1->NIP_KARYAWAN]++;
                $assignmentCount[$penilai2->NIP_KARYAWAN]++;

                $hasil[] = [
                    'tanggal_penilaian' => $tanggalPenilaian,
                    'guru_dinilai' => $item['guru'],
                    'penilai_1' => $penilai1,
                    'penilai_2' => $penilai2,
                ];
            }
        }

        return $hasil;
    }

    #[Override]
    public function getAvailableJadwal($nipKaryawan, $exceptDate = null)
    {
        return TrJadwal::query()
            ->where('NIP_KARYAWAN', $nipKaryawan)
            ->orderBy('TGL_JADWAL')
            ->get();
    }

    #[Override]
    public function getAvailableEvaluator($idTrJadwal)
    {
        $jadwal = TrJadwal::findOrFail($idTrJadwal);

        $tanggal = Carbon::parse(
            $jadwal->TGL_JADWAL
        )->toDateString();

        return Karyawan::query()
            ->whereHas('jabatanStr.si_menu', function ($query) {
                $query->where('nama_menu', 'pkg_create');
            })
            ->whereNotIn(
                'NIP_KARYAWAN',
                TrJadwal::query()
                    ->whereDate('TGL_JADWAL', $tanggal)
                    ->pluck('NIP_KARYAWAN')
            )
            ->where(
                'NIP_KARYAWAN',
                '!=',
                $jadwal->NIP_KARYAWAN
            )
            ->get([
                'NIP_KARYAWAN as nip_karyawan',
                'NAMA_KARYAWAN as nama_karyawan',
                'NAMA_LENGKAP_GELAR as nama_lengkap_gelar'
            ]);
    }

    #[Override]
    public function getJadwalById($idTrJadwal)
    {
        return TrJadwal::findOrFail($idTrJadwal);
    }
}