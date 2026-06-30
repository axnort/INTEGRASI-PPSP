<?php

namespace Database\Seeders\kesiswaan;

use App\Models\JabatanStr;
use Illuminate\Database\Seeder;

class KesiswaanJabatanSeeder extends Seeder
{
    public function run(): void
    {
        $jabatanNames = [
            'Tim PPDB',
            'Tim Pewawancara',
            'Tim Tracer',
            'Guru BK',
            'Guru',
        ];

        foreach ($jabatanNames as $jabatanName) {
            JabatanStr::updateOrCreate(
                ['DESKRIPSI_JABATAN' => $jabatanName],
                ['IS_VALID_JABATAN' => 1]
            );
        }
    }
}
