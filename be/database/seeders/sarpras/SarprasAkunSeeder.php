<?php

namespace Database\Seeders\sarpras;

use App\Models\JabatanStr;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class SarprasAkunSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(SarprasJabatanSeeder::class);

        foreach ($this->accounts() as $account) {
            DB::table('mst_karyawan')->updateOrInsert(
                ['NIP_KARYAWAN' => $account['nip']],
                [
                    'ID_UNIT' => null,
                    'NAMA_KARYAWAN' => $account['nama'],
                    'NAMA_LENGKAP_GELAR' => $account['nama'],
                    'GOLONGAN_KARYAWAN' => null,
                    'JABATAN_FUNGSIONAL' => $account['jabatan'],
                    'TANGGAL_MASUK' => now()->toDateString(),
                    'STATUS_KEPEGAWAIAN' => 'Tetap',
                    'NIK_KARYAWAN' => $account['nik'],
                    'TEMPAT_LAHIR_KARYAWAN' => 'Yogyakarta',
                    'GENDER_KARYAWAN' => $account['gender'],
                    'TGL_LAHIR_KARYAWAN' => $account['tgl_lahir'],
                    'ALAMAT_KARYAWAN' => 'Jl. Sarpras No. '.$account['urut'],
                    'NO_HP_KARYAWAN' => $account['hp'],
                    'EMAIL_KARYAWAN' => $account['email'],
                    'PASSWORD_KARYAWAN' => Hash::make('Password@123'),
                    'PEND_TERAKHIR_KARYAWAN' => 'S1',
                    'PRODI_KARYAWAN' => $account['prodi'],
                    'SERTIFIKAT_PENDIDIK' => null,
                    'LINK_FOTO_KARYAWAN' => null,
                    'IS_DELETE' => 0,
                ]
            );

            $jabatanId = JabatanStr::where('DESKRIPSI_JABATAN', $account['jabatan'])
                ->value('ID_JABATAN');

            if (! $jabatanId) {
                continue;
            }

            DB::table('tr_jabatan')->updateOrInsert(
                [
                    'ID_JABATAN' => $jabatanId,
                    'NIP_KARYAWAN' => $account['nip'],
                ],
                [
                    'TGL_MULAI_JABATAN' => now()->subYear()->toDateString(),
                    'TGL_SELESAI_JABATAN' => now()->addYears(3)->toDateString(),
                    'NO_SK_JABATAN' => 'SK/SARPRAS/'.$account['urut'].'/2026',
                ]
            );
        }

        // Assign menu berdasarkan jabatan yang baru dibuat
        $this->call(SarprasRoleMenuSeeder::class);
    }

    private function accounts(): array
    {
        return [
            [
                'urut' => 1,
                'nip' => '0021',
                'nama' => 'Koor Sarpras',
                'jabatan' => 'Koor Sarpras',
                'email' => 'koorsarpras@gmail.com',
                'nik' => '3400000000000051',
                'gender' => 'L',
                'tgl_lahir' => '1990-05-05',
                'hp' => '081234567901',
                'prodi' => 'Manajemen',
            ],
            [
                'urut' => 2,
                'nip' => '0022',
                'nama' => 'Bendahara',
                'jabatan' => 'Bendahara',
                'email' => 'bendahara@gmail.com',
                'nik' => '3400000000000052',
                'gender' => 'P',
                'tgl_lahir' => '1992-06-06',
                'hp' => '081234567902',
                'prodi' => 'Akuntansi',
            ],
        ];
    }
}
