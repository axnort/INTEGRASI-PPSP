<?php

namespace Database\Seeders\perpustakaan;

use App\MenuPerpustakaan;
use App\Models\JabatanMenu;
use App\Models\JabatanStr;
use App\Models\SI;
use App\Models\SiMenu;
use Illuminate\Database\Seeder;

class PerpustakaanRoleMenuSeeder extends Seeder
{
    public function run(): void
    {
        $si = SI::firstOrCreate(
            ['NAMA_SI' => 'Perpustakaan'],
            [
                'DESKRIPSI_SI' => 'Sistem Informasi Perpustakaan',
                'IS_DELETE' => 0,
            ]
        );

        $menuNames = [];

        foreach (MenuPerpustakaan::cases() as $menu) {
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

        $allPerpustakaanMenuIds = $menus->pluck('ID_SI_ROLE_MENU');

        $map = [
            'Kepala Perpustakaan' => [
                MenuPerpustakaan::DASHBOARD_PERPUSTAKAAN_READ->value,
                MenuPerpustakaan::PRESENSI_PEMUSTAKA_MANAGE->value,
                MenuPerpustakaan::PEMINJAMAN_MANAGE->value,
                MenuPerpustakaan::PENGEMBALIAN_MANAGE->value,
                MenuPerpustakaan::BUKU_MANAGE->value,
                MenuPerpustakaan::REPOSITORY_PKL_MANAGE->value,
                MenuPerpustakaan::KATEGORI_BUKU_MANAGE->value,
                MenuPerpustakaan::PEMUSNAHAN_BUKU_MANAGE->value,
                MenuPerpustakaan::BOOKING_BUKU_MANAGE->value,
            ],
            'Pustakawan' => [
                MenuPerpustakaan::DASHBOARD_PERPUSTAKAAN_READ->value,
                MenuPerpustakaan::PRESENSI_PEMUSTAKA_MANAGE->value,
                MenuPerpustakaan::PEMINJAMAN_MANAGE->value,
                MenuPerpustakaan::PENGEMBALIAN_MANAGE->value,
                MenuPerpustakaan::BUKU_MANAGE->value,
                MenuPerpustakaan::REPOSITORY_PKL_MANAGE->value,
                MenuPerpustakaan::KATEGORI_BUKU_MANAGE->value,
                MenuPerpustakaan::PEMUSNAHAN_BUKU_MANAGE->value,
                MenuPerpustakaan::BOOKING_BUKU_MANAGE->value,
            ],
        ];

        foreach ($map as $roleName => $menuNames) {
            $jabatan = JabatanStr::firstWhere('DESKRIPSI_JABATAN', $roleName);

            if (! $jabatan) {
                continue;
            }

            $roleMenuIds = $menus->whereIn('NAMA_MENU', $menuNames)->pluck('ID_SI_ROLE_MENU');

            JabatanMenu::where('ID_JABATAN', $jabatan->ID_JABATAN)
                ->whereIn('ID_SI_ROLE_MENU', $allPerpustakaanMenuIds)
                ->whereNotIn('ID_SI_ROLE_MENU', $roleMenuIds)
                ->delete();

            foreach ($roleMenuIds as $menuId) {
                JabatanMenu::firstOrCreate([
                    'ID_JABATAN' => $jabatan->ID_JABATAN,
                    'ID_SI_ROLE_MENU' => $menuId,
                ]);
            }
        }
    }
}
