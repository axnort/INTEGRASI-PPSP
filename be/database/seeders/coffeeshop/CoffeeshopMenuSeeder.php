<?php

namespace Database\Seeders\coffeeshop;

use App\MenuCoffeeshop;
use App\Models\SI;
use App\Models\SiMenu;
use Illuminate\Database\Seeder;

class CoffeeshopMenuSeeder extends Seeder
{
    public function run(): void
    {
        $si = SI::firstOrCreate(
            ['NAMA_SI' => 'Coffee Shop'],
            [
                'DESKRIPSI_SI' => 'Sistem Informasi Coffee Shop',
                'IS_DELETE' => 0,
            ]
        );

        $menuNames = [];

        foreach (MenuCoffeeshop::cases() as $menu) {
            $menuNames[] = $menu->value;

            SiMenu::firstOrCreate(
                [
                    'ID_SI' => $si->ID_SI,
                    'NAMA_MENU' => $menu->value,
                ],
                [
                    'DESKRIPSI_MENU' => $menu->description(),
                    'IS_DELETE' => 0,
                ]
            )->update([
                'DESKRIPSI_MENU' => $menu->description(),
                'IS_DELETE' => 0,
            ]);
        }

        SiMenu::where('ID_SI', $si->ID_SI)
            ->whereNotIn('NAMA_MENU', $menuNames)
            ->update(['IS_DELETE' => 1]);
    }
}