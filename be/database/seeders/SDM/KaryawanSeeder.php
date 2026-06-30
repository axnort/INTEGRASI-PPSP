<?php

namespace Database\Seeders\SDM;

use App\Models\Karyawan;
use App\Models\JabatanStr;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class KaryawanSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Pastikan unit-unit default yang di-refer oleh Karyawan sudah ada di mst_unit
        $units = [
            [
                'ID_UNIT' => 1,
                'KODE_UNIT' => 'MNG',
                'NAMA_UNIT' => 'Manajemen',
                'IS_DELETE' => 0,
            ],
            [
                'ID_UNIT' => 2,
                'KODE_UNIT' => 'TU',
                'NAMA_UNIT' => 'Tata Usaha',
                'IS_DELETE' => 0,
            ],
            [
                'ID_UNIT' => 3,
                'KODE_UNIT' => 'KUR',
                'NAMA_UNIT' => 'Kurikulum',
                'IS_DELETE' => 0,
            ],
            [
                'ID_UNIT' => 4,
                'KODE_UNIT' => 'GUR',
                'NAMA_UNIT' => 'Guru RPL',
                'IS_DELETE' => 0,
            ],
        ];

        foreach ($units as $unit) {
            DB::table('mst_unit')->updateOrInsert(
                ['ID_UNIT' => $unit['ID_UNIT']],
                [
                    'KODE_UNIT' => $unit['KODE_UNIT'],
                    'NAMA_UNIT' => $unit['NAMA_UNIT'],
                    'IS_DELETE' => $unit['IS_DELETE'],
                ]
            );
        }

        // Bersihkan data user lama yang tidak termasuk dalam role SDM utama
        $unwantedNips = [
            '0008', '0009', '0010', '0011', '0012', '0013', '0014', '0015'
        ];
        
        DB::table('tr_jabatan')->whereIn('NIP_KARYAWAN', $unwantedNips)->delete();
        Karyawan::whereIn('NIP_KARYAWAN', $unwantedNips)->delete();

        $roles = [
            'Super Admin'    => 1, // Unit: Manajemen
            'Admin'          => 2, // Unit: Tata Usaha
            'Operator'       => 2, // Unit: Tata Usaha
            'Kepala Sekolah' => 1, // Unit: Manajemen
            'Waka Kurikulum' => 3, // Unit: Kurikulum
            'Guru'           => 4, // Unit: Guru RPL
            'Karyawan'       => 2, // Unit: Tata Usaha
        ];

        $i = 1;
        foreach ($roles as $roleName => $unitId) {
            $nip = sprintf('%04d', $i);
            
            // Format email: ganti spasi dengan underscore dan jadikan lowercase
            $email = strtolower(str_replace(' ', '_', $roleName)) . '@example.com';
            
            Karyawan::updateOrCreate(
                ['NIP_KARYAWAN' => $nip],
                [
                    'NAMA_KARYAWAN'          => $roleName,
                    'NAMA_LENGKAP_GELAR'     => $roleName . ', S.Pd.',
                    'GOLONGAN_KARYAWAN'      => 'IV/A',
                    'JABATAN_FUNGSIONAL'     => $roleName,
                    'TANGGAL_MASUK'          => '2024-07-01',
                    'STATUS_KEPEGAWAIAN'     => 'Tetap',
                    'NIK_KARYAWAN'           => '327601010185' . sprintf('%03d', $i),
                    'TEMPAT_LAHIR_KARYAWAN'  => 'Jakarta',
                    'GENDER_KARYAWAN'        => 'L',
                    'TGL_LAHIR_KARYAWAN'     => '1990-01-01',
                    'ALAMAT_KARYAWAN'        => 'Jl. Pendidikan No. ' . $i,
                    'NO_HP_KARYAWAN'         => '0812345678' . sprintf('%02d', $i),
                    'EMAIL_KARYAWAN'         => $email,
                    'PASSWORD_KARYAWAN'      => Hash::make('password'),
                    'PEND_TERAKHIR_KARYAWAN' => 'S1',
                    'PRODI_KARYAWAN'         => 'Pendidikan',
                    'SERTIFIKAT_PENDIDIK'    => 'Tidak',
                    'LINK_FOTO_KARYAWAN'     => null,
                    'ID_UNIT'                => $unitId,
                ]
            );

            // Dapatkan ID Jabatan dari ref_jabatan_str
            $jabatan = JabatanStr::firstOrCreate(
                ['DESKRIPSI_JABATAN' => $roleName],
                ['IS_VALID_JABATAN' => 1]
            );

            // Hubungkan Karyawan ke Jabatan di tabel tr_jabatan
            DB::table('tr_jabatan')->updateOrInsert(
                [
                    'NIP_KARYAWAN' => $nip,
                    'ID_JABATAN'   => $jabatan->ID_JABATAN,
                ],
                [
                    'TGL_MULAI_JABATAN'   => '2024-07-01',
                    'TGL_SELESAI_JABATAN' => '2029-06-30',
                    'NO_SK_JABATAN'       => 'SK/001/' . $nip . '/2024',
                ]
            );

            $i++;
        }
    }
}
