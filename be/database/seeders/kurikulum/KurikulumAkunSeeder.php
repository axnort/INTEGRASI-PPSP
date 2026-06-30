<?php

namespace Database\Seeders\kurikulum;

use App\Menu;
use App\Models\JabatanStr;
use App\Models\JabatanMenu;
use App\Models\SI;
use App\Models\SiMenu;
use App\Models\Unit;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Database\Seeders\KurikulumRoleMenuSeeder;

class KurikulumAkunSeeder extends Seeder
{
    public function run(): void
    {
        $this->call(KurikulumJabatanSeeder::class);

        foreach ($this->accounts() as $account) {
            DB::table('mst_karyawan')->updateOrInsert(
                ['NIP_KARYAWAN' => $account['nip']],
                [
                    'ID_UNIT' => Unit::where('KODE_UNIT', 'KUR')->value('ID_UNIT'),
                    'NAMA_KARYAWAN' => $account['nama'],
                    'NAMA_LENGKAP_GELAR' => $account['gelar'],
                    'GOLONGAN_KARYAWAN' => $account['golongan'],
                    'JABATAN_FUNGSIONAL' => $account['jabatan'],
                    'TANGGAL_MASUK' => $account['tgl_masuk'],
                    'STATUS_KEPEGAWAIAN' => 'Tetap',
                    'NIK_KARYAWAN' => $account['nik'],
                    'TEMPAT_LAHIR_KARYAWAN' => $account['tempat_lahir'],
                    'GENDER_KARYAWAN' => $account['gender'],
                    'TGL_LAHIR_KARYAWAN' => $account['tgl_lahir'],
                    'ALAMAT_KARYAWAN' => $account['alamat'],
                    'NO_HP_KARYAWAN' => $account['hp'],
                    'EMAIL_KARYAWAN' => $account['email'],
                    'PASSWORD_KARYAWAN' => Hash::make('Password@123'),
                    'PEND_TERAKHIR_KARYAWAN' => $account['pendidikan'],
                    'PRODI_KARYAWAN' => $account['prodi'],
                    'SERTIFIKAT_PENDIDIK' => $account['sertifikat'],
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
                    'TGL_MULAI_JABATAN' => $account['tgl_masuk'],
                    'TGL_SELESAI_JABATAN' => '2029-06-30',
                    'NO_SK_JABATAN' => 'SK/KURIKULUM/'.$account['nip'].'/2026',
                ]
            );

            if ($account['nip'] === '0004') {
                $this->assignWakaKurikulumMenus($jabatanId);
            }
        }

        $this->call(KurikulumRoleMenuSeeder::class);
    }

    private function assignWakaKurikulumMenus(int $jabatanId): void
    {
        $si = SI::firstOrCreate(
            ['NAMA_SI' => 'SDM'],
            [
                'DESKRIPSI_SI' => 'Sumber Daya Manusia',
                'IS_DELETE' => 0,
            ]
        );

        $menuNames = collect([
            Menu::IJIN_GURU_READ,
            Menu::IJIN_GURU_REVIEW,
            Menu::JURNAL_GURU_READ,
            Menu::JURNAL_GURU_VALIDATE,
            Menu::JURNAL_GURU_REJECT,
            Menu::JURNAL_WALI_READ,
            Menu::JURNAL_WALI_VALIDATE,
            Menu::JURNAL_WALI_REJECT,
            Menu::JURNAL_MANAJEMEN_READ,
            Menu::JURNAL_MANAJEMEN_VALIDATE,
            Menu::JURNAL_MANAJEMEN_REJECT,
            Menu::EVALUASI_MANDIRI_READ,
            Menu::EVALUASI_MANDIRI_VALIDATE,
            Menu::EVALUASI_MANDIRI_REJECT,
            Menu::PKG_READ,
            Menu::PKG_UPDATE,
            Menu::PKG_RANDOM_SCHEDULE,
            Menu::PKG_ALL_SCHEDULE_READ,
            Menu::GET_JADWAL_GURU,
            Menu::GET_AVAILABLE_EVALUATOR,
            Menu::PKG_UPDATE_SCHEDULE,
            Menu::DELETE_SCHEDULE,
            Menu::CREATE_MANUAL_SCHEDULE,
            Menu::UPDATE_SINGLE_SCHEDULE,
            Menu::GET_GURU,
            Menu::BUKTI_PELATIHAN_READ,
            Menu::BUKTI_PELATIHAN_REVIEW,
            Menu::BUKTI_PRESTASI_READ,
            Menu::BUKTI_PRESTASI_REVIEW,
            Menu::KINERJA_READ,
            'dashboard_statistik_read',
            'dashboard_pengembangan_read',
        ])->map(fn ($menu) => is_string($menu) ? $menu : $menu->value)->toArray();

        foreach ($menuNames as $menuName) {
            $siMenu = SiMenu::where('ID_SI', $si->ID_SI)
                ->where('NAMA_MENU', $menuName)
                ->first();

            if (! $siMenu) {
                continue;
            }

            JabatanMenu::updateOrCreate([
                'ID_JABATAN' => $jabatanId,
                'ID_SI_ROLE_MENU' => $siMenu->ID_SI_ROLE_MENU,
            ]);
        }
    }

