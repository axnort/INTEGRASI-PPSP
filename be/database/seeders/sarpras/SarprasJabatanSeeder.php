<?php

namespace Database\Seeders\sarpras;

use App\Models\JabatanStr;
use Illuminate\Database\Seeder;

class SarprasJabatanSeeder extends Seeder
{
    public function run(): void
    {
        $jabatanNames = [
            'Koor Sarpras',
            'Bendahara',
        ];

        foreach ($jabatanNames as $jabatanName) {
            JabatanStr::updateOrCreate(
                ['DESKRIPSI_JABATAN' => $jabatanName],
                ['IS_VALID_JABATAN' => 1]
            );
        }
    }
}
