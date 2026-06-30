<?php

namespace App\Services\Coffeeshop;

use App\Models\JadwalCoffeeshop;
use App\Models\NilaiKinerjaCoffeeshop;
use Carbon\CarbonImmutable;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class JadwalCoffeeshopService
{
    private const SISWA_ROLE_QUOTAS = [
        1 => ['key' => 'kitchen', 'max' => 3],
        2 => ['key' => 'kasir', 'max' => 1],
        3 => ['key' => 'barista', 'max' => 2],
        4 => ['key' => 'waiter', 'max' => 1],
    ];

    private const WEEKLY_STUDENT_ROLE_IDS = [1, 2, 4];

    private const GURU_PENDAMPING_ROLE_LABELS = [
        5 => 'dapur',
        6 => 'front',
        7 => 'koordinator',
    ];

    public function storeSiswa(array $payload): JadwalCoffeeshop
    {
        $tanggalDipilih = CarbonImmutable::parse($payload['tanggal_jadwal_coffeeshop'])->toDateString();
        $tanggalJadwal = $this->resolveStudentScheduleDates(
            $payload['id_role_coffeeshop'],
            $tanggalDipilih,
        );

        foreach ($tanggalJadwal as $tanggal) {
            $this->validateJadwalSiswa(
                $payload['id_role_coffeeshop'],
                $payload['id_siswa_tetap'],
                $tanggal,
            );
        }

        return DB::transaction(function () use ($payload, $tanggalDipilih, $tanggalJadwal): JadwalCoffeeshop {
            $jadwalTerpilih = null;
            $jadwalTerakhir = null;

            foreach ($tanggalJadwal as $tanggal) {
                $nilaiKinerja = $this->resolveNilaiKinerja(
                    $tanggal === $tanggalDipilih ? ($payload['id_nilai_kinerja'] ?? null) : null,
                    $payload['id_siswa_tetap'],
                );

                $jadwal = JadwalCoffeeshop::query()->create([
                    'ID_JADWAL_COFFEESHOP' => $this->resolveNextJadwalCoffeeshopId(),
                    'ID_ROLE_COFFEESHOP' => $payload['id_role_coffeeshop'],
                    'ID_SISWA_TETAP' => $payload['id_siswa_tetap'],
                    'NIP_KARYAWAN' => null,
                    'ID_NILAI_KINERJA' => $nilaiKinerja['id'],
                    'TANGGAL_JADWAL_COFFEESHOP' => $tanggal,
                    'STATUS_PRESENSI' => $payload['status_presensi'] ?? 'belum hadir',
                    'NIP_VALIDATOR_PRESENSI' => $payload['nip_validator_presensi'] ?? null,
                ]);

                $this->syncNilaiKinerjaToJadwal(
                    $nilaiKinerja['id'],
                    $jadwal->ID_JADWAL_COFFEESHOP,
                    $payload['id_siswa_tetap'],
                );
                $this->refreshPlaceholderNilaiKinerjaNote($nilaiKinerja, $jadwal->ID_JADWAL_COFFEESHOP);
                $jadwalTerakhir = $jadwal;

                if ($tanggal === $tanggalDipilih) {
                    $jadwalTerpilih = $jadwal;
                }
            }

            return $jadwalTerpilih ?? $jadwalTerakhir;
        })->load($this->relations());
    }

    public function updateSiswa(JadwalCoffeeshop $jadwal, array $payload): JadwalCoffeeshop
    {
        $roleId = $payload['id_role_coffeeshop'] ?? $jadwal->ID_ROLE_COFFEESHOP;
        $siswaId = $payload['id_siswa_tetap'] ?? $jadwal->ID_SISWA_TETAP;
        $tanggal = $payload['tanggal_jadwal_coffeeshop']
            ?? optional($jadwal->TANGGAL_JADWAL_COFFEESHOP)->format('Y-m-d');

        $this->validateJadwalSiswa(
            $roleId,
            $siswaId,
            $tanggal,
            $jadwal->ID_JADWAL_COFFEESHOP,
        );

        DB::transaction(function () use ($jadwal, $payload): void {
            $oldNilaiId = $jadwal->ID_NILAI_KINERJA;
            $nilaiKinerja = array_key_exists('id_nilai_kinerja', $payload)
                ? $this->resolveNilaiKinerja(
                    $payload['id_nilai_kinerja'],
                    $payload['id_siswa_tetap'] ?? $jadwal->ID_SISWA_TETAP,
                )
                : [
                    'id' => $oldNilaiId,
                    'auto_created' => false,
                ];
            $newNilaiId = $nilaiKinerja['id'];

            $jadwal->fill([
                'ID_ROLE_COFFEESHOP' => $payload['id_role_coffeeshop'] ?? $jadwal->ID_ROLE_COFFEESHOP,
                'ID_SISWA_TETAP' => $payload['id_siswa_tetap'] ?? $jadwal->ID_SISWA_TETAP,
                'NIP_KARYAWAN' => null,
                'ID_NILAI_KINERJA' => $newNilaiId,
                'TANGGAL_JADWAL_COFFEESHOP' => $payload['tanggal_jadwal_coffeeshop'] ?? $jadwal->TANGGAL_JADWAL_COFFEESHOP,
                'STATUS_PRESENSI' => array_key_exists('status_presensi', $payload) ? $payload['status_presensi'] : $jadwal->STATUS_PRESENSI,
                'NIP_VALIDATOR_PRESENSI' => array_key_exists('nip_validator_presensi', $payload) ? $payload['nip_validator_presensi'] : $jadwal->NIP_VALIDATOR_PRESENSI,
            ]);
            $jadwal->save();

            if ($newNilaiId !== $oldNilaiId) {
                $this->detachNilaiKinerjaFromJadwal($oldNilaiId, $jadwal->ID_JADWAL_COFFEESHOP);
            }

            $this->syncNilaiKinerjaToJadwal(
                $newNilaiId,
                $jadwal->ID_JADWAL_COFFEESHOP,
                $jadwal->ID_SISWA_TETAP,
            );
            $this->refreshPlaceholderNilaiKinerjaNote($nilaiKinerja, $jadwal->ID_JADWAL_COFFEESHOP);
        });

        return $jadwal->load($this->relations());
    }

    public function deleteSiswa(JadwalCoffeeshop $jadwal): void
    {
        $jadwalTargets = $this->resolveStudentDeleteTargets($jadwal);

        DB::transaction(function () use ($jadwalTargets): void {
            foreach ($jadwalTargets as $jadwalTarget) {
                $this->detachNilaiKinerjaFromJadwal(
                    $jadwalTarget->ID_NILAI_KINERJA,
                    $jadwalTarget->ID_JADWAL_COFFEESHOP,
                );

                $jadwalTarget->delete();
            }
        });
    }

    public function storeGuruPendamping(array $payload): JadwalCoffeeshop
    {
        $this->validateJadwalGuruPendamping(
            $payload['id_role_coffeeshop'],
            $payload['nip_karyawan'],
            $payload['tanggal_jadwal_coffeeshop'],
        );

        return DB::transaction(function () use ($payload): JadwalCoffeeshop {
            $nilaiKinerja = $this->resolveNilaiKinerja(
                $payload['id_nilai_kinerja'] ?? null,
                null,
            );

            $jadwal = JadwalCoffeeshop::query()->create([
                'ID_JADWAL_COFFEESHOP' => $this->resolveNextJadwalCoffeeshopId(),
                'ID_ROLE_COFFEESHOP' => $payload['id_role_coffeeshop'],
                'ID_SISWA_TETAP' => null,
                'NIP_KARYAWAN' => $payload['nip_karyawan'],
                'ID_NILAI_KINERJA' => $nilaiKinerja['id'],
                'TANGGAL_JADWAL_COFFEESHOP' => $payload['tanggal_jadwal_coffeeshop'],
                'STATUS_PRESENSI' => $payload['status_presensi'] ?? 'belum hadir',
                'NIP_VALIDATOR_PRESENSI' => $payload['nip_validator_presensi'] ?? null,
            ]);

            $this->syncNilaiKinerjaToJadwal(
                $nilaiKinerja['id'],
                $jadwal->ID_JADWAL_COFFEESHOP,
                null,
            );
            $this->refreshPlaceholderNilaiKinerjaNote($nilaiKinerja, $jadwal->ID_JADWAL_COFFEESHOP);

            return $jadwal;
        })->load($this->relations());
    }

    public function updateGuruPendamping(JadwalCoffeeshop $jadwal, array $payload): JadwalCoffeeshop
    {
        $roleId = $payload['id_role_coffeeshop'] ?? $jadwal->ID_ROLE_COFFEESHOP;
        $nipKaryawan = $payload['nip_karyawan'] ?? $jadwal->NIP_KARYAWAN;
        $tanggal = $payload['tanggal_jadwal_coffeeshop']
            ?? optional($jadwal->TANGGAL_JADWAL_COFFEESHOP)->format('Y-m-d');

        $this->validateJadwalGuruPendamping(
            $roleId,
            $nipKaryawan,
            $tanggal,
            $jadwal->ID_JADWAL_COFFEESHOP,
        );

        DB::transaction(function () use ($jadwal, $payload): void {
            $oldNilaiId = $jadwal->ID_NILAI_KINERJA;
            $nilaiKinerja = array_key_exists('id_nilai_kinerja', $payload)
                ? $this->resolveNilaiKinerja(
                    $payload['id_nilai_kinerja'],
                    null,
                )
                : [
                    'id' => $oldNilaiId,
                    'auto_created' => false,
                ];
            $newNilaiId = $nilaiKinerja['id'];

            $jadwal->fill([
                'ID_ROLE_COFFEESHOP' => array_key_exists('id_role_coffeeshop', $payload) ? $payload['id_role_coffeeshop'] : $jadwal->ID_ROLE_COFFEESHOP,
                'ID_SISWA_TETAP' => null,
                'NIP_KARYAWAN' => $payload['nip_karyawan'] ?? $jadwal->NIP_KARYAWAN,
                'ID_NILAI_KINERJA' => $newNilaiId,
                'TANGGAL_JADWAL_COFFEESHOP' => $payload['tanggal_jadwal_coffeeshop'] ?? $jadwal->TANGGAL_JADWAL_COFFEESHOP,
                'STATUS_PRESENSI' => array_key_exists('status_presensi', $payload) ? $payload['status_presensi'] : $jadwal->STATUS_PRESENSI,
                'NIP_VALIDATOR_PRESENSI' => array_key_exists('nip_validator_presensi', $payload) ? $payload['nip_validator_presensi'] : $jadwal->NIP_VALIDATOR_PRESENSI,
            ]);
            $jadwal->save();

            if ($newNilaiId !== $oldNilaiId) {
                $this->detachNilaiKinerjaFromJadwal($oldNilaiId, $jadwal->ID_JADWAL_COFFEESHOP);
            }

            $this->syncNilaiKinerjaToJadwal(
                $newNilaiId,
                $jadwal->ID_JADWAL_COFFEESHOP,
                null,
            );
            $this->refreshPlaceholderNilaiKinerjaNote($nilaiKinerja, $jadwal->ID_JADWAL_COFFEESHOP);
        });

        return $jadwal->load($this->relations());
    }

    public function deleteGuruPendamping(JadwalCoffeeshop $jadwal): void
    {
        DB::transaction(function () use ($jadwal): void {
            $this->detachNilaiKinerjaFromJadwal(
                $jadwal->ID_NILAI_KINERJA,
                $jadwal->ID_JADWAL_COFFEESHOP,
            );

            $jadwal->delete();
        });
    }

    public function countDeleteRelations(JadwalCoffeeshop $jadwal): array
    {
        $jadwalTargets = $this->resolveDeleteTargets($jadwal);

        return [
            'transaksi_penjualan' => $jadwalTargets->sum(
                fn (JadwalCoffeeshop $jadwalTarget): int => $jadwalTarget->penjualan()->count()
            ),
            'transaksi_pembelian_bahan_baku' => $jadwalTargets->sum(
                fn (JadwalCoffeeshop $jadwalTarget): int => $jadwalTarget->pembelianBahanBaku()->count()
            ),
        ];
    }

    protected function relations(): array
    {
        return ['roleCoffeeshop', 'siswaTetap.siswaKelas.kelas.tingkat', 'karyawan'];
    }

    protected function resolveNilaiKinerja(?int $requestedId, ?int $siswaId): array
    {
        if ($requestedId !== null) {
            return [
                'id' => $requestedId,
                'auto_created' => false,
            ];
        }

        $nilaiKinerja = NilaiKinerjaCoffeeshop::query()->create([
            'ID_NILAI_KINERJA' => $this->resolveNextNilaiKinerjaId(),
            'ID_SISWA_TETAP' => $siswaId,
            'ID_JADWAL_COFFEESHOP' => null,
            'KET_KINERJA' => 'Placeholder otomatis untuk jadwal baru',
            'NILAI_KINERJA' => null,
            'NIP_VALIDATOR_KOORDINATOR' => null,
        ]);

        return [
            'id' => $nilaiKinerja->ID_NILAI_KINERJA,
            'auto_created' => true,
        ];
    }

    protected function resolveNextNilaiKinerjaId(): int
    {
        return ((int) NilaiKinerjaCoffeeshop::query()->max('ID_NILAI_KINERJA')) + 1;
    }

    protected function resolveNextJadwalCoffeeshopId(): int
    {
        return ((int) JadwalCoffeeshop::query()->max('ID_JADWAL_COFFEESHOP')) + 1;
    }

    protected function refreshPlaceholderNilaiKinerjaNote(array $nilaiKinerja, int $jadwalId): void
    {
        if (! ($nilaiKinerja['auto_created'] ?? false)) {
            return;
        }

        NilaiKinerjaCoffeeshop::query()
            ->where('ID_NILAI_KINERJA', $nilaiKinerja['id'])
            ->update([
                'KET_KINERJA' => 'Placeholder otomatis untuk jadwal '.$jadwalId,
            ]);
    }

    protected function syncNilaiKinerjaToJadwal(int $nilaiId, int $jadwalId, ?int $siswaId): void
    {
        NilaiKinerjaCoffeeshop::query()
            ->where('ID_NILAI_KINERJA', $nilaiId)
            ->update([
                'ID_JADWAL_COFFEESHOP' => $jadwalId,
                'ID_SISWA_TETAP' => $siswaId,
            ]);
    }

    protected function detachNilaiKinerjaFromJadwal(?int $nilaiId, int $jadwalId): void
    {
        if ($nilaiId === null) {
            return;
        }

        NilaiKinerjaCoffeeshop::query()
            ->where('ID_NILAI_KINERJA', $nilaiId)
            ->where('ID_JADWAL_COFFEESHOP', $jadwalId)
            ->update(['ID_JADWAL_COFFEESHOP' => null]);
    }

    protected function validateJadwalSiswa(int $roleId, int $siswaId, string $tanggal, ?int $ignoreJadwalId = null): void
    {
        $quota = self::SISWA_ROLE_QUOTAS[$roleId] ?? null;

        if ($quota === null) {
            throw ValidationException::withMessages([
                'id_role_coffeeshop' => ['Role siswa tidak valid untuk penjadwalan harian.'],
            ]);
        }

        $siswa = \App\Models\MstSiswa::query()->with('programKeahlian')->find($siswaId);
        if ($siswa !== null) {
            $namaProgKeahlian = strtolower(trim((string) ($siswa->programKeahlian?->NAMA_PROG_KEAHLIAN ?? '')));
            if ($roleId === 3) {
                if ($namaProgKeahlian !== 'perhotelan' ) {
                    throw ValidationException::withMessages([
                        'id_siswa_tetap' => ['Siswa barista harus berasal dari program keahlian Perhotelan.'],
                    ]);
                }
            } elseif (in_array($roleId, [1, 2, 4], true)) {
                if ($namaProgKeahlian !== 'kuliner') {
                    throw ValidationException::withMessages([
                        'id_siswa_tetap' => ['Siswa kitchen, waiter, dan kasir harus berasal dari program keahlian Kuliner.'],
                    ]);
                }
            }
        }

        $siswaSudahTerjadwal = JadwalCoffeeshop::query()
            ->whereDate('TANGGAL_JADWAL_COFFEESHOP', $tanggal)
            ->where('ID_SISWA_TETAP', $siswaId)
            ->when($ignoreJadwalId !== null, fn ($query) => $query->where('ID_JADWAL_COFFEESHOP', '!=', $ignoreJadwalId))
            ->exists();

        if ($siswaSudahTerjadwal) {
            throw ValidationException::withMessages([
                'id_siswa_tetap' => ['Siswa ini sudah memiliki jadwal pada tanggal '.$tanggal.'.'],
            ]);
        }

        $jumlahRoleHariIni = JadwalCoffeeshop::query()
            ->whereDate('TANGGAL_JADWAL_COFFEESHOP', $tanggal)
            ->where('ID_ROLE_COFFEESHOP', $roleId)
            ->whereNotNull('ID_SISWA_TETAP')
            ->when($ignoreJadwalId !== null, fn ($query) => $query->where('ID_JADWAL_COFFEESHOP', '!=', $ignoreJadwalId))
            ->count();

        if ($jumlahRoleHariIni >= $quota['max']) {
            throw ValidationException::withMessages([
                'id_role_coffeeshop' => ['Kuota role '.$quota['key'].' untuk tanggal '.$tanggal.' sudah penuh.'],
            ]);
        }
    }

    protected function resolveStudentScheduleDates(int $roleId, string $tanggal): array
    {
        if (! $this->isWeeklyStudentRole($roleId)) {
            return [$tanggal];
        }

        $date = CarbonImmutable::parse($tanggal);
        $dayOfWeek = $date->dayOfWeek;

        // Jika input di hari Sabtu atau Minggu, buat jadwal untuk hari itu saja (satu per satu)
        if (in_array($dayOfWeek, [CarbonInterface::SATURDAY, CarbonInterface::SUNDAY], true)) {
            return [$tanggal];
        }

        $awalMinggu = $this->resolveWeekStart($tanggal);
        $tanggalJadwal = [];

        // Jika hari kerja (Senin-Jumat), otomatis jadwalkan dari Senin sampai Jumat (5 hari)
        for ($offset = 0; $offset < 5; $offset++) {
            $tanggalJadwal[] = $awalMinggu->addDays($offset)->toDateString();
        }

        return $tanggalJadwal;
    }

    protected function resolveDeleteTargets(JadwalCoffeeshop $jadwal)
    {
        if ($jadwal->ID_SISWA_TETAP !== null) {
            return $this->resolveStudentDeleteTargets($jadwal);
        }

        return collect([$jadwal]);
    }

    protected function resolveStudentDeleteTargets(JadwalCoffeeshop $jadwal)
    {
        if (! $this->isWeeklyStudentRole($jadwal->ID_ROLE_COFFEESHOP)) {
            return collect([$jadwal]);
        }

        $tanggal = optional($jadwal->TANGGAL_JADWAL_COFFEESHOP)->format('Y-m-d')
            ?? CarbonImmutable::today()->toDateString();

        $date = CarbonImmutable::parse($tanggal);
        $dayOfWeek = $date->dayOfWeek;

        // Jika menghapus jadwal hari Sabtu atau Minggu, hanya hapus hari tersebut saja
        if (in_array($dayOfWeek, [CarbonInterface::SATURDAY, CarbonInterface::SUNDAY], true)) {
            return collect([$jadwal]);
        }

        $awalMinggu = $this->resolveWeekStart($tanggal)->toDateString();
        $akhirMinggu = $this->resolveWeekStart($tanggal)->addDays(4)->toDateString();

        return JadwalCoffeeshop::query()
            ->where('ID_ROLE_COFFEESHOP', $jadwal->ID_ROLE_COFFEESHOP)
            ->where('ID_SISWA_TETAP', $jadwal->ID_SISWA_TETAP)
            ->whereBetween('TANGGAL_JADWAL_COFFEESHOP', [$awalMinggu, $akhirMinggu])
            ->orderBy('TANGGAL_JADWAL_COFFEESHOP')
            ->get();
    }

    protected function isWeeklyStudentRole(?int $roleId): bool
    {
        return $roleId !== null && in_array($roleId, self::WEEKLY_STUDENT_ROLE_IDS, true);
    }

    protected function resolveWeekStart(string $tanggal): CarbonImmutable
    {
        return CarbonImmutable::parse($tanggal)->startOfWeek(CarbonInterface::MONDAY);
    }

    protected function validateJadwalGuruPendamping(int $roleId, string $nipKaryawan, string $tanggal, ?int $ignoreJadwalId = null): void
    {
        $bagian = self::GURU_PENDAMPING_ROLE_LABELS[$roleId] ?? null;

        if ($bagian === null) {
            throw ValidationException::withMessages([
                'id_role_coffeeshop' => ['Role guru hanya boleh koordinator, pendamping dapur, atau pendamping front.'],
            ]);
        }

        $guruSudahTerjadwal = JadwalCoffeeshop::query()
            ->whereDate('TANGGAL_JADWAL_COFFEESHOP', $tanggal)
            ->where('NIP_KARYAWAN', $nipKaryawan)
            ->when($ignoreJadwalId !== null, fn ($query) => $query->where('ID_JADWAL_COFFEESHOP', '!=', $ignoreJadwalId))
            ->exists();

        if ($guruSudahTerjadwal) {
            throw ValidationException::withMessages([
                'nip_karyawan' => ['Guru pendamping ini sudah memiliki jadwal pada tanggal tersebut.'],
            ]);
        }

        $bagianSudahTerisi = JadwalCoffeeshop::query()
            ->whereDate('TANGGAL_JADWAL_COFFEESHOP', $tanggal)
            ->where('ID_ROLE_COFFEESHOP', $roleId)
            ->whereNotNull('NIP_KARYAWAN')
            ->when($ignoreJadwalId !== null, fn ($query) => $query->where('ID_JADWAL_COFFEESHOP', '!=', $ignoreJadwalId))
            ->exists();

        if ($bagianSudahTerisi) {
            throw ValidationException::withMessages([
                'id_role_coffeeshop' => ['Guru untuk bagian '.$bagian.' pada tanggal tersebut sudah terisi.'],
            ]);
        }
    }
}