    private function accounts(): array
    {
        return [
            [
                'nip' => '0004',
                'nama' => 'Siti Rahmawati',
                'gelar' => 'Siti Rahmawati, S.Pd., M.Pd.',
                'golongan' => 'IV/A',
                'jabatan' => 'Waka Kurikulum',
                'tgl_masuk' => '2008-01-07',
                'nik' => '3276011704810005',
                'tempat_lahir' => 'Ciamis',
                'gender' => 'P',
                'tgl_lahir' => '1981-04-17',
                'alamat' => 'Jl. Karya Bakti No. 8, Ciamis',
                'hp' => '081220000005',
                'email' => 'waka.kurikulum@smkn1contoh.sch.id',
                'pendidikan' => 'S2',
                'prodi' => 'Teknologi Pendidikan',
                'sertifikat' => 'Ya',
            ],
            [
                'nip' => '0016',
                'nama' => 'Fajar Nugraha',
                'gelar' => 'Fajar Nugraha, S.Kom.',
                'golongan' => 'III/A',
                'jabatan' => 'Koordinator PKL',
                'tgl_masuk' => '2018-03-12',
                'nik' => '3276012802920019',
                'tempat_lahir' => 'Bekasi',
                'gender' => 'L',
                'tgl_lahir' => '1992-02-28',
                'alamat' => 'Jl. Melati Raya No. 8, Bekasi',
                'hp' => '081220000119',
                'email' => 'fajar.pkl@smkn1contoh.sch.id',
                'pendidikan' => 'S1',
                'prodi' => 'Teknik Informatika',
                'sertifikat' => 'Tidak',
            ],
            [
                'nip' => '0017',
                'nama' => 'Nadia Rahma',
                'gelar' => 'Nadia Rahma, S.Pd.',
                'golongan' => 'III/B',
                'jabatan' => 'Guru Pembimbing',
                'tgl_masuk' => '2019-06-03',
                'nik' => '3276010904950020',
                'tempat_lahir' => 'Yogyakarta',
                'gender' => 'P',
                'tgl_lahir' => '1994-05-09',
                'alamat' => 'Jl. Kaliurang No. 14, Yogyakarta',
                'hp' => '081220000120',
                'email' => 'nadia.pembimbing@smkn1contoh.sch.id',
                'pendidikan' => 'S1',
                'prodi' => 'Pendidikan Kejuruan',
                'sertifikat' => 'Ya',
            ],
            [
                'nip' => '0018',
                'nama' => 'Budi Santoso',
                'gelar' => 'Budi Santoso, S.Pd.',
                'golongan' => 'III/B',
                'jabatan' => 'Wali Kelas',
                'tgl_masuk' => '2013-07-15',
                'nik' => '3276011708880021',
                'tempat_lahir' => 'Semarang',
                'gender' => 'L',
                'tgl_lahir' => '1988-08-17',
                'alamat' => 'Jl. Pemuda No. 1, Semarang',
                'hp' => '081220000121',
                'email' => 'budi.wali@smkn1contoh.sch.id',
                'pendidikan' => 'S1',
                'prodi' => 'Pendidikan Informatika',
                'sertifikat' => 'Ya',
            ],
        ];
    }
}
