<?php

namespace Database\Seeders\coffeeshop;

use App\Models\JabatanStr;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class CoffeeshopAkunSeeder extends Seeder
{
    private const COORDINATOR_NIP = '555555555';

    public function run(): void
    {
        $this->call(CoffeeshopJabatanSeeder::class);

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
                    'ALAMAT_KARYAWAN' => 'Jl. Coffeeshop No. '.$account['urut'],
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
                    'NO_SK_JABATAN' => 'SK/COFFEESHOP/'.$account['urut'].'/2026',
                ]
            );
        }

        $this->call(CoffeeshopRoleMenuSeeder::class);
    }

    private function accounts(): array
    {
        return [
            ['urut' => 5, 'nip' => self::COORDINATOR_NIP, 'nama' => 'Guru Koordinator Coffeeshop', 'jabatan' => 'Guru Koordinator', 'email' => 'guru.koordinator.coffeeshop@gmail.com', 'nik' => '3400000000000005', 'gender' => 'L', 'tgl_lahir' => '1988-05-05', 'hp' => '081234567894', 'prodi' => 'Tata Boga'],
        ];
    }
}
