<?php

namespace Database\Seeders\kesiswaan;

use App\Models\JabatanStr;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class KesiswaanAkunSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(KesiswaanJabatanSeeder::class);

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
                    'ALAMAT_KARYAWAN' => 'Jl. Kesiswaan No. '.$account['urut'],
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
                    'NO_SK_JABATAN' => 'SK/KESISWAAN/'.$account['urut'].'/2026',
                ]
            );
        }

        // Menu diberikan berdasarkan jabatan yang baru saja dipasang ke setiap akun.
        $this->call(KesiswaanRoleMenuSeeder::class);
    }

    private function accounts(): array
    {
        return [
            ['urut' => 1, 'nip' => '0011', 'nama' => 'Tim PPDB', 'jabatan' => 'Tim PPDB', 'email' => 'timppdb@gmail.com', 'nik' => '3400000000000001', 'gender' => 'L', 'tgl_lahir' => '1990-01-01', 'hp' => '081234567890', 'prodi' => 'Sistem Informasi'],
            ['urut' => 2, 'nip' => '0012', 'nama' => 'Tim Pewawancara', 'jabatan' => 'Tim Pewawancara', 'email' => 'timpewawancara@gmail.com', 'nik' => '3400000000000002', 'gender' => 'L', 'tgl_lahir' => '1992-02-02', 'hp' => '081234567891', 'prodi' => 'Manajemen'],
            ['urut' => 3, 'nip' => '0014', 'nama' => 'Guru BK', 'jabatan' => 'Guru BK', 'email' => 'gurubk@gmail.com', 'nik' => '3400000000000003', 'gender' => 'P', 'tgl_lahir' => '1991-03-03', 'hp' => '081234567892', 'prodi' => 'Bimbingan Konseling'],
            ['urut' => 4, 'nip' => '0013', 'nama' => 'Tim Tracer', 'jabatan' => 'Tim Tracer', 'email' => 'timtracer@gmail.com', 'nik' => '3400000000000004', 'gender' => 'P', 'tgl_lahir' => '1993-04-04', 'hp' => '081234567893', 'prodi' => 'Bimbingan Konseling'],
        ];
    }
}
