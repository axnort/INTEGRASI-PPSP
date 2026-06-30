<?php

namespace Database\Seeders\perpustakaan;

use App\Models\JabatanStr;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class PerpustakaanAkunSeeder extends Seeder
{
    private const DEFAULT_PASSWORD = 'Password@123';

    public function run(): void
    {
        $this->call(PerpustakaanRoleMenuSeeder::class);

        foreach ($this->staffAccounts() as $account) {
            $this->seedStaffAccount($account);
        }

        $this->seedPemustakaAccount();
    }

    private function staffAccounts(): array
    {
        return [
            [
                'urut' => 1,
                'nip' => '0020',
                'nama' => 'Pustakawan Perpustakaan',
                'gelar' => 'Pustakawan Perpustakaan, S.IP.',
                'jabatan' => 'Pustakawan',
                'email' => 'pustakawan.perpustakaan@gmail.com',
                'nik' => '3471000000000777',
                'gender' => 'P',
                'tgl_lahir' => '1993-07-07',
                'hp' => '081277777777',
            ],
            [
                'urut' => 2,
                'nip' => '0019',
                'nama' => 'Kepala Perpustakaan',
                'gelar' => 'Kepala Perpustakaan, M.Pd.',
                'jabatan' => 'Kepala Perpustakaan',
                'email' => 'kepala.perpustakaan@gmail.com',
                'nik' => '3471000000000888',
                'gender' => 'L',
                'tgl_lahir' => '1988-08-08',
                'hp' => '081288888888',
            ],
        ];
    }

    private function seedStaffAccount(array $account): void
    {
        DB::table('mst_karyawan')->updateOrInsert(
            ['NIP_KARYAWAN' => $account['nip']],
            [
                'ID_UNIT' => null,
                'NAMA_KARYAWAN' => $account['nama'],
                'NAMA_LENGKAP_GELAR' => $account['gelar'],
                'GOLONGAN_KARYAWAN' => 'III/A',
                'JABATAN_FUNGSIONAL' => $account['jabatan'],
                'TANGGAL_MASUK' => '2024-07-01',
                'STATUS_KEPEGAWAIAN' => 'Tetap',
                'NIK_KARYAWAN' => $account['nik'],
                'TEMPAT_LAHIR_KARYAWAN' => 'Yogyakarta',
                'GENDER_KARYAWAN' => $account['gender'],
                'TGL_LAHIR_KARYAWAN' => $account['tgl_lahir'],
                'ALAMAT_KARYAWAN' => 'Jl. Perpustakaan No. '.$account['urut'].', Yogyakarta',
                'NO_HP_KARYAWAN' => $account['hp'],
                'EMAIL_KARYAWAN' => $account['email'],
                'PASSWORD_KARYAWAN' => Hash::make(self::DEFAULT_PASSWORD),
                'PEND_TERAKHIR_KARYAWAN' => 'S1',
                'PRODI_KARYAWAN' => 'Ilmu Perpustakaan',
                'SERTIFIKAT_PENDIDIK' => 'Tidak',
                'LINK_FOTO_KARYAWAN' => null,
                'IS_DELETE' => 0,
            ]
        );

        $jabatan = JabatanStr::updateOrCreate(
            ['DESKRIPSI_JABATAN' => $account['jabatan']],
            ['IS_VALID_JABATAN' => 1]
        );

        DB::table('tr_jabatan')->updateOrInsert(
            [
                'ID_JABATAN' => $jabatan->ID_JABATAN,
                'NIP_KARYAWAN' => $account['nip'],
            ],
            [
                'TGL_MULAI_JABATAN' => '2024-07-01',
                'TGL_SELESAI_JABATAN' => '2029-06-30',
                'NO_SK_JABATAN' => 'SK/PERPUS/'.$account['urut'].'/2026',
            ]
        );
    }

    private function seedPemustakaAccount(): void
    {
        $kodeTa = $this->ensureTahunAjaran();

        $payload = [
            'KODE_TA' => $kodeTa,
            'KODE_CALON_SISWA' => null,
            'NISN_SISWA' => '0067899999',
            'NAMA_SISWA_TETAP' => 'Pemustaka Siswa',
            'TGL_LAHIR_SISWA' => '2008-09-09',
            'TEMPAT_LAHIR_SISWA' => 'Yogyakarta',
            'GENDER_SISWA' => 'L',
            'GOLDAR_SISWA' => 'O',
            'NO_HP_SISWA' => '081299999999',
            'ALAMAT_JALAN_SISWA' => 'Jl. Pemustaka No. 9',
            'RT_SISWA' => '001',
            'RW_SISWA' => '003',
            'KELURAHAN_SISWA' => 'Kotabaru',
            'KECAMATAN_SISWA' => 'Gondokusuman',
            'KOTA_KAB_SISWA' => 'Yogyakarta',
            'PROVINSI_SISWA' => 'DI Yogyakarta',
            'KODE_POS_SISWA' => '55224',
            'NIK_SISWA' => '3471000000009999',
            'TAHUN_LULUS' => null,
            'EMAIL_SISWA' => 'pemustaka.perpustakaan@gmail.com',
            'PASSWORD_SISWA' => Hash::make(self::DEFAULT_PASSWORD),
            'NAMA_AYAH_SISWA' => 'Bapak Pemustaka',
            'NAMA_IBU_SISWA' => 'Ibu Pemustaka',
            'NAMA_WALI_SISWA' => null,
            'PEKERJAAN_AYAH_SISWA' => 'Wiraswasta',
            'PEKERJAAN_IBU_SISWA' => 'Karyawan',
            'PEKERJAAN_WALI_SISWA' => null,
            'IS_DELETE' => 0,
            'ID_PROG_KEAHLIAN' => null,
        ];

        $existingId = DB::table('mst_siswa')
            ->where('NISN_SISWA', $payload['NISN_SISWA'])
            ->value('ID_SISWA_TETAP');

        if ($existingId) {
            DB::table('mst_siswa')
                ->where('ID_SISWA_TETAP', $existingId)
                ->update($payload);

            return;
        }

        DB::table('mst_siswa')->insert($payload);
    }

    private function ensureTahunAjaran(): int
    {
        $existing = DB::table('ref_ta')
            ->where('TA', '2025/2026')
            ->where('SEMESTER', 'Genap')
            ->value('KODE_TA');

        if ($existing) {
            return (int) $existing;
        }

        return (int) DB::table('ref_ta')->insertGetId([
            'TA' => '2025/2026',
            'SEMESTER' => 'Genap',
            'IS_CURRENT' => 1,
        ]);
    }
}
