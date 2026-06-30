<?php

namespace Database\Seeders\kurikulum;

use Illuminate\Database\Seeder;
use App\Models\JabatanStr;

class KurikulumJabatanSeeder extends Seeder
{
    public function run(): void
    {
        $roles = [
            'Koordinator PKL',
            'Guru Pembimbing', 
            'Wali Kelas', 
            'Guru',
            'Kepala Sekolah',
            'Waka Kurikulum', 
        ];

    
        foreach ($roles as $role) {
            JabatanStr::firstOrCreate([
                'DESKRIPSI_JABATAN' => $role,
            ], [
                'IS_VALID_JABATAN' => 1,
            ]);
        }
    }
}
