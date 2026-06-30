<?php

namespace Database\Seeders\coffeeshop;

use App\Models\JabatanStr;
use Illuminate\Database\Seeder;

class CoffeeshopJabatanSeeder extends Seeder
{
    public function run(): void
    {
        $jabatanNames = [
            'Guru Koordinator',
        ];

        foreach ($jabatanNames as $jabatanName) {
            JabatanStr::updateOrCreate(
                ['DESKRIPSI_JABATAN' => $jabatanName],
                ['IS_VALID_JABATAN' => 1]
            );
        }
    }
}
