<?php

namespace Database\Seeders\kesiswaan;

use App\MenuKesiswaan;
use App\Models\JabatanMenu;
use App\Models\JabatanStr;
use App\Models\SI;
use App\Models\SiMenu;
use Illuminate\Database\Seeder;

class KesiswaanRoleMenuSeeder extends Seeder
{
    public function run(): void
    {
        $si = SI::firstOrCreate(
            ['NAMA_SI' => 'KSW'],
            [
                'DESKRIPSI_SI' => 'Kesiswaan',
                'IS_DELETE' => 0,
            ]
        );

        $menuNames = [];

        foreach (MenuKesiswaan::cases() as $menu) {
            $menuNames[] = $menu->value;

            $siMenu = SiMenu::firstOrCreate([
                'ID_SI' => $si->ID_SI,
                'NAMA_MENU' => $menu->value,
            ], [
                'DESKRIPSI_MENU' => $menu->description(),
                'IS_DELETE' => 0,
            ]);

            $siMenu->update([
                'DESKRIPSI_MENU' => $menu->description(),
                'IS_DELETE' => 0,
            ]);
        }

        SiMenu::where('ID_SI', $si->ID_SI)
            ->whereNotIn('NAMA_MENU', $menuNames)
            ->update(['IS_DELETE' => 1]);

        $menus = SiMenu::where('ID_SI', $si->ID_SI)
            ->whereIn('NAMA_MENU', $menuNames)
            ->get();
        $allKesiswaanMenuIds = $menus->pluck('ID_SI_ROLE_MENU');

        $map = [
            'Guru BK' => [
                MenuKesiswaan::KATEGORI_PRESTASI_READ->value,
                MenuKesiswaan::KATEGORI_PRESTASI_CREATE->value,
                MenuKesiswaan::KATEGORI_PRESTASI_UPDATE->value,
                MenuKesiswaan::KATEGORI_PRESTASI_DELETE->value,
                MenuKesiswaan::REFERENSI_PRESTASI_READ->value,
                MenuKesiswaan::REFERENSI_PRESTASI_CREATE->value,
                MenuKesiswaan::REFERENSI_PRESTASI_UPDATE->value,
                MenuKesiswaan::REFERENSI_PRESTASI_DELETE->value,
                MenuKesiswaan::KATEGORI_PELANGGARAN_READ->value,
                MenuKesiswaan::KATEGORI_PELANGGARAN_CREATE->value,
                MenuKesiswaan::KATEGORI_PELANGGARAN_UPDATE->value,
                MenuKesiswaan::KATEGORI_PELANGGARAN_DELETE->value,
                MenuKesiswaan::REFERENSI_PELANGGARAN_READ->value,
                MenuKesiswaan::REFERENSI_PELANGGARAN_CREATE->value,
                MenuKesiswaan::REFERENSI_PELANGGARAN_UPDATE->value,
                MenuKesiswaan::REFERENSI_PELANGGARAN_DELETE->value,
                MenuKesiswaan::PRESTASI_SISWA_READ->value,
                MenuKesiswaan::PRESTASI_SISWA_CREATE->value,
                MenuKesiswaan::PRESTASI_SISWA_DELETE->value,
                MenuKesiswaan::PELANGGARAN_SISWA_READ->value,
                MenuKesiswaan::PELANGGARAN_SISWA_CREATE->value,
                MenuKesiswaan::PELANGGARAN_SISWA_DELETE->value,
                MenuKesiswaan::REKOMENDASI_PULANG_READ->value,
                MenuKesiswaan::NOTIFIKASI_REKOMENDASI_PULANG_READ->value,
                MenuKesiswaan::REKAP_POIN_SISWA_READ->value,
                MenuKesiswaan::REKAP_POIN_SISWA_EXPORT->value,
                MenuKesiswaan::SURAT_PERINGATAN_SISWA_READ->value,
                MenuKesiswaan::SURAT_PERINGATAN_SISWA_CREATE->value,
                MenuKesiswaan::SURAT_PERINGATAN_SISWA_UPDATE->value,
                MenuKesiswaan::SURAT_PERINGATAN_SISWA_DELETE->value,
                MenuKesiswaan::SURAT_PERINGATAN_SISWA_EXPORT->value,
            ],
            'Tim PPDB' => [
                MenuKesiswaan::DASHBOARD_PPDB_READ->value,
                MenuKesiswaan::NOTIFIKASI_PEMBAYARAN_READ->value,
                MenuKesiswaan::PENERIMAAN_CALON_SISWA_READ->value,
                MenuKesiswaan::PENERIMAAN_CALON_SISWA_CREATE->value,
                MenuKesiswaan::PENERIMAAN_CALON_SISWA_UPDATE->value,
                MenuKesiswaan::PENERIMAAN_CALON_SISWA_EXPORT->value,
                MenuKesiswaan::VERIFIKASI_PEMBAYARAN_READ->value,
                MenuKesiswaan::VERIFIKASI_PEMBAYARAN_UPDATE->value,
                MenuKesiswaan::VERIFIKASI_DOKUMEN_READ->value,
                MenuKesiswaan::VERIFIKASI_DOKUMEN_UPDATE->value,
                MenuKesiswaan::DATA_CALON_SISWA_READ->value,
                MenuKesiswaan::DATA_CALON_SISWA_CREATE->value,
                MenuKesiswaan::DATA_CALON_SISWA_UPDATE->value,
                MenuKesiswaan::DATA_CALON_SISWA_DELETE->value,
                MenuKesiswaan::JALUR_PENDAFTARAN_READ->value,
                MenuKesiswaan::JALUR_PENDAFTARAN_CREATE->value,
                MenuKesiswaan::JALUR_PENDAFTARAN_UPDATE->value,
                MenuKesiswaan::JALUR_PENDAFTARAN_DELETE->value,
                MenuKesiswaan::JADWAL_WAWANCARA_READ->value,
                MenuKesiswaan::JADWAL_WAWANCARA_CREATE->value,
                MenuKesiswaan::JADWAL_WAWANCARA_UPDATE->value,
                MenuKesiswaan::JADWAL_WAWANCARA_DELETE->value,
            ],
            'Tim Pewawancara' => [
                MenuKesiswaan::DASHBOARD_WAWANCARA_READ->value,
                MenuKesiswaan::JADWAL_WAWANCARA_READ->value,
                MenuKesiswaan::JADWAL_WAWANCARA_CREATE->value,
                MenuKesiswaan::JADWAL_WAWANCARA_UPDATE->value,
                MenuKesiswaan::JADWAL_WAWANCARA_DELETE->value,
                MenuKesiswaan::DATA_CALON_WAWANCARA_READ->value,
                MenuKesiswaan::DATA_CALON_WAWANCARA_CREATE->value,
                MenuKesiswaan::DATA_CALON_WAWANCARA_UPDATE->value,
                MenuKesiswaan::DATA_CALON_WAWANCARA_DELETE->value,
            ],
            'Tim Tracer' => [
                MenuKesiswaan::DASHBOARD_TRACER_READ->value,
                MenuKesiswaan::DATA_ALUMNI_READ->value,
                MenuKesiswaan::DATA_ALUMNI_EXPORT->value,
            ],
        ];

        foreach ($map as $roleName => $menuNames) {
            $jabatan = JabatanStr::firstWhere('DESKRIPSI_JABATAN', $roleName);

            if (! $jabatan) {
                continue;
            }

            $roleMenuIds = $menus->whereIn('NAMA_MENU', $menuNames)->pluck('ID_SI_ROLE_MENU');

            JabatanMenu::where('ID_JABATAN', $jabatan->ID_JABATAN)
                ->whereIn('ID_SI_ROLE_MENU', $allKesiswaanMenuIds)
                ->whereNotIn('ID_SI_ROLE_MENU', $roleMenuIds)
                ->delete();

            foreach ($menuNames as $menuName) {
                $siMenu = $menus->firstWhere('NAMA_MENU', $menuName);

                if (! $siMenu) {
                    continue;
                }

                JabatanMenu::firstOrCreate([
                    'ID_JABATAN' => $jabatan->ID_JABATAN,
                    'ID_SI_ROLE_MENU' => $siMenu->ID_SI_ROLE_MENU,
                ]);
            }
        }
    }
}
