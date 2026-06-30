<?php

namespace Database\Seeders\coffeeshop;

use App\Models\RoleCoffeeshop;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class RoleCoffeeshopSeeder extends Seeder
{
    public const DEFAULT_ROLES = [
        1 => 'Kitchen',
        2 => 'Kasir',
        3 => 'Barista',
        4 => 'Waiter',
        5 => 'Guru Pendamping Dapur',
        6 => 'Guru Pendamping Front',
        7 => 'Guru Koordinator',
    ];

    public function run(): void
    {
        if (! Schema::hasTable('ROLE_COFFEESHOP') && ! Schema::hasTable('role_coffeeshop')) {
            $this->command?->warn('Tabel role_coffeeshop tidak ditemukan. Seeder role coffeeshop dilewati.');
            return;
        }

        foreach (self::DEFAULT_ROLES as $roleId => $roleName) {
            RoleCoffeeshop::query()->updateOrCreate(
                ['ID_ROLE_COFFEESHOP' => $roleId],
                [
                    'NAMA_ROLE_COFFEESHOP' => $roleName,
                    'IS_DELETE' => false,
                ]
            );
        }
    }
}
