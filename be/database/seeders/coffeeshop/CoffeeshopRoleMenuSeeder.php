<?php

namespace Database\Seeders\coffeeshop;

use App\MenuCoffeeshop;
use App\Models\JabatanMenu;
use App\Models\JabatanStr;
use App\Models\SiMenu;
use Illuminate\Database\Seeder;

class CoffeeshopRoleMenuSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(CoffeeshopMenuSeeder::class);

        $si = \App\Models\SI::firstWhere('NAMA_SI', 'Coffee Shop');

        if (! $si) {
            return;
        }

        $menuNames = [];

        foreach (MenuCoffeeshop::cases() as $menu) {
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

        // Deactivate old menus that are no longer present in enum
        SiMenu::where('ID_SI', $si->ID_SI)
            ->whereNotIn('NAMA_MENU', $menuNames)
            ->update(['IS_DELETE' => 1]);

        $menus = SiMenu::where('ID_SI', $si->ID_SI)
            ->whereIn('NAMA_MENU', $menuNames)
            ->get();

        $allCoffeeshopMenuIds = $menus->pluck('ID_SI_ROLE_MENU');

        $map = [
            'Guru Koordinator' => [
                MenuCoffeeshop::DASHBOARD_COFFEESHOP_READ->value,
                MenuCoffeeshop::ROLE_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::JADWAL_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::JADWAL_COFFEESHOP_READ->value,
                MenuCoffeeshop::PRESENSI_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::PRESENSI_COFFEESHOP_LIST->value,
                MenuCoffeeshop::INVENTARIS_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::BAHAN_BAKU_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::MENU_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::RESEP_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::STOK_MENU_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::PROMO_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::PEMBELIAN_BAHAN_BAKU_READ->value,
                MenuCoffeeshop::PENGELUARAN_COFFEESHOP_READ->value,
                MenuCoffeeshop::NILAI_KINERJA_COFFEESHOP_MANAGE->value,
                MenuCoffeeshop::NILAI_KINERJA_COFFEESHOP_READ->value,
                MenuCoffeeshop::LAPORAN_COFFEESHOP_READ->value,
            ],
        ];

        foreach ($map as $roleName => $menuNames) {
            $jabatan = JabatanStr::firstWhere('DESKRIPSI_JABATAN', $roleName);

            if (! $jabatan) {
                continue;
            }

            $roleMenuIds = $menus->whereIn('NAMA_MENU', $menuNames)->pluck('ID_SI_ROLE_MENU');

            JabatanMenu::where('ID_JABATAN', $jabatan->ID_JABATAN)
                ->whereIn('ID_SI_ROLE_MENU', $allCoffeeshopMenuIds)
                ->whereNotIn('ID_SI_ROLE_MENU', $roleMenuIds)
                ->delete();

            foreach ($menuNames as $menuName) {
                $siMenu = $menus->firstWhere('NAMA_MENU', $menuName);

                if ($siMenu) {
                    JabatanMenu::firstOrCreate([
                        'ID_JABATAN' => $jabatan->ID_JABATAN,
                        'ID_SI_ROLE_MENU' => $siMenu->ID_SI_ROLE_MENU,
                    ]);
                }
            }
        }
    }
}
