<?php

namespace App\Services\Coffeeshop;

use App\Models\JadwalCoffeeshop;
use App\Models\MstKaryawan;
use App\Models\Siswa;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;

class CoffeeshopAccessService
{
    // Mapping ID role pada database ke role key yang dipakai untuk akses
    private const ROLE_BY_ID = [
        1 => 'kitchen',
        2 => 'kasir',
        3 => 'barista',
        4 => 'waiter',
        5 => 'guru_pendamping',
        6 => 'guru_pendamping',
        7 => 'guru_koordinator',
    ];

    // Fungsi utama untuk menentukan akses user berdasarkan tipe actor dan jadwalnya
    public function determineAccess(string $actorType, Siswa|MstKaryawan $actor, ?string $date = null): array
    {
        $role = null;

        // Tanggal akses dihitung dari tanggal yang dikirim, atau hari ini kalau kosong
        $today = $this->resolveDate($date)->toDateString();

        // 1. Cari dari jadwal harian terlebih dahulu
        // Ambil seluruh jadwal coffeeshop milik actor pada tanggal tersebut
        $jadwalQuery = JadwalCoffeeshop::query()
            ->with('roleCoffeeshop')
            ->whereDate('TANGGAL_JADWAL_COFFEESHOP', $today);

        if ($actorType === 'siswa') {
            $jadwalQuery->where('ID_SISWA_TETAP', $actor->getKey());
        } else {
            $jadwalQuery->where('NIP_KARYAWAN', $actor->getKey());
        }

        $jadwalHariIni = $jadwalQuery->get();

        // Ambil role dari jadwal pertama hari ini jika ada
        if ($jadwalHariIni->isNotEmpty()) {
            $role = $this->roleFromId($jadwalHariIni->first()?->ID_ROLE_COFFEESHOP);
        }

        // 2. Jika tidak ada jadwal harian, cek apakah karyawan adalah Guru Koordinator atau memiliki jabatan/role yang di-assign menu coffeeshop
        if ($role === null && $actorType === 'karyawan') {
            $isManagement = strcasecmp(trim($actor->JABATAN_FUNGSIONAL ?? ''), 'Guru Koordinator') === 0 || 
                $actor->jabatanStr()
                    ->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'Guru Koordinator')
                    ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
                    ->wherePivot('TGL_MULAI_JABATAN', '<=', $today)
                    ->wherePivot('TGL_SELESAI_JABATAN', '>=', $today)
                    ->exists();

            if (!$isManagement) {
                // Jika jabatan mereka memiliki minimal salah satu menu coffeeshop, beri role guru_koordinator
                $isManagement = $actor->getAccessibleMenus()
                    ->pluck('NAMA_MENU')
                    ->intersect([
                        'dashboard_coffeeshop_read',
                        'role_coffeeshop_manage',
                        'jadwal_coffeeshop_manage',
                        'jadwal_coffeeshop_read',
                        'presensi_coffeeshop_manage',
                        'presensi_coffeeshop_list',
                        'inventaris_coffeeshop_manage',
                        'bahan_baku_coffeeshop_manage',
                        'menu_coffeeshop_manage',
                        'resep_coffeeshop_manage',
                        'stok_menu_coffeeshop_manage',
                        'promo_coffeeshop_manage',
                        'pembelian_bahan_baku_read',
                        'pengeluaran_coffeeshop_read',
                        'nilai_kinerja_coffeeshop_manage',
                        'laporan_coffeeshop_read',
                    ])
                    ->isNotEmpty();
            }

            if ($isManagement) {
                $role = 'guru_koordinator';
            }
        }

        // Return semua data akses yang dibutuhkan frontend dan middleware
        return [
            'login_date' => $today,
            'role' => $role,
            'jadwal_hari_ini' => $this->transformSchedules($jadwalHariIni),
        ];
    }

    // Cari actor berdasarkan tipe actor dan primary key-nya
    public function findActor(string $actorType, string|int $actorId): Siswa|MstKaryawan|null
    {
        return match ($actorType) {
            'siswa' => Siswa::query()->find($actorId),
            'karyawan' => MstKaryawan::query()->find($actorId),
            default => null,
        };
    }

    // Rapikan format role dari route atau input lain agar konsisten
    public function normalizeRoleKey(?string $role): ?string
    {
        // Kalau nilainya kosong, anggap role tidak valid
        if (! is_string($role) || $role === '') {
            return null;
        }

        // Samakan format "Guru Pendamping" menjadi "guru_pendamping"
        return str_replace(' ', '_', strtolower(trim($role)));
    }

    // Ambil nama actor untuk dikirim ke response API
    public function resolveActorName(string $actorType, Siswa|MstKaryawan $actor): ?string
    {
        return $actorType === 'siswa' ? $actor->NAMA_SISWA_TETAP : $actor->NAMA_KARYAWAN;
    }

    // Ubah ID role pada tabel jadwal menjadi role key backend
    public function roleFromId(int|string|null $roleId): ?string
    {
        // Kalau tidak ada ID role, berarti tidak ada role operasional
        if ($roleId === null || $roleId === '') {
            return null;
        }

        // Semua mapping ID role dipusatkan di sini agar mudah diubah
        return self::ROLE_BY_ID[(int) $roleId] ?? null;
    }

    protected function resolveDate(?string $date): CarbonImmutable
    {
        // Kalau string tanggal dikirim, parse ke Carbon
        if (is_string($date) && $date !== '') {
            return CarbonImmutable::parse($date);
        }

        // Kalau kosong, pakai hari ini
        return CarbonImmutable::today();
    }

    protected function transformSchedules(Collection $schedules): array
    {
        return $schedules
            ->map(function (JadwalCoffeeshop $jadwal): array {
                return [
                    'id_jadwal' => $jadwal->ID_JADWAL_COFFEESHOP,
                    'tanggal' => optional($jadwal->TANGGAL_JADWAL_COFFEESHOP)->format('Y-m-d'),
                    'status_presensi' => $jadwal->STATUS_PRESENSI,
                    'role_label' => $jadwal->roleCoffeeshop?->NAMA_ROLE_COFFEESHOP,
                    'role_key' => $this->roleFromId($jadwal->ID_ROLE_COFFEESHOP),
                ];
            })
            ->values()
            ->all();
    }
}
