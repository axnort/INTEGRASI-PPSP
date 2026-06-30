<?php

namespace Database\Seeders\perpustakaan;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Schema;

class MstKoleksiLaporanSeeder extends Seeder
{
    private const REPORTS = [
        [
            'nisn' => '0067890001',
            'student' => 'Arga Pramudya',
            'gender' => 'L',
            'company' => 'PT Nusantara Digital Solusi',
            'title' => 'Implementasi Sistem Informasi Inventaris Berbasis Web',
            'score' => 91,
            'distance' => 4.2,
            'copies' => 2,
        ],
        [
            'nisn' => '0067890002',
            'student' => 'Bunga Paramitha',
            'gender' => 'P',
            'company' => 'CV Awan Kreatif Media',
            'title' => 'Perancangan Landing Page Profil Usaha UMKM',
            'score' => 88,
            'distance' => 6.8,
            'copies' => 2,
        ],
        [
            'nisn' => '0067890003',
            'student' => 'Cakra Wiratama',
            'gender' => 'L',
            'company' => 'PT Sinar Data Teknologi',
            'title' => 'Pengembangan Dashboard Monitoring Data Penjualan',
            'score' => 93,
            'distance' => 8.5,
            'copies' => 3,
        ],
        [
            'nisn' => '0067890004',
            'student' => 'Dewi Maharani',
            'gender' => 'P',
            'company' => 'Studio Kode Jogja',
            'title' => 'Pembuatan Aplikasi Presensi Siswa Menggunakan QR Code',
            'score' => 90,
            'distance' => 3.7,
            'copies' => 2,
        ],
        [
            'nisn' => '0067890005',
            'student' => 'Erlangga Putra',
            'gender' => 'L',
            'company' => 'PT Gama Edu Teknologi',
            'title' => 'Analisis dan Dokumentasi Pengujian Aplikasi Akademik',
            'score' => 86,
            'distance' => 5.1,
            'copies' => 2,
        ],
        [
            'nisn' => '0067890006',
            'student' => 'Fani Kusuma',
            'gender' => 'P',
            'company' => 'Bengkel Komputer Mandiri',
            'title' => 'Instalasi dan Perawatan Jaringan Komputer Kantor',
            'score' => 89,
            'distance' => 7.3,
            'copies' => 2,
        ],
    ];

    public function run(): void
    {
        foreach (['mst_koleksi_laporan', 'pkl_siswa', 'mst_siswa', 'mitra_pkl', 'cp_koleksi'] as $table) {
            if (! Schema::hasTable($table)) {
                $this->command?->warn("Tabel {$table} tidak ditemukan. Seeder repository laporan PKL dilewati.");
                return;
            }
        }

        $kodeTa = $this->ensureTahunAjaran();
        $advisorNip = $this->ensureAdvisor();

        foreach (self::REPORTS as $index => $report) {
            $studentId = $this->ensureStudent($report, $kodeTa);
            $mitraId = 50001 + $index;
            $pklId = 40001 + $index;
            $koleksiLaporanId = 30001 + $index;

            $this->ensureMitra($mitraId, $studentId, $report);

            DB::table('pkl_siswa')->updateOrInsert(
                ['ID_PKL_SISWA' => $pklId],
                [
                    'ID_SISWA_TETAP' => $studentId,
                    'ID_MITRA_PKL' => $mitraId,
                    'NIP_KARYAWAN' => $advisorNip,
                    'KODE_TA' => $kodeTa,
                    'STATUS_PKL_SISWA' => 'Selesai',
                    'TGL_MULAI_PKL_SISWA' => '2026-01-06 08:00:00',
                    'TGL_SELESAI_PKL_SISWA' => '2026-04-30 16:00:00',
                    'NILAI_PKL' => $report['score'],
                    'JUDUL_LAPORAN_PKL' => $report['title'],
                    'LINK_LAPORAN_PKL' => null,
                    'LINK_GAMBAR_MAP' => null,
                    'JARAK_KE_MITRA' => $report['distance'],
                ]
            );

            DB::table('mst_koleksi_laporan')->updateOrInsert(
                ['ID_MST_LAPORAN' => $koleksiLaporanId],
                [
                    'ID_PKL_SISWA' => $pklId,
                    'IS_DELETE' => false,
                ]
            );

            for ($copyNumber = 1; $copyNumber <= $report['copies']; $copyNumber++) {
                DB::table('cp_koleksi')->updateOrInsert(
                    ['ID_CP_KOLEKSI' => 30000 + ($index * 100) + $copyNumber],
                    [
                        'ISBN' => null,
                        'ID_MST_LAPORAN' => $koleksiLaporanId,
                        'STATUS_BUKU' => 'Tersedia',
                    ]
                );
            }
        }
    }

    private function ensureTahunAjaran(): int
    {
        $existing = DB::table('ref_ta')
            ->where('TA', '2025/2026')
            ->where('SEMESTER', 'Genap')
            ->value('KODE_TA');

        if ($existing) {
            DB::table('ref_ta')
                ->where('KODE_TA', $existing)
                ->update(['IS_CURRENT' => 1]);

            return (int) $existing;
        }

        return (int) DB::table('ref_ta')->insertGetId([
            'TA' => '2025/2026',
            'SEMESTER' => 'Genap',
            'IS_CURRENT' => 1,
        ]);
    }

    private function ensureAdvisor(): string
    {
        $nip = '0005';

        DB::table('mst_karyawan')->updateOrInsert(
            ['NIP_KARYAWAN' => $nip],
            [
                'ID_UNIT' => null,
                'NAMA_KARYAWAN' => 'Bagas Permana',
                'NAMA_LENGKAP_GELAR' => 'Bagas Permana, S.Kom.',
                'GOLONGAN_KARYAWAN' => 'III/B',
                'JABATAN_FUNGSIONAL' => 'Guru',
                'TANGGAL_MASUK' => '2016-04-11',
                'STATUS_KEPEGAWAIAN' => 'Tetap',
                'NIK_KARYAWAN' => '3276010605920006',
                'TEMPAT_LAHIR_KARYAWAN' => 'Bandung',
                'GENDER_KARYAWAN' => 'L',
                'TGL_LAHIR_KARYAWAN' => '1992-05-06',
                'ALAMAT_KARYAWAN' => 'Jl. Sukajadi No. 22, Bandung',
                'NO_HP_KARYAWAN' => '081220000006',
                'EMAIL_KARYAWAN' => 'bagas.permana@smkn1contoh.sch.id',
                'PASSWORD_KARYAWAN' => Hash::make('Password@123'),
                'PEND_TERAKHIR_KARYAWAN' => 'S1',
                'PRODI_KARYAWAN' => 'Teknik Informatika',
                'SERTIFIKAT_PENDIDIK' => 'Ya',
                'LINK_FOTO_KARYAWAN' => null,
                'IS_DELETE' => 0,
            ]
        );

        return $nip;
    }

    private function ensureStudent(array $report, int $kodeTa): int
    {
        $existing = DB::table('mst_siswa')
            ->where('NISN_SISWA', $report['nisn'])
            ->value('ID_SISWA_TETAP');

        $payload = [
            'KODE_TA' => $kodeTa,
            'NISN_SISWA' => $report['nisn'],
            'NAMA_SISWA_TETAP' => $report['student'],
            'TGL_LAHIR_SISWA' => '2008-06-15',
            'TEMPAT_LAHIR_SISWA' => 'Yogyakarta',
            'GENDER_SISWA' => $report['gender'],
            'GOLDAR_SISWA' => 'O',
            'NO_HP_SISWA' => '08123000'.substr($report['nisn'], -4),
            'ALAMAT_JALAN_SISWA' => 'Jl. Pelajar No. '.substr($report['nisn'], -2),
            'RT_SISWA' => '001',
            'RW_SISWA' => '002',
            'KELURAHAN_SISWA' => 'Kotabaru',
            'KECAMATAN_SISWA' => 'Gondokusuman',
            'KOTA_KAB_SISWA' => 'Yogyakarta',
            'PROVINSI_SISWA' => 'DI Yogyakarta',
            'KODE_POS_SISWA' => '55224',
            'NIK_SISWA' => '34710000'.substr($report['nisn'], -8),
            'TAHUN_LULUS' => '2026',
            'EMAIL_SISWA' => strtolower(str_replace(' ', '.', $report['student'])).'@siswa.example.test',
            'PASSWORD_SISWA' => Hash::make('Password@123'),
            'NAMA_AYAH_SISWA' => 'Bapak '.$report['student'],
            'NAMA_IBU_SISWA' => 'Ibu '.$report['student'],
            'NAMA_WALI_SISWA' => null,
            'PEKERJAAN_AYAH_SISWA' => 'Wiraswasta',
            'PEKERJAAN_IBU_SISWA' => 'Karyawan',
            'PEKERJAAN_WALI_SISWA' => null,
            'IS_DELETE' => 0,
            'ID_PROG_KEAHLIAN' => null,
        ];

        if ($existing) {
            DB::table('mst_siswa')
                ->where('ID_SISWA_TETAP', $existing)
                ->update($payload);

            return (int) $existing;
        }

        return (int) DB::table('mst_siswa')->insertGetId($payload);
    }

    private function ensureMitra(int $mitraId, int $studentId, array $report): void
    {
        DB::table('mitra_pkl')->updateOrInsert(
            ['ID_MITRA_PKL' => $mitraId],
            [
                'NAMA_MITRA_PKL' => $report['company'],
                'STATUS_MITRA_PKL' => 'Aktif',
                'ALAMAT_MITRA_PKL' => 'Jl. Industri Kreatif No. '.($mitraId - 50000).', Yogyakarta',
                'NO_TELP_MITRA_PKL' => '0274-55'.str_pad((string) ($mitraId - 50000), 4, '0', STR_PAD_LEFT),
                'NO_MOU_PKL' => 'MOU/PKL/'.($mitraId - 50000).'/2026',
                'KUOTA_PKL' => 8,
                'ID_SISWA_TETAP' => $studentId,
            ]
        );
    }
}
