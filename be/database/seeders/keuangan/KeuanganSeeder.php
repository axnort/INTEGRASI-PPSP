<?php

namespace Database\Seeders\keuangan;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KeuanganSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Seed ref_tahun_anggaran
        $ref_tahun_anggaran_data = [
            ['ID_TA_ANGGARAN' => 1, 'IS_CURRENT' => 0, 'DESKRIPSI_TAHUN_ANGGARAN' => 'Tahun Anggaran 2020',],
            ['ID_TA_ANGGARAN' => 2, 'IS_CURRENT' => 0, 'DESKRIPSI_TAHUN_ANGGARAN' => 'Tahun Anggaran 2021',],
            ['ID_TA_ANGGARAN' => 3, 'IS_CURRENT' => 0, 'DESKRIPSI_TAHUN_ANGGARAN' => 'Tahun Anggaran 2022',],
            ['ID_TA_ANGGARAN' => 6, 'IS_CURRENT' => 0, 'DESKRIPSI_TAHUN_ANGGARAN' => 'Tahun Anggaran 2025',],
            ['ID_TA_ANGGARAN' => 7, 'IS_CURRENT' => 1, 'DESKRIPSI_TAHUN_ANGGARAN' => 'Tahun Anggaran 2026',],
            ['ID_TA_ANGGARAN' => 8, 'IS_CURRENT' => 0, 'DESKRIPSI_TAHUN_ANGGARAN' => 'Tahun Anggaran 2027',],
            ['ID_TA_ANGGARAN' => 9, 'IS_CURRENT' => 0, 'DESKRIPSI_TAHUN_ANGGARAN' => 'Tahun Anggaran 2028',],
        ];

        foreach ($ref_tahun_anggaran_data as $item) {
            $updateData = $item;
            unset($updateData['ID_TA_ANGGARAN']);
            DB::table('ref_tahun_anggaran')->updateOrInsert(
                ['ID_TA_ANGGARAN' => $item['ID_TA_ANGGARAN']],
                $updateData
            );
        }

        // Seed ref_metode_pembayaran
        $ref_metode_pembayaran_data = [
            ['ID_METODE_PEMBAYARAN' => 1, 'DESKRIPSI_METODE_PEMBAYARAN' => 'Tunai',],
            ['ID_METODE_PEMBAYARAN' => 2, 'DESKRIPSI_METODE_PEMBAYARAN' => 'BANK',],
        ];

        foreach ($ref_metode_pembayaran_data as $item) {
            $updateData = $item;
            unset($updateData['ID_METODE_PEMBAYARAN']);
            DB::table('ref_metode_pembayaran')->updateOrInsert(
                ['ID_METODE_PEMBAYARAN' => $item['ID_METODE_PEMBAYARAN']],
                $updateData
            );
        }

        // Seed ref_sumber_dana
        $ref_sumber_dana_data = [
            ['ID_REF_DANA' => 1, 'DESKRIPSI_SUMBER_DANA' => 'BOSS',],
            ['ID_REF_DANA' => 2, 'DESKRIPSI_SUMBER_DANA' => 'SPP',],
            ['ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => 'APBN',],
            ['ID_REF_DANA' => 4, 'DESKRIPSI_SUMBER_DANA' => 'Sumbangan',],
            ['ID_REF_DANA' => 5, 'DESKRIPSI_SUMBER_DANA' => 'Caffe',],
            ['ID_REF_DANA' => 6, 'DESKRIPSI_SUMBER_DANA' => 'Tambang',],
            ['ID_REF_DANA' => 7, 'DESKRIPSI_SUMBER_DANA' => 'Toll',],
            ['ID_REF_DANA' => 8, 'DESKRIPSI_SUMBER_DANA' => 'BUS',],
            ['ID_REF_DANA' => 9, 'DESKRIPSI_SUMBER_DANA' => 'Koprasi',],
            ['ID_REF_DANA' => 10, 'REF_ID_REF_DANA' => 1, 'DESKRIPSI_SUMBER_DANA' => 'BOSS 2021',],
            ['ID_REF_DANA' => 11, 'REF_ID_REF_DANA' => 1, 'DESKRIPSI_SUMBER_DANA' => 'BOSS 2022',],
            ['ID_REF_DANA' => 12, 'REF_ID_REF_DANA' => 10, 'DESKRIPSI_SUMBER_DANA' => 'BOSS mei',],
            ['ID_REF_DANA' => 13, 'DESKRIPSI_SUMBER_DANA' => 'Hibah',],
            ['ID_REF_DANA' => 14, 'REF_ID_REF_DANA' => 2, 'DESKRIPSI_SUMBER_DANA' => 'SPP Banu mei 2024',],
            ['ID_REF_DANA' => 101, 'DESKRIPSI_SUMBER_DANA' => 'Parent 1',],
            ['ID_REF_DANA' => 102, 'DESKRIPSI_SUMBER_DANA' => 'Child 1',],
            ['ID_REF_DANA' => 103, 'REF_ID_REF_DANA' => 101, 'DESKRIPSI_SUMBER_DANA' => 'Child 1',],
            ['ID_REF_DANA' => 104, 'REF_ID_REF_DANA' => 14, 'DESKRIPSI_SUMBER_DANA' => 'Laporan Selesai',],
            ['ID_REF_DANA' => 106, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => '1',],
            ['ID_REF_DANA' => 107, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => '2',],
            ['ID_REF_DANA' => 108, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => '3',],
            ['ID_REF_DANA' => 109, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => '4',],
            ['ID_REF_DANA' => 110, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => '23',],
            ['ID_REF_DANA' => 111, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => '24',],
            ['ID_REF_DANA' => 112, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => '25',],
            ['ID_REF_DANA' => 113, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => '26',],
            ['ID_REF_DANA' => 114, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => 'Workshop Keterampilan Dasar',],
            ['ID_REF_DANA' => 115, 'REF_ID_REF_DANA' => 3, 'DESKRIPSI_SUMBER_DANA' => 'Workshop Keterampilan Dasar',],
            ['ID_REF_DANA' => 116, 'REF_ID_REF_DANA' => 4,],
            ['ID_REF_DANA' => 117, 'REF_ID_REF_DANA' => 7,],
            ['ID_REF_DANA' => 118, 'REF_ID_REF_DANA' => 1,],
            ['ID_REF_DANA' => 119,],
        ];

        foreach ($ref_sumber_dana_data as $item) {
            $updateData = $item;
            unset($updateData['ID_REF_DANA']);
            DB::table('ref_sumber_dana')->updateOrInsert(
                ['ID_REF_DANA' => $item['ID_REF_DANA']],
                $updateData
            );
        }

        // Seed ref_jenis_tagihan
        $ref_jenis_tagihan_data = [
            ['ID_JENIS_TAGIHAN' => 1, 'DESKRIPSI_JENIS_TAGIHAN' => 'SPP Bulanan',],
            ['ID_JENIS_TAGIHAN' => 2, 'DESKRIPSI_JENIS_TAGIHAN' => 'Dana Pengembangan Pendidikan (DPP)',],
            ['ID_JENIS_TAGIHAN' => 3, 'DESKRIPSI_JENIS_TAGIHAN' => 'Uang Seragam Sekolah',],
            ['ID_JENIS_TAGIHAN' => 4, 'DESKRIPSI_JENIS_TAGIHAN' => 'Uang Buku & LKS',],
            ['ID_JENIS_TAGIHAN' => 5, 'DESKRIPSI_JENIS_TAGIHAN' => 'Biaya Kegiatan OSIS',],
        ];

        foreach ($ref_jenis_tagihan_data as $item) {
            $updateData = $item;
            unset($updateData['ID_JENIS_TAGIHAN']);
            DB::table('ref_jenis_tagihan')->updateOrInsert(
                ['ID_JENIS_TAGIHAN' => $item['ID_JENIS_TAGIHAN']],
                $updateData
            );
        }

        // Seed ref_jenis_tarif
        $ref_jenis_tarif_data = [
            ['ID_JENIS_TARIF' => 1, 'DESKRIPSI_JENIS_TARIF' => 'Tarif Uang Gedung',],
            ['ID_JENIS_TARIF' => 2, 'DESKRIPSI_JENIS_TARIF' => 'Transportasi Lokal',],
            ['ID_JENIS_TARIF' => 3, 'DESKRIPSI_JENIS_TARIF' => 'Konsumsi & Snack Box',],
            ['ID_JENIS_TARIF' => 4, 'DESKRIPSI_JENIS_TARIF' => 'Alat Tulis Kantor (ATK)',],
            ['ID_JENIS_TARIF' => 5, 'DESKRIPSI_JENIS_TARIF' => 'Pengadaan Aset Elektronik',],
            ['ID_JENIS_TARIF' => 6, 'DESKRIPSI_JENIS_TARIF' => 'Cetak & Fotokopi',],
            ['ID_JENIS_TARIF' => 7, 'DESKRIPSI_JENIS_TARIF' => 'Sewa Peralatan Event',],
            ['ID_JENIS_TARIF' => 8, 'DESKRIPSI_JENIS_TARIF' => 'Jasa Profesi Narsum/Pelatih',],
            ['ID_JENIS_TARIF' => 9, 'DESKRIPSI_JENIS_TARIF' => 'Perawatan & Perbaikan',],
            ['ID_JENIS_TARIF' => 10, 'DESKRIPSI_JENIS_TARIF' => 'Telekomunikasi & Internet',],
        ];

        foreach ($ref_jenis_tarif_data as $item) {
            $updateData = $item;
            unset($updateData['ID_JENIS_TARIF']);
            DB::table('ref_jenis_tarif')->updateOrInsert(
                ['ID_JENIS_TARIF' => $item['ID_JENIS_TARIF']],
                $updateData
            );
        }

        // Seed ref_penerimaan
        $ref_penerimaan_data = [
            ['ID_REF_PENERIMAAN' => 1, 'REF_ID_REF_PENERIMAAN' => 1, 'DESKRIPSI_REF_PENERIMAAN' => 'SPP Kelas 10',],
            ['ID_REF_PENERIMAAN' => 2, 'REF_ID_REF_PENERIMAAN' => 1, 'DESKRIPSI_REF_PENERIMAAN' => 'lion',],
            ['ID_REF_PENERIMAAN' => 3, 'REF_ID_REF_PENERIMAAN' => 2, 'DESKRIPSI_REF_PENERIMAAN' => 'Bantuan Dana BOSNAS',],
            ['ID_REF_PENERIMAAN' => 4, 'DESKRIPSI_REF_PENERIMAAN' => 'Bantuan Dana BOSDA',],
            ['ID_REF_PENERIMAAN' => 5, 'DESKRIPSI_REF_PENERIMAAN' => 'Subsidi Operasional Yayasan',],
            ['ID_REF_PENERIMAAN' => 6, 'DESKRIPSI_REF_PENERIMAAN' => 'Dana Hibah / Donasi Alumni',],
            ['ID_REF_PENERIMAAN' => 7, 'DESKRIPSI_REF_PENERIMAAN' => 'Penerimaan Penjualan Aset Bekas',],
            ['ID_REF_PENERIMAAN' => 8, 'DESKRIPSI_REF_PENERIMAAN' => 'Penerimaan Bagi Hasil Kantin',],
            ['ID_REF_PENERIMAAN' => 9, 'DESKRIPSI_REF_PENERIMAAN' => 'Penerimaan Unit Usaha Koperasi',],
            ['ID_REF_PENERIMAAN' => 10, 'DESKRIPSI_REF_PENERIMAAN' => 'Penerimaan Jasa Bunga Bank',],
            ['ID_REF_PENERIMAAN' => 11, 'REF_ID_REF_PENERIMAAN' => 3, 'DESKRIPSI_REF_PENERIMAAN' => 'Referensi Tambahan',],
            ['ID_REF_PENERIMAAN' => 22, 'DESKRIPSI_REF_PENERIMAAN' => 'ss',],
            ['ID_REF_PENERIMAAN' => 23, 'REF_ID_REF_PENERIMAAN' => 22, 'DESKRIPSI_REF_PENERIMAAN' => 'ssd',],
            ['ID_REF_PENERIMAAN' => 24, 'REF_ID_REF_PENERIMAAN' => 4, 'DESKRIPSI_REF_PENERIMAAN' => 'Kegiatan Terselenggara',],
        ];

        foreach ($ref_penerimaan_data as $item) {
            $updateData = $item;
            unset($updateData['ID_REF_PENERIMAAN']);
            DB::table('ref_penerimaan')->updateOrInsert(
                ['ID_REF_PENERIMAAN' => $item['ID_REF_PENERIMAAN']],
                $updateData
            );
        }

        // Seed ref_pm
        $ref_pm_data = [
            ['ID_REF_PM' => 1, 'NAMA_PM' => 'VISI', 'DESKRIPSI_PM' => 'Relevansi terhadap Visi',],
            ['ID_REF_PM' => 2, 'NAMA_PM' => 'MISI', 'DESKRIPSI_PM' => 'Relevansi terhadap Misi',],
            ['ID_REF_PM' => 3, 'NAMA_PM' => 'NILAI', 'DESKRIPSI_PM' => 'Relevansi terhadap Nilai',],
            ['ID_REF_PM' => 4, 'NAMA_PM' => 'TUJUAN', 'DESKRIPSI_PM' => 'Relevansi terhadap Tujuan',],
            ['ID_REF_PM' => 5, 'REF_ID_REF_PM' => 1, 'NAMA_PM' => 'VISI - MASIH', 'DESKRIPSI_PM' => 'Masih relevan - VISI',],
            ['ID_REF_PM' => 6, 'REF_ID_REF_PM' => 1, 'NAMA_PM' => 'VISI - KURANG', 'DESKRIPSI_PM' => 'Kurang relevan - VISI',],
            ['ID_REF_PM' => 7, 'REF_ID_REF_PM' => 2, 'NAMA_PM' => 'MISI - MASIH', 'DESKRIPSI_PM' => 'Masih relevan - MISI',],
            ['ID_REF_PM' => 8, 'REF_ID_REF_PM' => 2, 'NAMA_PM' => 'MISI - KURANG', 'DESKRIPSI_PM' => 'Kurang relevan - MISI',],
            ['ID_REF_PM' => 9, 'REF_ID_REF_PM' => 3, 'NAMA_PM' => 'NILAI - MASIH', 'DESKRIPSI_PM' => 'Masih relevan - NILAI',],
            ['ID_REF_PM' => 10, 'REF_ID_REF_PM' => 3, 'NAMA_PM' => 'NILAI - KURANG', 'DESKRIPSI_PM' => 'Kurang relevan - NILAI',],
            ['ID_REF_PM' => 11, 'REF_ID_REF_PM' => 4, 'NAMA_PM' => 'TUJUAN - MASIH', 'DESKRIPSI_PM' => 'Masih relevan - TUJUAN',],
            ['ID_REF_PM' => 12, 'REF_ID_REF_PM' => 4, 'NAMA_PM' => 'TUJUAN - KURANG', 'DESKRIPSI_PM' => 'Kurang relevan - TUJUAN',],
            ['ID_REF_PM' => 13, 'NAMA_PM' => 'EFEKTIF', 'DESKRIPSI_PM' => 'Penilaian efektifitas',],
            ['ID_REF_PM' => 14, 'NAMA_PM' => 'EFISIEN', 'DESKRIPSI_PM' => 'Penilaian efisiensi',],
            ['ID_REF_PM' => 15, 'NAMA_PM' => 'USULAN PERUBAHAN', 'DESKRIPSI_PM' => 'Usulan perubahan',],
            ['ID_REF_PM' => 16, 'NAMA_PM' => 'KOREKSI DARI YAYASAN', 'DESKRIPSI_PM' => 'Koreksi dari yayasan',],
            ['ID_REF_PM' => 17, 'NAMA_PM' => 'TANGGAPAN JAWABAN', 'DESKRIPSI_PM' => 'Tanggapan jawaban',],
            ['ID_REF_PM' => 18, 'NAMA_PM' => 'EVALUASI', 'DESKRIPSI_PM' => 'Evaluasi umum',],
            ['ID_REF_PM' => 19, 'NAMA_PM' => 'REKOMENDASI', 'DESKRIPSI_PM' => 'Rekomendasi akhir',],
            ['ID_REF_PM' => 23, 'NAMA_PM' => 'LPJ', 'DESKRIPSI_PM' => 'Kegiatan Terselenggara',],
            ['ID_REF_PM' => 24, 'REF_ID_REF_PM' => 23, 'NAMA_PM' => 'KEGIATAN', 'DESKRIPSI_PM' => 'Kegiatan Terselenggara',],
        ];

        foreach ($ref_pm_data as $item) {
            $updateData = $item;
            unset($updateData['ID_REF_PM']);
            DB::table('ref_pm')->updateOrInsert(
                ['ID_REF_PM' => $item['ID_REF_PM']],
                $updateData
            );
        }

        // Seed ref_ta
        $ref_ta_data = [
            ['KODE_TA' => 1, 'TA' => '2024/2025', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 2, 'TA' => '2025/2026', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 3, 'TA' => '2025/2026', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 4, 'TA' => '2026/2027', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 5, 'TA' => '2026/2027', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 6, 'TA' => '2027/2028', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 7, 'TA' => '2027/2028', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 8, 'TA' => '2021/2022', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 9, 'TA' => '2022/2023', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 10, 'TA' => '2022/2023', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 11, 'TA' => '2023/2024', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 12, 'TA' => '2023/2024', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 13, 'TA' => '2024/2025', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 14, 'TA' => '2024/2025', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 15, 'TA' => '2025/2026', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 1,],
            ['KODE_TA' => 16, 'TA' => '2025/2026', 'SEMESTER' => 'Genap', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 17, 'TA' => '2028/2029', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 18, 'TA' => '2999/3000', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
            ['KODE_TA' => 19, 'TA' => '2029/2030', 'SEMESTER' => 'Ganjil', 'IS_CURRENT' => 0,],
        ];

        foreach ($ref_ta_data as $item) {
            $updateData = $item;
            unset($updateData['KODE_TA']);
            DB::table('ref_ta')->updateOrInsert(
                ['KODE_TA' => $item['KODE_TA']],
                $updateData
            );
        }

        // Seed ref_tan
        $ref_tan_data = [
            ['ID_TAN' => 1, 'TAHUN' => '2020', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2020/2021',],
            ['ID_TAN' => 2, 'TAHUN' => '2021', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2021/2022',],
            ['ID_TAN' => 3, 'TAHUN' => '2022', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2022/2023',],
            ['ID_TAN' => 4, 'TAHUN' => '2023', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2023/2024',],
            ['ID_TAN' => 5, 'TAHUN' => '2024', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2024/2025',],
            ['ID_TAN' => 6, 'TAHUN' => '2025', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2025/2026',],
            ['ID_TAN' => 7, 'TAHUN' => '2026', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2026/2027',],
            ['ID_TAN' => 8, 'TAHUN' => '2027', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2027/2028',],
            ['ID_TAN' => 9, 'TAHUN' => '2028', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2028/2029',],
            ['ID_TAN' => 10, 'TAHUN' => '2029', 'IS_CURRENT' => 0, 'DESKRIPSI_TAN' => 'Tahun Ajaran 2029/2030',],
        ];

        foreach ($ref_tan_data as $item) {
            $updateData = $item;
            unset($updateData['ID_TAN']);
            DB::table('ref_tan')->updateOrInsert(
                ['ID_TAN' => $item['ID_TAN']],
                $updateData
            );
        }

        // Seed ref_tarif
        $ref_tarif_data = [
            ['ID_REF_TARIF' => 2, 'ID_JENIS_TARIF' => 1, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Tarif SPP Bulanan Kelas XI', 'NOMINAL' => 160000, 'TGL_PENETAPAN' => '2026-06-30 00:00:00',],
            ['ID_REF_TARIF' => 3, 'ID_JENIS_TARIF' => 1, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Tarif SPP Bulanan Kelas XII', 'NOMINAL' => 170000, 'TGL_PENETAPAN' => '2026-07-01 00:00:00',],
            ['ID_REF_TARIF' => 4, 'ID_JENIS_TARIF' => 2, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Uang Gedung Siswa Baru Gelombang 1', 'NOMINAL' => 2500000, 'TGL_PENETAPAN' => '2026-07-01 00:00:00',],
            ['ID_REF_TARIF' => 5, 'ID_JENIS_TARIF' => 2, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Uang Gedung Siswa Baru Gelombang 2', 'NOMINAL' => 3000000, 'TGL_PENETAPAN' => '2026-07-01 00:00:00',],
            ['ID_REF_TARIF' => 6, 'ID_JENIS_TARIF' => 3, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Seragam Olahraga dan Batik', 'NOMINAL' => 350000, 'TGL_PENETAPAN' => '2026-07-01 00:00:00',],
            ['ID_REF_TARIF' => 7, 'ID_JENIS_TARIF' => 4, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Kegiatan OSIS dan Ekstrakurikuler', 'NOMINAL' => 500000, 'TGL_PENETAPAN' => '2026-07-01 00:00:00',],
            ['ID_REF_TARIF' => 8, 'ID_JENIS_TARIF' => 5, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Uang Praktikum Laboratorium', 'NOMINAL' => 150000, 'TGL_PENETAPAN' => '2026-07-01 00:00:00',],
            ['ID_REF_TARIF' => 9, 'ID_JENIS_TARIF' => 6, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Uang Ujian Tengah Semester1', 'NOMINAL' => 100000, 'TGL_PENETAPAN' => '2026-07-01 00:00:00',],
            ['ID_REF_TARIF' => 10, 'ID_JENIS_TARIF' => 6, 'ID_TA_ANGGARAN' => 1, 'DESKRIPSI_TARIF' => 'Uang Ujian Akhir Semester', 'NOMINAL' => 1500001, 'TGL_PENETAPAN' => '2026-07-01 00:00:00',],
            ['ID_REF_TARIF' => 14, 'ID_JENIS_TARIF' => 10, 'ID_TA_ANGGARAN' => 8, 'DESKRIPSI_TARIF' => '111', 'NOMINAL' => 123456, 'TGL_PENETAPAN' => '2026-04-29 00:00:00',],
            ['ID_REF_TARIF' => 16, 'ID_JENIS_TARIF' => 9, 'ID_TA_ANGGARAN' => 9, 'DESKRIPSI_TARIF' => 'aaaa', 'NOMINAL' => 2, 'TGL_PENETAPAN' => '2026-04-20 07:00:00',],
            ['ID_REF_TARIF' => 17, 'ID_JENIS_TARIF' => 10, 'ID_TA_ANGGARAN' => 8, 'DESKRIPSI_TARIF' => 'aa', 'NOMINAL' => 222222, 'TGL_PENETAPAN' => '2026-05-08 00:00:00',],
            ['ID_REF_TARIF' => 18, 'ID_JENIS_TARIF' => 2, 'ID_TA_ANGGARAN' => 8, 'NOMINAL' => 500000, 'TGL_PENETAPAN' => '2026-05-22 00:00:00',],
            ['ID_REF_TARIF' => 19, 'ID_JENIS_TARIF' => 3, 'ID_TA_ANGGARAN' => 8, 'DESKRIPSI_TARIF' => 'Konsumsi Natal 2027', 'NOMINAL' => 1000000, 'TGL_PENETAPAN' => '2026-05-22 00:00:00',],
            ['ID_REF_TARIF' => 20, 'ID_JENIS_TARIF' => 7, 'ID_TA_ANGGARAN' => 8, 'DESKRIPSI_TARIF' => 'Panggung', 'NOMINAL' => 1000000, 'TGL_PENETAPAN' => '2026-05-22 00:00:00',],
            ['ID_REF_TARIF' => 21, 'ID_JENIS_TARIF' => 2, 'ID_TA_ANGGARAN' => 8, 'DESKRIPSI_TARIF' => 'Bis', 'NOMINAL' => 500000, 'TGL_PENETAPAN' => '2026-05-22 00:00:00',],
        ];

        foreach ($ref_tarif_data as $item) {
            $updateData = $item;
            unset($updateData['ID_REF_TARIF']);
            DB::table('ref_tarif')->updateOrInsert(
                ['ID_REF_TARIF' => $item['ID_REF_TARIF']],
                $updateData
            );
        }

        // Seed mst_coa
        $mst_coa_data = [
            ['ID_MASTER_COA' => 1, 'KODE_COA' => 'I', 'DESKRIPSI_COA' => 'Meningkatkan lulusan yang kompeten, berjiwa entrepreneur, mandiri dan berkarakter kebopkrian.', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 2, 'MST_ID_MASTER_COA' => 1, 'KODE_COA' => 'I.1', 'DESKRIPSI_COA' => '70 % lulusan dapat mengimplemasikan nilai-nilai Kebopkrian.', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 3, 'MST_ID_MASTER_COA' => 1, 'KODE_COA' => 'I.2', 'DESKRIPSI_COA' => '25% peserta didik memiliki jiwa entrepreneur,yang bercirikan kebopkrian', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 4, 'MST_ID_MASTER_COA' => 3, 'KODE_COA' => 'I.2.4', 'DESKRIPSI_COA' => '80%  lulusan kompeten , dapat diterima di industri /dunia kerja dan memiliki karakter kebopkrian', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 5, 'KODE_COA' => 'II', 'DESKRIPSI_COA' => 'Meningkatkan Kualitas SDM.', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 6, 'MST_ID_MASTER_COA' => 5, 'KODE_COA' => 'II.1', 'DESKRIPSI_COA' => 'Memiliki guru berpendidikan S1 sebanyak 90%', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 7, 'MST_ID_MASTER_COA' => 5, 'KODE_COA' => 'II.2', 'DESKRIPSI_COA' => 'Memiliki guru produktif bersertifikat kompetensi di bidang keahlian masing- masing, ', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 8, 'MST_ID_MASTER_COA' => 5, 'KODE_COA' => 'II.3', 'DESKRIPSI_COA' => 'Memiliki guru bersertifikat pengajar berkebutuhan khusus sebanyak 20% untuk', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 9, 'KODE_COA' => 'III', 'DESKRIPSI_COA' => 'Mewujudkan Tata Kelola  yang Berkualitas.', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 10, 'MST_ID_MASTER_COA' => 9, 'KODE_COA' => 'III.1', 'DESKRIPSI_COA' => 'Memiliki  panduan  tata  Kelola  yang berkualitas transparan dan akuntabel', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 11, 'MST_ID_MASTER_COA' => 9, 'KODE_COA' => 'III.2', 'DESKRIPSI_COA' => 'Meningkatkan kualitas Sarana dan Prasarana sebanyak 95% sesuai standar industri ramah inklusi', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 12, 'KODE_COA' => 'IV', 'DESKRIPSI_COA' => 'Mewujudkan sekolah yang mampu berkompetisi di era global', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 13, 'MST_ID_MASTER_COA' => 12, 'KODE_COA' => 'IV.1', 'DESKRIPSI_COA' => 'Meningkatkan kerjasama dengan DUDIKA setingkat internasional 20%', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 14, 'MST_ID_MASTER_COA' => 13, 'KODE_COA' => 'IV.2', 'DESKRIPSI_COA' => 'Meningkatakan kompetensi siswa dalam berbahasa asing 40%', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 15, 'MST_ID_MASTER_COA' => 5, 'KODE_COA' => 'II.1.1', 'DESKRIPSI_COA' => 'BIDANG KELULUSAN', 'IS_DELETE' => 1,],
            ['ID_MASTER_COA' => 16, 'MST_ID_MASTER_COA' => 3, 'KODE_COA' => 'I.2.2', 'DESKRIPSI_COA' => 'BIDANG KEKURIKULUMAN', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 17, 'MST_ID_MASTER_COA' => 3, 'KODE_COA' => 'I.2.3', 'DESKRIPSI_COA' => 'BIDANG PROSES PEMBELAJARAN', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 18, 'MST_ID_MASTER_COA' => 13, 'KODE_COA' => 'IV.1.4', 'DESKRIPSI_COA' => 'BIDANG PENGELOLAAN', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 19, 'MST_ID_MASTER_COA' => 14, 'KODE_COA' => 'IV.2.5', 'DESKRIPSI_COA' => 'BIDANG KEUANGAN', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 20, 'KODE_COA' => 'V', 'DESKRIPSI_COA' => 'Kas', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 21, 'MST_ID_MASTER_COA' => 20, 'KODE_COA' => 'V.5', 'DESKRIPSI_COA' => 'Kas Tunai', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 22, 'MST_ID_MASTER_COA' => 20, 'KODE_COA' => 'V.4', 'DESKRIPSI_COA' => 'Kas Bank', 'IS_DELETE' => 1,],
            ['ID_MASTER_COA' => 23, 'MST_ID_MASTER_COA' => 20, 'KODE_COA' => 'V.5', 'DESKRIPSI_COA' => 'Kas Kecil', 'IS_DELETE' => 1,],
            ['ID_MASTER_COA' => 24, 'KODE_COA' => 'VI', 'DESKRIPSI_COA' => 'BOSDA', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 25, 'MST_ID_MASTER_COA' => 24, 'KODE_COA' => 'VI.1', 'DESKRIPSI_COA' => 'BOSDA PUSAT', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 26, 'MST_ID_MASTER_COA' => 25, 'KODE_COA' => 'VI.1.1', 'DESKRIPSI_COA' => 'Untuk siswa', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 27, 'MST_ID_MASTER_COA' => 25, 'KODE_COA' => 'VI.1.2', 'DESKRIPSI_COA' => 'Untuk guru', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 28, 'MST_ID_MASTER_COA' => 24, 'KODE_COA' => 'VI.2', 'DESKRIPSI_COA' => 'BOSDA DAERAH', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 29, 'MST_ID_MASTER_COA' => 28, 'KODE_COA' => 'VI.2.1', 'DESKRIPSI_COA' => 'Untuk siswa 2', 'IS_DELETE' => 0,],
            ['ID_MASTER_COA' => 43, 'MST_ID_MASTER_COA' => 20, 'KODE_COA' => 'V.2', 'DESKRIPSI_COA' => 'ini kas baru', 'IS_DELETE' => 0,],
        ];

        foreach ($mst_coa_data as $item) {
            $updateData = $item;
            unset($updateData['ID_MASTER_COA']);
            DB::table('mst_coa')->updateOrInsert(
                ['ID_MASTER_COA' => $item['ID_MASTER_COA']],
                $updateData
            );
        }

        // Seed mst_kegiatan
        $mst_kegiatan_data = [
            ['ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'BIDANG KELULUSAN', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 2, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Mengikuti Perayaan Natal Yayasan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 3, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'pingggg', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 4, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Mengikuti Ujian Tengah Semester', 'IS_DELETE' => 1,],
            ['ID_KEGIATAN' => 5, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Mengikuti Perayaan Paskah Yayasan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 6, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Wisuda Kelas XII', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 7, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Mahakosta', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 8, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Pelaksanaan Pepenkris yang dipandu oleh siswa', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 9, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Perayaan HUT SMK Bopkri 2 Yogyakarta', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 10, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Melaksankan LDK (Latihan Dasar Kepemimpinan)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 11, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Menyeleggarakan Perayaan Natal Sekolah', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 12, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Renungan Pagi', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 13, 'MST_ID_KEGIATAN' => 1, 'DESKRIPSI_KEGIATAN' => 'Ibadah Awal Bulan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 14, 'DESKRIPSI_KEGIATAN' => 'BIDANG KEKURIKULUMAN', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 15, 'MST_ID_KEGIATAN' => 14, 'DESKRIPSI_KEGIATAN' => 'Sinkronisasi Kurikulum', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'BIDANG PROSES PEMBELAJARAN', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 17, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Melaksanakan  Field Trip', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 18, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Melaksankan Verifikasi Alat kuliner dan Perhotelan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 19, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Melakukan General Cleaning', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 20, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Bahasa Mandarin', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 21, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Kunjungan Industri', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 22, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan proses dialog antar guru dan Siswa secara terbuka Aspiration Day', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 23, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Dance', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 24, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti Lomba Kompetensi Siswa (LKS )', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 25, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Asesmen Diagnostik', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 26, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'MPLS', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 27, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Perayaan HUT RI  17 Agustus', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 28, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Making Bed Competition', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 29, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Solo Vocal', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 30, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan, Kegiatan Osis - Pemilihan -Pelantikan-', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 31, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Table Manner', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 32, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Fashion Show', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 33, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Bulu Tangkis', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 34, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Pidato Bahasa Inggris', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 35, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Tari Tradisional', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 36, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Melukis Totebag', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 37, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Membuat Tray', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 38, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Lumbung Mataram ( Boga Sari)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 39, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Stipram Competition', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 40, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Cita Rasa Prancis', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 41, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Taekwondo', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 42, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Membuat Sibori', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 43, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Gerakan Literasi', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 44, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menghadirkan Praktisi Guru Tamu', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 45, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Melaksanakan PKL Siswa', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 46, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Proses Pembelajaran (KBM Diferensiasi)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 47, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Extra Barista', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 48, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Ekstra Pramuka', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 49, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Ekstra Bulutangkis', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 50, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelengarakan Ekstra Futsal', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 51, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Ekstra Taekwondo', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 52, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Ekstra Tari', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 53, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Ekstra Kecantikan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 54, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Ekstra Batik', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 55, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Ekstra Paduan Suara', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 56, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti Kegiatan external Osis', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 57, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Melaksanakan Piket Front Office & HK Siswa', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 58, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Mengikuti LOMBA : Kewirausahaan Momenku Siap Berkemas', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 59, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarkan Proses Belajar di Coffeeshop', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 60, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Tefa (teaching factory) KULINER', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 61, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Tefa (teaching factory) PERHOTELAN', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 62, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Penyediaan Gas Elpiji untuk Proses Pembelajaran Praktek', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 63, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Meragakan buku (sesuai kebutuhan, sebulan sekali)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 64, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Sirkulasi (buku peminjaman) setiap hari', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 65, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Menjalankan gerakan Rabu Menabung', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 66, 'MST_ID_KEGIATAN' => 16, 'DESKRIPSI_KEGIATAN' => 'Pembekalan persiapan ujian bagi siswa kelas XII', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 67, 'DESKRIPSI_KEGIATAN' => 'BIDANG PENILAIAN', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 68, 'MST_ID_KEGIATAN' => 67, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan UKK 3 Jurusan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 69, 'MST_ID_KEGIATAN' => 67, 'DESKRIPSI_KEGIATAN' => 'Melaksanakan TKA', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 70, 'MST_ID_KEGIATAN' => 67, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Ujian Sekolah', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 71, 'MST_ID_KEGIATAN' => 67, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Pembagian Hasil Belajar Siswa', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 72, 'MST_ID_KEGIATAN' => 67, 'DESKRIPSI_KEGIATAN' => 'Melaksanakan ANBK', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 73, 'MST_ID_KEGIATAN' => 67, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan ASTS dan ASAS (Semester 1 dan Semester 2)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'BIDANG SDM', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 75, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Peningkatan Kompetensi  kepala sekolah MKKS', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 76, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan Workshop (Peningkatan Kompetensi Guru)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 77, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Uji kompetensi Guru (LSP)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 78, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Diklat Guru Pendamping Khusus', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 79, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Melaksanakan In House Training (Peningkatan Kompetensi Guru)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 80, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Magang Guru produktif', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 81, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Pemberian Reward guru dan karyawan teladan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 82, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Peningkatan Kompetensi Guru dan Karyawan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 83, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Mengikuti MGMP guru Mapel dan Produktif', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 84, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Peningkatan Kompetensi kepala sekolah FKKSS', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 85, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Mengikuti Jaminan BPJS Ketenagakerjaan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 86, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Peningkatan kesejahteraan guru dan karyawan dengan Kenaikan Honor Guru dan tendik 2%', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 87, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Pemberian Kue ulang tahun guru dan karyawan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 88, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Pemberian Tali Asih (Sakit, Kedukaan, Kebahagiaan/suka cita)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 89, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Pemberian Transport  dan kontribusi guru dan karyawan tugas luar', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 90, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Mengikuti Workshop LP3S', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 91, 'MST_ID_KEGIATAN' => 74, 'DESKRIPSI_KEGIATAN' => 'Mengikuti Workshop Yayasan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'BIDANG PENGELOLAAN', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 93, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Melaksanakan Open House 3 Jurusan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 94, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Branding Sekolah FUN COOKING CLASS Untuk Siswa-Siswa SMP', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 95, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Sosialisasi Program sekolah kepada orang tua', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 96, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Rapat koordinasi Komite sekolah', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 97, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Penyusunan RKT', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 98, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Penyusunan RKAS', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 99, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Supervisi Manajemen', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 100, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'PKG (Penilaian Kinerja Guru)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 101, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Evaluasi Manajemen', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 102, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Pengelolaan Sosial Media', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 103, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Pembuatan poster/banner/spanduk  kegiatan sekolah dan hari besar', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 104, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Morning Briefing', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 105, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Reguler Meeting Setiap Akhir Bulan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 106, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Komunitas Belajar ( Kombel Sekolah)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 107, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring Yayasan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 108, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring Dapodik', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 109, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring Adem Papua', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 110, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring Pendidikan Berbasis Budaya (PBB)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 111, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Melaksankan Tracer Study', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 112, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Menyelenggarakan PPDB', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 113, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Koordinasi PPDB berkala setiap bulan (Minggu ke 3)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 114, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring Jurnal Harian Guru di akhir minggu ( setiap Jumat)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 115, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring Jurnal Harian Karyawan diakhir minggu ( setiap jumat)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 116, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring  Team Manajemen setiap akhir minggu ( setiap Jumat)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 117, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring EKM  Setiap Minggu ( Evaluasi Kinerja Mandiri)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 118, 'MST_ID_KEGIATAN' => 92, 'DESKRIPSI_KEGIATAN' => 'Monitoring Program Sekolah sesuai RKT ( Setiap Minggu ke 4)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'BIDANG PEMBIAYAAN', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 120, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Iuran angkutan sampah', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 121, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Iuran siswa (LP3S)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 122, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Iuran FKKSS (Forum Kelompok Kerja Sekolah Swasta)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 123, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Perbaikan 10 Komputer', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 124, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'RAM', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 125, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'perpanjangan HGB', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 126, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya Cadangan 3%', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 127, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Pembayaran Honor Pendidik & tenaga Kependidikan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 128, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Investasi Sekolah (Pembayaran DPP)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 129, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya tagihan  (koran KR)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 130, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya  Air PDAM', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 131, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Pembayaran Telpon', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 132, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya Listrik', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 133, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Sewa Parkir Asrama', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 134, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya Perlengkapan Sarana Kantor dengan sistem sewa', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 135, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya penyediaan meterai', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 136, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya Air Mineral Galon untuk  Guru Karyawan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 137, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya Konsumsi guru dan karyawan ( makan Siang)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 138, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya Air Mineral Kemasan untuk Minum tamu', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 139, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya ATK untuk mendukung proses Pembelajaran', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 140, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya obat-obtan untuk UKS', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 141, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya  bahan dan alat kebersihan sekolah', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 142, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Iuran retribusi sampah', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 143, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Biaya Langganan Internet', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 144, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Iuran BKS', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 145, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Iuran Dapodik', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 146, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Pembelian Undangan (Paskah & Natal)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 147, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Tunjangan Hari Raya Natal', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 148, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'DAU (Dana Antar Unit)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 149, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Penyusunan Draf Remunerasi', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 150, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Iuran Bursa Kerja Khusus(BKK)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 151, 'MST_ID_KEGIATAN' => 119, 'DESKRIPSI_KEGIATAN' => 'Langganan Website', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'BIDANG SARPRAS', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 153, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan jalur evakuasi dan stiker yang jelas dan terarah', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 154, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan lampu darurat bencana untuk siswa inklusi', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 155, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan tas darurat di kelas dan ruang guru', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 156, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Inventaris (per 6 bulan)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 157, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Perawatan Alat Musik Sekolah', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 158, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan Mic Klip on', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 159, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan kamera', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 160, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan Stand Mic', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 161, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan AC Meeting Room', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 162, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan Meja & Kursi Meeting Room', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 163, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan Projector + LCD Meeting Room + Kabel HDMI', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 164, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan Loker tas siswa praktek', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 165, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Renovasi toilet siswa', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 166, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Renovasi toilet guru dan karyawan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 167, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaan Backdrop Lobby  & Meeting Room', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 168, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Perbaikan saluran air', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 169, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengecatan Lapangan sekolah, gawang, papan ring basket', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 170, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Pengadaaan 1 set Alat Multimedia untuk Promosi sekolah ( Tripod, lighting, Stabilizer)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 171, 'MST_ID_KEGIATAN' => 152, 'DESKRIPSI_KEGIATAN' => 'Perbaikan Mini Hotel ( Plafon, Backdrop, Wall Molding)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'BIDANG PENGELOLAAN', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 173, 'MST_ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'Career Day', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 174, 'MST_ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'MOU dengan LPK Kapal pesiar', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 175, 'MST_ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'MOU dengan LPK Jepang', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 176, 'MST_ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'MOU dengan Wisata Bahari', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 177, 'MST_ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'MOU dengan 10 Hotel Bintang 4 dan 5', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 178, 'MST_ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'MOU dengan lembaga Bahasa Mandarin', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 179, 'MST_ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'MOU dengan lembaga Bahasa Jerman', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 180, 'MST_ID_KEGIATAN' => 172, 'DESKRIPSI_KEGIATAN' => 'MOU dengan IFI (Institue France Indonesia)', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 186, 'DESKRIPSI_KEGIATAN' => 'Rapat bulanan', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 187, 'MST_ID_KEGIATAN' => 186, 'DESKRIPSI_KEGIATAN' => 's', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 188, 'MST_ID_KEGIATAN' => 91, 'DESKRIPSI_KEGIATAN' => 'Workshop Penggunaan ChatGPT untuk membangun website dengan cepat', 'IS_DELETE' => 0,],
            ['ID_KEGIATAN' => 189, 'DESKRIPSI_KEGIATAN' => 'BIDANG KEKUATAN', 'IS_DELETE' => 1,],
            ['ID_KEGIATAN' => 190, 'MST_ID_KEGIATAN' => 189, 'DESKRIPSI_KEGIATAN' => 'KEUATAN 1', 'IS_DELETE' => 1,],
        ];

        foreach ($mst_kegiatan_data as $item) {
            $updateData = $item;
            unset($updateData['ID_KEGIATAN']);
            DB::table('mst_kegiatan')->updateOrInsert(
                ['ID_KEGIATAN' => $item['ID_KEGIATAN']],
                $updateData
            );
        }

        // Seed mst_program_kerja
        $mst_program_kerja_data = [
            ['ID_PROGRAM_KERJA' => 1, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 4, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 56779490, 'INDIKATOR' => '70% lulusan kompeten', 'SASARAN' => 'Siswa Kelas XII', 'WAKTU_AWAL' => '2026-01-01 00:00:00', 'WAKTU_AKHIR' => '2026-12-31 00:00:00', 'KELUARAN_PROGKER' => 'Lulusan berkarakter kebopkrian', 'PROGRAM_KERJA' => '1. BIDANG KELULUSAN', 'NIP_PENANGGUNG_JAWAB' => '11223', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 2, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 4, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 3755000, 'INDIKATOR' => 'Kurikulum 100% tervalidasi', 'SASARAN' => 'Guru & Siswa', 'WAKTU_AWAL' => '2026-01-01 00:00:00', 'WAKTU_AKHIR' => '2026-12-31 00:00:00', 'KELUARAN_PROGKER' => 'Kurikulum terstandarisasi', 'PROGRAM_KERJA' => '2. BIDANG KEKURIKULUMAN', 'NIP_PENANGGUNG_JAWAB' => '22334', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 3, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 4, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 458726050, 'INDIKATOR' => '90% Guru inovatif', 'SASARAN' => 'Guru Pengajar', 'WAKTU_AWAL' => '2026-01-01 00:00:00', 'WAKTU_AKHIR' => '2026-12-31 00:00:00', 'KELUARAN_PROGKER' => 'Pembelajaran inovatif', 'PROGRAM_KERJA' => '3. BIDANG PROSES PEMBELAJARAN', 'NIP_PENANGGUNG_JAWAB' => '22334', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 4, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 1, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 45647200, 'INDIKATOR' => 'Manajemen MBS 100%', 'SASARAN' => 'Staff Manajemen', 'WAKTU_AWAL' => '2026-01-01 00:00:00', 'WAKTU_AKHIR' => '2026-12-31 00:00:00', 'KELUARAN_PROGKER' => 'Manajemen transparan', 'PROGRAM_KERJA' => '4. BIDANG PENGELOLAAN', 'NIP_PENANGGUNG_JAWAB' => '12345', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 7, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 3, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 265154200, 'INDIKATOR' => 'Keuangan 100% akuntabel', 'SASARAN' => 'Tim Keuangan', 'WAKTU_AWAL' => '2026-01-01 00:00:00', 'WAKTU_AKHIR' => '2026-12-31 00:00:00', 'KELUARAN_PROGKER' => 'Keuangan transparan', 'PROGRAM_KERJA' => '7. BIDANG PEMBIAYAAN', 'NIP_PENANGGUNG_JAWAB' => '67890', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 8, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 4, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 60600000, 'INDIKATOR' => 'Sistem Ujian 100% CBT', 'SASARAN' => 'Siswa Kelas X-XII', 'WAKTU_AWAL' => '2026-01-01 00:00:00', 'WAKTU_AKHIR' => '2026-12-31 00:00:00', 'KELUARAN_PROGKER' => 'Ujian terkomputerisasi', 'PROGRAM_KERJA' => '8. BIDANG PENILAIAN', 'NIP_PENANGGUNG_JAWAB' => '11223', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 12, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 4, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 95000000, 'INDIKATOR' => 'Investasi sekolah dari DPP sudah direvisi', 'SASARAN' => 'Tim Keuangan Revisi', 'WAKTU_AWAL' => '2026-01-01 00:00:00', 'WAKTU_AKHIR' => '2026-12-31 00:00:00', 'KELUARAN_PROGKER' => 'Fasilitas investasi diperbarui', 'PROGRAM_KERJA' => 'Investasi Sekolah (DPP) Revisi', 'NIP_PENANGGUNG_JAWAB' => '67890', 'IS_DELETE' => 1,],
            ['ID_PROGRAM_KERJA' => 14, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 4, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 30000000, 'INDIKATOR' => 'Penyelenggaraan UKK 3 Jurusan', 'SASARAN' => 'Siswa Kelas XII', 'WAKTU_AWAL' => '2026-02-01 00:00:00', 'WAKTU_AKHIR' => '2026-02-28 00:00:00', 'KELUARAN_PROGKER' => 'Siswa kompeten', 'PROGRAM_KERJA' => 'Uji Kompetensi Keahlian', 'NIP_PENANGGUNG_JAWAB' => '11223', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 16, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 4, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 150000, 'INDIKATOR' => 'Pembekalan ujian kelas XII', 'SASARAN' => 'Siswa Kelas XII', 'WAKTU_AWAL' => '2026-08-31 00:00:00', 'WAKTU_AKHIR' => '2026-09-29 00:00:00', 'KELUARAN_PROGKER' => 'Siswa siap ujian', 'PROGRAM_KERJA' => 'Pembekalan Ujian', 'NIP_PENANGGUNG_JAWAB' => '22334', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 101, 'ID_TA_ANGGARAN' => 1, 'ID_UNIT' => 1, 'ID_TAN' => 5, 'ID_MASTER_COA' => 1, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 750000007, 'INDIKATOR' => 'Indikator Updated', 'SASARAN' => 'Sasaran Updated', 'WAKTU_AWAL' => '2026-01-01 00:00:00', 'WAKTU_AKHIR' => '2026-12-31 00:00:00', 'KELUARAN_PROGKER' => 'Keluaran Contoh', 'PROGRAM_KERJA' => 'Program Kerja Updated', 'NIP_PENANGGUNG_JAWAB' => '12345', 'NIP_VALIDATOR_PROGKER' => '12345', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 102, 'ID_TA_ANGGARAN' => 7, 'ID_UNIT' => 2, 'ID_TAN' => 2, 'ID_MASTER_COA' => 5, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 13000000, 'INDIKATOR' => 'Sistem Terupdate', 'SASARAN' => 'Sistem Terupdate', 'WAKTU_AWAL' => '2026-12-12 00:00:00', 'WAKTU_AKHIR' => '2026-12-12 00:00:00', 'KELUARAN_PROGKER' => 'Sistem Terupdate', 'PROGRAM_KERJA' => 'Pembaruan Sistem Aplikasi', 'NIP_PENANGGUNG_JAWAB' => '12345', 'IS_DELETE' => 1,],
            ['ID_PROGRAM_KERJA' => 103, 'ID_TA_ANGGARAN' => 8, 'ID_UNIT' => 1, 'ID_TAN' => 2, 'ID_MASTER_COA' => 9, 'ID_KEGIATAN' => 14, 'TOTAL_PROGKER' => 12000000, 'INDIKATOR' => 'Jaringan Tersedia', 'SASARAN' => 'Jaringan Tersedia', 'WAKTU_AWAL' => '2026-12-12 00:00:00', 'WAKTU_AKHIR' => '2026-12-12 00:00:00', 'KELUARAN_PROGKER' => 'Jaringan Tersedia', 'PROGRAM_KERJA' => 'Pemasangan Jaringan Internet', 'NIP_PENANGGUNG_JAWAB' => '99999', 'IS_DELETE' => 1,],
            ['ID_PROGRAM_KERJA' => 104, 'ID_TA_ANGGARAN' => 1, 'ID_UNIT' => 1, 'ID_TAN' => 6, 'ID_MASTER_COA' => 1, 'ID_KEGIATAN' => 1, 'TOTAL_PROGKER' => 1000000, 'INDIKATOR' => 'Evaluasi Terlaksana', 'SASARAN' => 'Tenaga Pendidik', 'WAKTU_AWAL' => '2026-05-01 00:00:00', 'WAKTU_AKHIR' => '2026-05-31 00:00:00', 'KELUARAN_PROGKER' => 'Laporan Evaluasi', 'PROGRAM_KERJA' => 'Evaluasi Kinerja Pendidik', 'NIP_PENANGGUNG_JAWAB' => '12345', 'IS_DELETE' => 1,],
            ['ID_PROGRAM_KERJA' => 105, 'ID_TA_ANGGARAN' => 8, 'ID_UNIT' => 2, 'ID_TAN' => 7, 'ID_MASTER_COA' => 2, 'ID_KEGIATAN' => 16, 'TOTAL_PROGKER' => 222222, 'INDIKATOR' => '100% Tercapai', 'SASARAN' => 'Siswa Kelas X', 'WAKTU_AWAL' => '2026-05-04 00:00:00', 'WAKTU_AKHIR' => '2026-05-08 00:00:00', 'KELUARAN_PROGKER' => 'Laporan Kegiatan', 'PROGRAM_KERJA' => 'Pelatihan Kepemimpinan Dasar', 'NIP_PENANGGUNG_JAWAB' => '44556', 'NIP_VALIDATOR_PROGKER' => '12345', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 106, 'ID_TA_ANGGARAN' => 9, 'ID_UNIT' => 2, 'ID_TAN' => 7, 'ID_MASTER_COA' => 12, 'ID_KEGIATAN' => 8, 'TOTAL_PROGKER' => 2222, 'INDIKATOR' => 'Siswa Memahami Materi', 'SASARAN' => 'Siswa Kelas XI', 'WAKTU_AWAL' => '2026-05-04 00:00:00', 'WAKTU_AKHIR' => '2026-05-28 00:00:00', 'KELUARAN_PROGKER' => 'Sertifikat Siswa', 'PROGRAM_KERJA' => 'Workshop Keterampilan Dasar', 'NIP_PENANGGUNG_JAWAB' => '22334', 'NIP_VALIDATOR_PROGKER' => '22334', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 107, 'ID_TA_ANGGARAN' => 8, 'ID_UNIT' => 2, 'ID_TAN' => 6, 'ID_MASTER_COA' => 8, 'ID_KEGIATAN' => 17, 'TOTAL_PROGKER' => 22222, 'INDIKATOR' => 'Fasilitas Memadai', 'SASARAN' => 'Lab Bahasa', 'WAKTU_AWAL' => '2026-05-07 00:00:00', 'WAKTU_AKHIR' => '2026-05-22 00:00:00', 'KELUARAN_PROGKER' => 'Ruang Lab Siap Pakai', 'PROGRAM_KERJA' => 'Renovasi Lab Bahasa', 'NIP_PENANGGUNG_JAWAB' => '12345', 'NIP_VALIDATOR_PROGKER' => '12345', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 108, 'ID_TA_ANGGARAN' => 9, 'ID_UNIT' => 2, 'ID_TAN' => 5, 'ID_MASTER_COA' => 12, 'ID_KEGIATAN' => 103, 'TOTAL_PROGKER' => 500000, 'INDIKATOR' => 'Banner Terpasang 100%', 'SASARAN' => 'Area Sekolah', 'WAKTU_AWAL' => '2026-05-06 00:00:00', 'WAKTU_AKHIR' => '2026-05-07 00:00:00', 'KELUARAN_PROGKER' => 'Dokumentasi Banner', 'PROGRAM_KERJA' => 'Pemasangan Banner Sekolah', 'NIP_PENANGGUNG_JAWAB' => '12345', 'NIP_VALIDATOR_PROGKER' => '12345', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 109, 'ID_TA_ANGGARAN' => 8, 'ID_UNIT' => 2, 'ID_TAN' => 5, 'ID_MASTER_COA' => 5, 'ID_KEGIATAN' => 9, 'TOTAL_PROGKER' => 100000, 'INDIKATOR' => 'Acara Berjalan Lancar', 'SASARAN' => 'Kegiatan Terselenggara', 'WAKTU_AWAL' => '2026-05-04 00:00:00', 'WAKTU_AKHIR' => '2026-05-12 00:00:00', 'KELUARAN_PROGKER' => 'Kegiatan Terselenggara', 'PROGRAM_KERJA' => 'Perayaan HUT Sekolah', 'NIP_PENANGGUNG_JAWAB' => '12345', 'IS_DELETE' => 1,],
            ['ID_PROGRAM_KERJA' => 110, 'ID_TA_ANGGARAN' => 9, 'ID_UNIT' => 2, 'ID_TAN' => 7, 'ID_MASTER_COA' => 8, 'ID_KEGIATAN' => 168, 'TOTAL_PROGKER' => 1000000, 'INDIKATOR' => 'Pencairan Dana 100%', 'SASARAN' => 'Pencairan Dana 100%', 'WAKTU_AWAL' => '2026-05-14 00:00:00', 'WAKTU_AKHIR' => '2026-05-14 00:00:00', 'KELUARAN_PROGKER' => 'Bukti Pencairan', 'PROGRAM_KERJA' => 'Pencairan Dana Operasional', 'NIP_PENANGGUNG_JAWAB' => '22334', 'NIP_VALIDATOR_PROGKER' => '12345', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 119, 'ID_TA_ANGGARAN' => 8, 'ID_UNIT' => 2, 'ID_TAN' => 6, 'ID_MASTER_COA' => 2, 'ID_KEGIATAN' => 88, 'TOTAL_PROGKER' => 1000000, 'INDIKATOR' => 'Perayaan Selesai', 'SASARAN' => 'Seluruh Siswa', 'WAKTU_AWAL' => '2027-09-22 00:00:00', 'WAKTU_AKHIR' => '2027-09-24 00:00:00', 'KELUARAN_PROGKER' => 'Sertifikat Juara', 'PROGRAM_KERJA' => 'Rekoleksi Kelas 11', 'NIP_PENANGGUNG_JAWAB' => '11223', 'NIP_VALIDATOR_PROGKER' => '12345', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 120, 'ID_TA_ANGGARAN' => 8, 'ID_UNIT' => 3, 'ID_TAN' => 6, 'ID_MASTER_COA' => 3, 'ID_KEGIATAN' => 9, 'TOTAL_PROGKER' => 1000000, 'INDIKATOR' => '100% Warga Terlibat', 'SASARAN' => 'Test', 'WAKTU_AWAL' => '2027-08-23 00:00:00', 'WAKTU_AKHIR' => '2027-08-24 00:00:00', 'KELUARAN_PROGKER' => 'Kegiatan Terselenggara', 'PROGRAM_KERJA' => 'HUT BOPKRI 2', 'NIP_PENANGGUNG_JAWAB' => '22334', 'IS_DELETE' => 0,],
            ['ID_PROGRAM_KERJA' => 122, 'ID_TA_ANGGARAN' => 8, 'ID_UNIT' => 1, 'ID_TAN' => 6, 'ID_MASTER_COA' => 5, 'ID_KEGIATAN' => 10, 'TOTAL_PROGKER' => 1500000, 'INDIKATOR' => 'Kegiatan Terselenggara', 'SASARAN' => 'Kegiatan Terselenggara', 'WAKTU_AWAL' => '2027-08-31 00:00:00', 'WAKTU_AKHIR' => '2027-09-01 00:00:00', 'KELUARAN_PROGKER' => 'Kegiatan Terselenggara', 'PROGRAM_KERJA' => 'LDK Guru', 'NIP_PENANGGUNG_JAWAB' => '22334', 'IS_DELETE' => 0,],
        ];

        foreach ($mst_program_kerja_data as $item) {
            $updateData = $item;
            unset($updateData['ID_PROGRAM_KERJA']);
            DB::table('mst_program_kerja')->updateOrInsert(
                ['ID_PROGRAM_KERJA' => $item['ID_PROGRAM_KERJA']],
                $updateData
            );
        }

        // Seed dtl_program_kerja
        $dtl_program_kerja_data = [
            ['ID_DT_PROGKER' => 1, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 1, 'NOMINAL' => 2000000, 'TGL_AWAL' => '2024-01-20 00:00:00', 'TGL_AKHIR' => '2024-12-30 00:00:00', 'QTY' => 10, 'HARGA_SATUAN' => 5, 'VOLUME' => 3, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 500,],
            ['ID_DT_PROGKER' => 2, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 1, 'NOMINAL' => 10000000, 'TGL_AWAL' => '2026-02-10 00:00:00', 'TGL_AKHIR' => '2026-02-12 00:00:00', 'QTY' => 175, 'HARGA_SATUAN' => 57143, 'VOLUME' => 4, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 10000000,],
            ['ID_DT_PROGKER' => 3, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 4, 'NOMINAL' => 3460490, 'TGL_AWAL' => '2026-04-01 00:00:00', 'TGL_AKHIR' => '2026-04-30 00:00:00', 'QTY' => 185, 'HARGA_SATUAN' => 18705, 'VOLUME' => 3, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 3460490,],
            ['ID_DT_PROGKER' => 4, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 1, 'NOMINAL' => 1000000, 'TGL_AWAL' => '2026-05-13 00:00:00', 'TGL_AKHIR' => '2026-05-13 00:00:00', 'QTY' => 30, 'HARGA_SATUAN' => 33333, 'VOLUME' => 4, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 1000000,],
            ['ID_DT_PROGKER' => 5, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 4, 'NOMINAL' => 15100000, 'TGL_AWAL' => '2026-05-20 00:00:00', 'TGL_AKHIR' => '2026-05-20 00:00:00', 'QTY' => 126, 'HARGA_SATUAN' => 119841, 'VOLUME' => 6, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 15100000,],
            ['ID_DT_PROGKER' => 6, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 4, 'NOMINAL' => 7044000, 'TGL_AWAL' => '2026-06-01 00:00:00', 'TGL_AKHIR' => '2026-06-30 00:00:00', 'QTY' => 44, 'HARGA_SATUAN' => 160100, 'VOLUME' => 5, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 7044000,],
            ['ID_DT_PROGKER' => 7, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 4, 'NOMINAL' => 1150000, 'TGL_AWAL' => '2026-08-01 00:00:00', 'TGL_AKHIR' => '2026-08-31 00:00:00', 'QTY' => 207, 'HARGA_SATUAN' => 5556, 'VOLUME' => 8, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 1150000,],
            ['ID_DT_PROGKER' => 8, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 4, 'NOMINAL' => 3575000, 'TGL_AWAL' => '2026-08-17 00:00:00', 'TGL_AKHIR' => '2026-08-17 00:00:00', 'QTY' => 207, 'HARGA_SATUAN' => 17271, 'VOLUME' => 6, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 3575000,],
            ['ID_DT_PROGKER' => 9, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 4, 'NOMINAL' => 2550000, 'TGL_AWAL' => '2026-10-01 00:00:00', 'TGL_AKHIR' => '2026-10-31 00:00:00', 'QTY' => 30, 'HARGA_SATUAN' => 85000, 'VOLUME' => 6, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 2550000,],
            ['ID_DT_PROGKER' => 10, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_DANA' => 4, 'NOMINAL' => 10400000, 'TGL_AWAL' => '2026-12-01 00:00:00', 'TGL_AKHIR' => '2026-12-31 00:00:00', 'QTY' => 207, 'HARGA_SATUAN' => 50242, 'VOLUME' => 6, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 10400000,],
            ['ID_DT_PROGKER' => 11, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 1, 'NOMINAL' => 9750000, 'TGL_AWAL' => '2026-02-01 00:00:00', 'TGL_AKHIR' => '2026-02-28 00:00:00', 'QTY' => 39, 'HARGA_SATUAN' => 250000, 'VOLUME' => 4, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 9750000,],
            ['ID_DT_PROGKER' => 12, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 4, 'NOMINAL' => 14860000, 'TGL_AWAL' => '2026-02-01 00:00:00', 'TGL_AKHIR' => '2026-02-28 00:00:00', 'QTY' => 12, 'HARGA_SATUAN' => 1238333, 'VOLUME' => 5, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 14860000,],
            ['ID_DT_PROGKER' => 13, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 1, 'NOMINAL' => 208800000, 'TGL_AWAL' => '2026-04-25 00:00:00', 'TGL_AKHIR' => '2026-04-29 00:00:00', 'QTY' => 126, 'HARGA_SATUAN' => 1657143, 'VOLUME' => 7, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 208800000,],
            ['ID_DT_PROGKER' => 14, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 4, 'NOMINAL' => 482000, 'TGL_AWAL' => '2026-03-01 00:00:00', 'TGL_AKHIR' => '2026-03-31 00:00:00', 'QTY' => 180, 'HARGA_SATUAN' => 2678, 'VOLUME' => 3, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 482000,],
            ['ID_DT_PROGKER' => 15, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 4, 'NOMINAL' => 6000000, 'TGL_AWAL' => '2026-09-01 00:00:00', 'TGL_AKHIR' => '2026-09-30 00:00:00', 'QTY' => 48, 'HARGA_SATUAN' => 125000, 'VOLUME' => 6, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 6000000,],
            ['ID_DT_PROGKER' => 16, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 1, 'NOMINAL' => 30600000, 'TGL_AWAL' => '2026-11-01 00:00:00', 'TGL_AKHIR' => '2027-04-30 00:00:00', 'QTY' => 68, 'HARGA_SATUAN' => 450000, 'VOLUME' => 2, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 30600000,],
            ['ID_DT_PROGKER' => 17, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 1, 'NOMINAL' => 20200000, 'TGL_AWAL' => '2026-01-01 00:00:00', 'TGL_AKHIR' => '2026-12-31 00:00:00', 'QTY' => 48, 'HARGA_SATUAN' => 420833, 'VOLUME' => 2, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 20200000,],
            ['ID_DT_PROGKER' => 18, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 1, 'NOMINAL' => 15700000, 'TGL_AWAL' => '2026-01-01 00:00:00', 'TGL_AKHIR' => '2026-12-31 00:00:00', 'QTY' => 34, 'HARGA_SATUAN' => 461765, 'VOLUME' => 6, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 15700000,],
            ['ID_DT_PROGKER' => 19, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 4, 'NOMINAL' => 16800000, 'TGL_AWAL' => '2026-01-01 00:00:00', 'TGL_AKHIR' => '2026-12-31 00:00:00', 'QTY' => 149, 'HARGA_SATUAN' => 112750, 'VOLUME' => 7, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 16800000,],
            ['ID_DT_PROGKER' => 20, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_DANA' => 4, 'NOMINAL' => 36000000, 'TGL_AWAL' => '2026-02-01 00:00:00', 'TGL_AKHIR' => '2026-02-28 00:00:00', 'QTY' => 48, 'HARGA_SATUAN' => 750000, 'VOLUME' => 3, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 36000000,],
            ['ID_DT_PROGKER' => 21, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_DANA' => 4, 'NOMINAL' => 2950000, 'TGL_AWAL' => '2026-11-01 00:00:00', 'TGL_AKHIR' => '2026-11-30 00:00:00', 'QTY' => 68, 'HARGA_SATUAN' => 43382, 'VOLUME' => 8, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 2950000,],
            ['ID_DT_PROGKER' => 22, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_DANA' => 4, 'NOMINAL' => 4350000, 'TGL_AWAL' => '2026-04-01 00:00:00', 'TGL_AKHIR' => '2026-04-30 00:00:00', 'QTY' => 48, 'HARGA_SATUAN' => 90625, 'VOLUME' => 4, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 4350000,],
            ['ID_DT_PROGKER' => 23, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_DANA' => 4, 'NOMINAL' => 2200000, 'TGL_AWAL' => '2026-08-01 00:00:00', 'TGL_AKHIR' => '2026-08-31 00:00:00', 'QTY' => 39, 'HARGA_SATUAN' => 56410, 'VOLUME' => 8, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 2200000,],
            ['ID_DT_PROGKER' => 24, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_DANA' => 4, 'NOMINAL' => 8100000, 'TGL_AWAL' => '2026-06-01 00:00:00', 'TGL_AKHIR' => '2026-06-30 00:00:00', 'QTY' => 177, 'HARGA_SATUAN' => 45763, 'VOLUME' => 3, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 8100000,],
            ['ID_DT_PROGKER' => 25, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_DANA' => 4, 'NOMINAL' => 7000000, 'TGL_AWAL' => '2026-06-01 00:00:00', 'TGL_AKHIR' => '2026-06-30 00:00:00', 'QTY' => 177, 'HARGA_SATUAN' => 39548, 'VOLUME' => 3, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 7000000,],
            ['ID_DT_PROGKER' => 102, 'ID_PROGRAM_KERJA' => 101, 'ID_REF_DANA' => 3, 'TGL_AWAL' => '2026-05-01 00:00:00', 'TGL_AKHIR' => '2026-05-06 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 132113, 'VOLUME' => 2, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 132113,],
            ['ID_DT_PROGKER' => 103, 'ID_PROGRAM_KERJA' => 101, 'ID_REF_DANA' => 3, 'TGL_AWAL' => '2026-05-01 00:00:00', 'TGL_AKHIR' => '2026-05-06 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 132113, 'VOLUME' => 4, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 132113,],
            ['ID_DT_PROGKER' => 104, 'ID_PROGRAM_KERJA' => 101, 'ID_REF_DANA' => 3, 'TGL_AWAL' => '2026-05-01 00:00:00', 'TGL_AKHIR' => '2026-05-06 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 132113, 'VOLUME' => 5, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 132113,],
            ['ID_DT_PROGKER' => 105, 'ID_PROGRAM_KERJA' => 101, 'ID_REF_DANA' => 3, 'TGL_AWAL' => '2026-05-01 00:00:00', 'TGL_AKHIR' => '2026-05-06 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 132113, 'VOLUME' => 8, 'SATUAN' => 'pcs', 'TOTAL_PROGKER' => 132113,],
            ['ID_DT_PROGKER' => 107, 'ID_PROGRAM_KERJA' => 104, 'ID_REF_DANA' => 1, 'TGL_AWAL' => '2026-05-01 00:00:00', 'TGL_AKHIR' => '2026-05-02 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 100000, 'VOLUME' => 8, 'SATUAN' => 'paket', 'TOTAL_PROGKER' => 100000,],
            ['ID_DT_PROGKER' => 108, 'ID_PROGRAM_KERJA' => 107, 'ID_REF_DANA' => 5, 'NOMINAL' => 1331, 'TGL_AWAL' => '2026-05-07 00:00:00', 'TGL_AKHIR' => '2026-05-07 00:00:00', 'QTY' => 11, 'HARGA_SATUAN' => 11, 'VOLUME' => 2, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 109, 'ID_PROGRAM_KERJA' => 101, 'ID_REF_DANA' => 5, 'NOMINAL' => 1536040, 'TGL_AWAL' => '2026-05-06 00:00:00', 'TGL_AKHIR' => '2026-05-13 00:00:00', 'QTY' => 8, 'HARGA_SATUAN' => 192005, 'VOLUME' => 5, 'SATUAN' => 'pcs',],
            ['ID_DT_PROGKER' => 110, 'ID_PROGRAM_KERJA' => 105, 'ID_REF_DANA' => 1, 'NOMINAL' => 1200, 'TGL_AWAL' => '2026-05-06 00:00:00', 'TGL_AKHIR' => '2026-05-08 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 1200, 'VOLUME' => 3, 'SATUAN' => 'pcs',],
            ['ID_DT_PROGKER' => 111, 'ID_PROGRAM_KERJA' => 101, 'ID_REF_DANA' => 6, 'NOMINAL' => 1500000, 'TGL_AWAL' => '2026-05-07 00:00:00', 'TGL_AKHIR' => '2026-05-07 00:00:00', 'QTY' => 100, 'HARGA_SATUAN' => 5000, 'VOLUME' => 5, 'SATUAN' => 'pcs',],
            ['ID_DT_PROGKER' => 112, 'ID_PROGRAM_KERJA' => 108, 'ID_REF_DANA' => 6, 'NOMINAL' => 500000, 'TGL_AWAL' => '2026-05-07 00:00:00', 'TGL_AKHIR' => '2026-05-07 00:00:00', 'QTY' => 5, 'HARGA_SATUAN' => 100000, 'VOLUME' => 3, 'SATUAN' => 'pcs',],
            ['ID_DT_PROGKER' => 113, 'ID_PROGRAM_KERJA' => 109, 'ID_REF_DANA' => 1, 'NOMINAL' => 50000, 'TGL_AWAL' => '2026-05-06 00:00:00', 'TGL_AKHIR' => '2026-05-12 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 50000, 'VOLUME' => 3, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 114, 'ID_PROGRAM_KERJA' => 109, 'ID_REF_DANA' => 1, 'NOMINAL' => 50000, 'TGL_AWAL' => '2026-05-06 00:00:00', 'TGL_AKHIR' => '2026-05-12 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 50000, 'VOLUME' => 5, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 115, 'ID_PROGRAM_KERJA' => 105, 'ID_REF_DANA' => 1, 'NOMINAL' => 12, 'TGL_AWAL' => '2026-05-06 00:00:00', 'TGL_AKHIR' => '2026-05-19 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 12, 'VOLUME' => 6, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 116, 'ID_PROGRAM_KERJA' => 107, 'ID_REF_DANA' => 1, 'NOMINAL' => 1, 'TGL_AWAL' => '2026-05-06 00:00:00', 'TGL_AKHIR' => '2026-05-19 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 1, 'VOLUME' => 7, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 117, 'ID_PROGRAM_KERJA' => 16, 'ID_REF_DANA' => 5, 'NOMINAL' => 1, 'TGL_AWAL' => '2026-05-07 00:00:00', 'TGL_AKHIR' => '2026-05-07 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 1, 'VOLUME' => 7, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 119, 'ID_PROGRAM_KERJA' => 101, 'ID_REF_DANA' => 3, 'NOMINAL' => 160000, 'TGL_AWAL' => '2026-05-04 00:00:00', 'TGL_AKHIR' => '2026-05-13 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 160000, 'VOLUME' => 5, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 123, 'ID_PROGRAM_KERJA' => 16, 'ID_REF_DANA' => 1, 'NOMINAL' => 123456, 'TGL_AWAL' => '2026-05-11 00:00:00', 'TGL_AKHIR' => '2026-05-20 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 123456, 'VOLUME' => 4, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 124, 'ID_PROGRAM_KERJA' => 16, 'ID_REF_DANA' => 1, 'NOMINAL' => 26543, 'TGL_AWAL' => '2026-05-11 00:00:00', 'TGL_AKHIR' => '2026-05-19 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 26543, 'VOLUME' => 3, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 127, 'ID_PROGRAM_KERJA' => 110, 'ID_REF_DANA' => 3, 'NOMINAL' => 100000, 'TGL_AWAL' => '2026-05-14 00:00:00', 'TGL_AKHIR' => '2026-05-14 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 100000, 'VOLUME' => 6, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 128, 'ID_PROGRAM_KERJA' => 110, 'ID_REF_DANA' => 5, 'NOMINAL' => 8000, 'TGL_AWAL' => '2026-05-14 00:00:00', 'TGL_AKHIR' => '2026-05-14 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 4000, 'VOLUME' => 3, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 133, 'ID_PROGRAM_KERJA' => 119, 'ID_REF_DANA' => 1, 'NOMINAL' => 500000, 'TGL_AWAL' => '2026-05-22 00:00:00', 'TGL_AKHIR' => '2026-05-23 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 500000, 'VOLUME' => 3, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 134, 'ID_PROGRAM_KERJA' => 119, 'ID_REF_DANA' => 1, 'NOMINAL' => 100000, 'TGL_AWAL' => '2026-05-22 00:00:00', 'TGL_AKHIR' => '2026-05-23 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 100000, 'VOLUME' => 5, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 137, 'ID_PROGRAM_KERJA' => 122, 'ID_REF_DANA' => 1, 'NOMINAL' => 500000, 'TGL_AWAL' => '2026-05-21 00:00:00', 'TGL_AKHIR' => '2026-05-22 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 500000, 'VOLUME' => 5, 'SATUAN' => 'paket',],
            ['ID_DT_PROGKER' => 138, 'ID_PROGRAM_KERJA' => 122, 'ID_REF_DANA' => 1, 'NOMINAL' => 170000, 'TGL_AWAL' => '2026-06-19 00:00:00', 'TGL_AKHIR' => '2026-06-20 00:00:00', 'QTY' => 1, 'HARGA_SATUAN' => 170000, 'VOLUME' => 5, 'SATUAN' => 'paket',],
        ];

        foreach ($dtl_program_kerja_data as $item) {
            $updateData = $item;
            unset($updateData['ID_DT_PROGKER']);
            DB::table('dtl_program_kerja')->updateOrInsert(
                ['ID_DT_PROGKER' => $item['ID_DT_PROGKER']],
                $updateData
            );
        }

        // Seed fpd_anggaran
        $fpd_anggaran_data = [
            ['ID_FPD' => 1, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-01-15 00:00:00', 'NOMINAL_ANGGARAN' => 2000000, 'NOMINAL_FPD' => 2000000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 2, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-02-01 00:00:00', 'NOMINAL_ANGGARAN' => 10000000, 'NOMINAL_FPD' => 10000000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 3, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-04-01 00:00:00', 'NOMINAL_ANGGARAN' => 3460490, 'NOMINAL_FPD' => 3460490, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 4, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-05-01 00:00:00', 'NOMINAL_ANGGARAN' => 1000000, 'NOMINAL_FPD' => 1000000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 5, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 15100000, 'NOMINAL_FPD' => 15100000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 6, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 7044000, 'NOMINAL_FPD' => 7044000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 7, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 1150000, 'NOMINAL_FPD' => 1150000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 8, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 3575000, 'NOMINAL_FPD' => 3575000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 9, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 2550000, 'NOMINAL_FPD' => 2550000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 10, 'ID_PROGRAM_KERJA' => 1, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 10400000, 'NOMINAL_FPD' => 10400000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 11, 'ID_PROGRAM_KERJA' => 3, 'TGL_FPD' => '2026-02-01 00:00:00', 'NOMINAL_ANGGARAN' => 9750000, 'NOMINAL_FPD' => 9750000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 12, 'ID_PROGRAM_KERJA' => 3, 'TGL_FPD' => '2026-02-01 00:00:00', 'NOMINAL_ANGGARAN' => 14860000, 'NOMINAL_FPD' => 14860000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 13, 'ID_PROGRAM_KERJA' => 3, 'TGL_FPD' => '2026-04-01 00:00:00', 'NOMINAL_ANGGARAN' => 208800000, 'NOMINAL_FPD' => 208800000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 14, 'ID_PROGRAM_KERJA' => 3, 'TGL_FPD' => '2026-03-01 00:00:00', 'NOMINAL_ANGGARAN' => 482000, 'NOMINAL_FPD' => 482000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 15, 'ID_PROGRAM_KERJA' => 3, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 2950000, 'NOMINAL_FPD' => 2950000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 16, 'ID_PROGRAM_KERJA' => 8, 'TGL_FPD' => '2026-04-01 00:00:00', 'NOMINAL_ANGGARAN' => 4350000, 'NOMINAL_FPD' => 4350000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 17, 'ID_PROGRAM_KERJA' => 8, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 2200000, 'NOMINAL_FPD' => 2200000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 18, 'ID_PROGRAM_KERJA' => 8, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 8100000, 'NOMINAL_FPD' => 8100000, 'NOMINAL_SISA' => 0, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 206, 'ID_PROGRAM_KERJA' => 101, 'TGL_FPD' => '2026-05-06 00:00:00', 'NOMINAL_ANGGARAN' => 750000007, 'NOMINAL_FPD' => 10000, 'NOMINAL_SISA' => 749890008, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 208, 'ID_PROGRAM_KERJA' => 108, 'TGL_FPD' => '2026-05-14 00:00:00', 'NOMINAL_ANGGARAN' => 500000, 'NOMINAL_FPD' => 12000, 'NOMINAL_SISA' => 488000, 'NIP_VALIDATOR_FPD' => '22334',],
            ['ID_FPD' => 210, 'ID_PROGRAM_KERJA' => 110, 'TGL_FPD' => '2026-05-14 00:00:00', 'NOMINAL_ANGGARAN' => 1000000, 'NOMINAL_FPD' => 11111, 'NOMINAL_SISA' => 988889, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 214, 'ID_PROGRAM_KERJA' => 119, 'TGL_FPD' => '2026-05-22 00:00:00', 'NOMINAL_ANGGARAN' => 1000000, 'NOMINAL_FPD' => 600000, 'NOMINAL_SISA' => 400000, 'NIP_VALIDATOR_FPD' => '12345',],
            ['ID_FPD' => 217, 'ID_PROGRAM_KERJA' => 119, 'TGL_FPD' => '2026-06-17 00:00:00', 'NOMINAL_ANGGARAN' => 1000000, 'NOMINAL_FPD' => 53333, 'NOMINAL_SISA' => 346667,],
        ];

        foreach ($fpd_anggaran_data as $item) {
            $updateData = $item;
            unset($updateData['ID_FPD']);
            DB::table('fpd_anggaran')->updateOrInsert(
                ['ID_FPD' => $item['ID_FPD']],
                $updateData
            );
        }

        // Seed dtl_fpd
        $dtl_fpd_data = [
            ['ID_DT_FPD' => 1, 'ID_FPD' => 1, 'ID_DT_PROGKER' => 1, 'QTY' => 30, 'HARGA_SATUAN' => 68000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 2000000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 2, 'ID_FPD' => 2, 'ID_DT_PROGKER' => 2, 'QTY' => 175, 'HARGA_SATUAN' => 57143, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 10000000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 3, 'ID_FPD' => 3, 'ID_DT_PROGKER' => 3, 'QTY' => 185, 'HARGA_SATUAN' => 18705, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 3460490, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 4, 'ID_FPD' => 4, 'ID_DT_PROGKER' => 4, 'QTY' => 30, 'HARGA_SATUAN' => 33333, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 1000000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 5, 'ID_FPD' => 5, 'ID_DT_PROGKER' => 5, 'QTY' => 126, 'HARGA_SATUAN' => 119841, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 15100000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 6, 'ID_FPD' => 6, 'ID_DT_PROGKER' => 6, 'QTY' => 44, 'HARGA_SATUAN' => 160100, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 7044000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 7, 'ID_FPD' => 7, 'ID_DT_PROGKER' => 7, 'QTY' => 207, 'HARGA_SATUAN' => 5556, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 1150000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 8, 'ID_FPD' => 8, 'ID_DT_PROGKER' => 8, 'QTY' => 207, 'HARGA_SATUAN' => 17271, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 3575000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 9, 'ID_FPD' => 9, 'ID_DT_PROGKER' => 9, 'QTY' => 30, 'HARGA_SATUAN' => 85000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 2550000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 10, 'ID_FPD' => 10, 'ID_DT_PROGKER' => 10, 'QTY' => 207, 'HARGA_SATUAN' => 50242, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 10400000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 11, 'ID_FPD' => 11, 'ID_DT_PROGKER' => 11, 'QTY' => 39, 'HARGA_SATUAN' => 250000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 9750000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 12, 'ID_FPD' => 12, 'ID_DT_PROGKER' => 12, 'QTY' => 12, 'HARGA_SATUAN' => 1238333, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 14860000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 13, 'ID_FPD' => 13, 'ID_DT_PROGKER' => 13, 'QTY' => 126, 'HARGA_SATUAN' => 1657143, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 208800000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 14, 'ID_FPD' => 14, 'ID_DT_PROGKER' => 14, 'QTY' => 180, 'HARGA_SATUAN' => 2678, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 482000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 15, 'ID_FPD' => 15, 'ID_DT_PROGKER' => 21, 'QTY' => 48, 'HARGA_SATUAN' => 125000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 6000000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 16, 'ID_FPD' => 16, 'ID_DT_PROGKER' => 16, 'QTY' => 68, 'HARGA_SATUAN' => 450000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 30600000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 17, 'ID_FPD' => 17, 'ID_DT_PROGKER' => 22, 'QTY' => 68, 'HARGA_SATUAN' => 43382, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 2950000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 18, 'ID_FPD' => 18, 'ID_DT_PROGKER' => 23, 'QTY' => 48, 'HARGA_SATUAN' => 90625, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 4350000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 28, 'ID_FPD' => 206, 'ID_DT_PROGKER' => 102, 'QTY' => 1, 'HARGA_SATUAN' => 9999, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 9999, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 30, 'ID_FPD' => 206, 'ID_DT_PROGKER' => 103, 'QTY' => 1, 'HARGA_SATUAN' => 1, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 1, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 31, 'ID_FPD' => 208, 'ID_DT_PROGKER' => 112, 'QTY' => 1, 'HARGA_SATUAN' => 12000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 12000, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 33, 'ID_FPD' => 210, 'ID_DT_PROGKER' => 128, 'QTY' => 1, 'HARGA_SATUAN' => 11111, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 11111, 'LINK_BUKTI_NOTA_FPD' => 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTzxj8OEorO6TJJ8YIQd2s0Dixplg_xR5zMZw&s',],
            ['ID_DT_FPD' => 38, 'ID_FPD' => 214, 'ID_DT_PROGKER' => 134, 'QTY' => 1, 'HARGA_SATUAN' => 500000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 500000, 'LINK_BUKTI_NOTA_FPD' => 'https://google.com',],
            ['ID_DT_FPD' => 39, 'ID_FPD' => 214, 'ID_DT_PROGKER' => 134, 'QTY' => 1, 'HARGA_SATUAN' => 100000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 100000, 'LINK_BUKTI_NOTA_FPD' => 'https://google.com',],
            ['ID_DT_FPD' => 42, 'ID_FPD' => 217, 'ID_DT_PROGKER' => 134, 'QTY' => 2, 'HARGA_SATUAN' => 10000, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 20000, 'LINK_BUKTI_NOTA_FPD' => 'https://drive.google.com/file/d/1Jpgjp06PSnVGrclvENHb8fbgSCXk2-NH/view?usp=drive_link',],
            ['ID_DT_FPD' => 43, 'ID_FPD' => 217, 'ID_DT_PROGKER' => 133, 'QTY' => 1, 'HARGA_SATUAN' => 11111, 'VOLUME' => 1, 'SATUAN' => 'pcs', 'TOTAL' => 33333, 'LINK_BUKTI_NOTA_FPD' => 'https://drive.google.com/file/d/1Jpgjp06PSnVGrclvENHb8fbgSCXk2-NH/view?usp=drive_link',],
        ];

        foreach ($dtl_fpd_data as $item) {
            $updateData = $item;
            unset($updateData['ID_DT_FPD']);
            DB::table('dtl_fpd')->updateOrInsert(
                ['ID_DT_FPD' => $item['ID_DT_FPD']],
                $updateData
            );
        }

        // Seed tr_pm
        $tr_pm_data = [
            ['ID_PM' => 1, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 5, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Siswa Baru', 'NIP_VALIDATOR_PM' => '99993',],
            ['ID_PM' => 2, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 6, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'b', 'NIP_VALIDATOR_PM' => '99993',],
            ['ID_PM' => 3, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 7, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'c', 'NIP_VALIDATOR_PM' => '99993',],
            ['ID_PM' => 4, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 8, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'd',],
            ['ID_PM' => 5, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 9, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'e',],
            ['ID_PM' => 6, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 10, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'f',],
            ['ID_PM' => 7, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 11, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'g',],
            ['ID_PM' => 8, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 12, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'h',],
            ['ID_PM' => 9, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 13, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Program berjalan efektif',],
            ['ID_PM' => 10, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 14, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Cukup efisien',],
            ['ID_PM' => 11, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 15, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Perlu penyesuaian anggaran',],
            ['ID_PM' => 12, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 16, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Sudah dikoreksi yayasan',],
            ['ID_PM' => 13, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 17, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Ditanggapi dengan baik',],
            ['ID_PM' => 14, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 18, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Evaluasi rutin semester',],
            ['ID_PM' => 15, 'ID_PROGRAM_KERJA' => 1, 'ID_REF_PM' => 19, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Rekomendasi diterapkan',],
            ['ID_PM' => 16, 'ID_PROGRAM_KERJA' => 2, 'ID_REF_PM' => 5, 'TGL_PM' => '2026-01-02 00:00:00',],
            ['ID_PM' => 17, 'ID_PROGRAM_KERJA' => 2, 'ID_REF_PM' => 7, 'TGL_PM' => '2026-01-02 00:00:00',],
            ['ID_PM' => 20, 'ID_PROGRAM_KERJA' => 2, 'ID_REF_PM' => 13, 'TGL_PM' => '2026-01-02 00:00:00', 'DESKRIPSI_TR_PM' => 'Efektif sebagian',],
            ['ID_PM' => 21, 'ID_PROGRAM_KERJA' => 2, 'ID_REF_PM' => 19, 'TGL_PM' => '2026-01-02 00:00:00', 'DESKRIPSI_TR_PM' => 'Rekomendasi lanjutan',],
            ['ID_PM' => 22, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 5, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'VISI masih relevan dengan pelaksanaan program kerja ini',],
            ['ID_PM' => 23, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 6, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'VISI kurang optimal dalam implementasi kegiatan',],
            ['ID_PM' => 24, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 7, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'MISI masih mendukung arah kebijakan sekolah',],
            ['ID_PM' => 25, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 8, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'MISI kurang tercapai karena kendala operasional',],
            ['ID_PM' => 26, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 9, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'NILAI masih tercermin dalam aktivitas program',],
            ['ID_PM' => 27, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 10, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'NILAI kurang konsisten dalam pelaksanaan',],
            ['ID_PM' => 28, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 11, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'TUJUAN masih sejalan dengan rencana kerja',],
            ['ID_PM' => 29, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 12, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'TUJUAN kurang tercapai sesuai target',],
            ['ID_PM' => 30, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 5, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'VISI masih sesuai dengan arah pengembangan program',],
            ['ID_PM' => 31, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 6, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'VISI kurang terlihat dalam implementasi nyata',],
            ['ID_PM' => 32, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 7, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'MISI masih mendukung tujuan utama sekolah',],
            ['ID_PM' => 33, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 8, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'MISI kurang maksimal dalam pelaksanaan',],
            ['ID_PM' => 34, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 9, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'NILAI masih tercermin dalam kegiatan siswa',],
            ['ID_PM' => 35, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 10, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'NILAI kurang kuat dalam penerapan',],
            ['ID_PM' => 36, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 11, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'TUJUAN masih relevan dengan kebutuhan program',],
            ['ID_PM' => 37, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 12, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'TUJUAN kurang tercapai karena keterbatasan sumber daya',],
            ['ID_PM' => 54, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 5, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'VISI masih relevan dengan kegiatan program',],
            ['ID_PM' => 55, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 6, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'VISI kurang optimal dalam implementasi',],
            ['ID_PM' => 56, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 7, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'MISI masih sesuai dengan arah sekolah',],
            ['ID_PM' => 57, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 8, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'MISI kurang tercapai secara maksimal',],
            ['ID_PM' => 58, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 9, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'NILAI masih tercermin dalam kegiatan',],
            ['ID_PM' => 59, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 10, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'NILAI kurang konsisten dalam pelaksanaan',],
            ['ID_PM' => 60, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 11, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'TUJUAN masih sejalan dengan program kerja',],
            ['ID_PM' => 61, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 12, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'TUJUAN kurang optimal dalam pencapaian',],
            ['ID_PM' => 62, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 5, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'VISI masih mendukung arah program kerja',],
            ['ID_PM' => 63, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 6, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'VISI kurang terlihat dalam implementasi',],
            ['ID_PM' => 64, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 7, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'MISI masih sesuai dengan kebijakan sekolah',],
            ['ID_PM' => 65, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 8, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'MISI kurang maksimal dalam pelaksanaan',],
            ['ID_PM' => 66, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 9, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'NILAI masih tercermin dalam kegiatan',],
            ['ID_PM' => 67, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 10, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'NILAI kurang diterapkan secara konsisten',],
            ['ID_PM' => 68, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 11, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'TUJUAN masih relevan dengan program kerja',],
            ['ID_PM' => 69, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 12, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'TUJUAN kurang tercapai sesuai target',],
            ['ID_PM' => 86, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 13, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Program berjalan sangat efektif dengan hasil sesuai target',],
            ['ID_PM' => 87, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 14, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Pelaksanaan cukup efisien dalam penggunaan sumber daya',],
            ['ID_PM' => 88, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 15, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Perlu penyesuaian anggaran untuk optimalisasi kegiatan',],
            ['ID_PM' => 89, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 16, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Koreksi dari yayasan sudah diterapkan dengan baik',],
            ['ID_PM' => 90, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 17, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Tanggapan dari pihak terkait cukup responsif dan positif',],
            ['ID_PM' => 91, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 18, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Evaluasi dilakukan secara rutin setiap semester',],
            ['ID_PM' => 92, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 19, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Rekomendasi telah diterapkan sebagian besar',],
            ['ID_PM' => 93, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 13, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Program berjalan efektif dengan capaian baik',],
            ['ID_PM' => 94, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 14, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Cukup efisien dalam pelaksanaan kegiatan',],
            ['ID_PM' => 95, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 15, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Perlu evaluasi ulang pada aspek anggaran',],
            ['ID_PM' => 96, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 16, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Koreksi yayasan telah diimplementasikan',],
            ['ID_PM' => 97, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 17, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Tanggapan berjalan baik dan konstruktif',],
            ['ID_PM' => 98, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 18, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Evaluasi rutin dilakukan sesuai jadwal',],
            ['ID_PM' => 99, 'ID_PROGRAM_KERJA' => 4, 'ID_REF_PM' => 19, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Rekomendasi mulai diterapkan secara bertahap',],
            ['ID_PM' => 114, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 13, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Program berjalan efektif dengan hasil baik',],
            ['ID_PM' => 115, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 14, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Efisiensi cukup baik dalam pelaksanaan',],
            ['ID_PM' => 116, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 15, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Masih ada kebutuhan penyesuaian anggaran',],
            ['ID_PM' => 117, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 16, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Koreksi yayasan sudah ditindaklanjuti',],
            ['ID_PM' => 118, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 17, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Tanggapan cukup positif',],
            ['ID_PM' => 119, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 23, 'TGL_PM' => '2025-12-31 00:00:00', 'DESKRIPSI_TR_PM' => 'Evaluasi rutin sudah berjalan',],
            ['ID_PM' => 120, 'ID_PROGRAM_KERJA' => 7, 'ID_REF_PM' => 19, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Rekomendasi diterapkan sebagian',],
            ['ID_PM' => 121, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 13, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Program berjalan efektif dan terukur',],
            ['ID_PM' => 122, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 14, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Cukup efisien dalam pelaksanaan',],
            ['ID_PM' => 123, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 15, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Perlu penyesuaian pada anggaran',],
            ['ID_PM' => 124, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 16, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Koreksi yayasan sudah dilakukan',],
            ['ID_PM' => 125, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 17, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Tanggapan berjalan baik',],
            ['ID_PM' => 126, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 18, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Evaluasi dilakukan secara rutin',],
            ['ID_PM' => 127, 'ID_PROGRAM_KERJA' => 8, 'ID_REF_PM' => 19, 'TGL_PM' => '2026-01-01 00:00:00', 'DESKRIPSI_TR_PM' => 'Rekomendasi mulai diimplementasikan',],
            ['ID_PM' => 143, 'ID_PROGRAM_KERJA' => 3, 'ID_REF_PM' => 3, 'TGL_PM' => '2026-05-12 00:00:00', 'DESKRIPSI_TR_PM' => 's', 'NIP_VALIDATOR_PM' => '33445',],
            ['ID_PM' => 145, 'ID_PROGRAM_KERJA' => 110, 'ID_REF_PM' => 12, 'TGL_PM' => '2026-05-14 00:00:00', 'DESKRIPSI_TR_PM' => 'hebat', 'NIP_VALIDATOR_PM' => '12345',],
        ];

        foreach ($tr_pm_data as $item) {
            $updateData = $item;
            unset($updateData['ID_PM']);
            DB::table('tr_pm')->updateOrInsert(
                ['ID_PM' => $item['ID_PM']],
                $updateData
            );
        }

        // Seed tr_penerimaan
        $tr_penerimaan_data = [
            ['ID_TR_PENERIMAAN' => 2, 'ID_REF_PENERIMAAN' => 4, 'ID_REF_DANA' => 3, 'DESKRIPSI_TR_PENERIMAAN' => 'Pencairan Dana BOSDA Tahap 1', 'TANGGAL_TR_PENERIMAAN' => '2026-01-20 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 105270000, 'NIP_PENERIMA' => '67890',],
            ['ID_TR_PENERIMAAN' => 3, 'ID_REF_PENERIMAAN' => 5, 'ID_REF_DANA' => 1, 'DESKRIPSI_TR_PENERIMAAN' => 'Subsidi Yayasan Bulan Januari', 'TANGGAL_TR_PENERIMAAN' => '2026-02-01 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 50000000, 'NIP_PENERIMA' => '67891',],
            ['ID_TR_PENERIMAAN' => 4, 'ID_REF_PENERIMAAN' => 8, 'ID_REF_DANA' => 5, 'DESKRIPSI_TR_PENERIMAAN' => 'Bagi Hasil Kantin Sekolah', 'TANGGAL_TR_PENERIMAAN' => '2026-02-15 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 2500000, 'NIP_PENERIMA' => '67891',],
            ['ID_TR_PENERIMAAN' => 5, 'ID_REF_PENERIMAAN' => 10, 'ID_REF_DANA' => 5, 'DESKRIPSI_TR_PENERIMAAN' => 'Bunga Bank Bulanan', 'TANGGAL_TR_PENERIMAAN' => '2026-02-28 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 150000, 'NIP_PENERIMA' => '67890',],
            ['ID_TR_PENERIMAAN' => 6, 'ID_REF_PENERIMAAN' => 3, 'ID_REF_DANA' => 2, 'DESKRIPSI_TR_PENERIMAAN' => 'Pencairan Dana BOSNAS Tahap 2', 'TANGGAL_TR_PENERIMAAN' => '2026-07-15 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 295590000, 'NIP_PENERIMA' => '67890',],
            ['ID_TR_PENERIMAAN' => 7, 'ID_REF_PENERIMAAN' => 4, 'ID_REF_DANA' => 3, 'DESKRIPSI_TR_PENERIMAAN' => 'Pencairan Dana BOSDA Tahap 2', 'TANGGAL_TR_PENERIMAAN' => '2026-07-20 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 105270000, 'NIP_PENERIMA' => '67890',],
            ['ID_TR_PENERIMAAN' => 8, 'ID_REF_PENERIMAAN' => 6, 'ID_REF_DANA' => 5, 'DESKRIPSI_TR_PENERIMAAN' => 'Hibah dari Alumni', 'TANGGAL_TR_PENERIMAAN' => '2026-03-01 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 10000000, 'NIP_PENERIMA' => '67891',],
            ['ID_TR_PENERIMAAN' => 9, 'ID_REF_PENERIMAAN' => 5, 'ID_REF_DANA' => 1, 'DESKRIPSI_TR_PENERIMAAN' => 'Subsidi Yayasan Bulan Maret', 'TANGGAL_TR_PENERIMAAN' => '2026-03-01 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 50000000, 'NIP_PENERIMA' => '67890',],
            ['ID_TR_PENERIMAAN' => 10, 'ID_REF_PENERIMAAN' => 8, 'ID_REF_DANA' => 5, 'DESKRIPSI_TR_PENERIMAAN' => 'Bagi Hasil Kantin Sekolah Maret', 'TANGGAL_TR_PENERIMAAN' => '2026-03-15 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 2800000, 'NIP_PENERIMA' => '67891',],
            ['ID_TR_PENERIMAAN' => 11, 'ID_REF_PENERIMAAN' => 1, 'ID_REF_DANA' => 1, 'DESKRIPSI_TR_PENERIMAAN' => 'Penerimaan SPP Bulan Maret', 'TANGGAL_TR_PENERIMAAN' => '2026-03-01 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 500000, 'NIP_PENERIMA' => '12345',],
            ['ID_TR_PENERIMAAN' => 14, 'ID_REF_PENERIMAAN' => 10, 'ID_REF_DANA' => 2, 'DESKRIPSI_TR_PENERIMAAN' => 'Kegiatan Terselenggara', 'TANGGAL_TR_PENERIMAAN' => '2026-05-08 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 15000,],
            ['ID_TR_PENERIMAAN' => 16, 'ID_REF_PENERIMAAN' => 10, 'ID_REF_DANA' => 6, 'DESKRIPSI_TR_PENERIMAAN' => 'bosnas', 'TANGGAL_TR_PENERIMAAN' => '2026-05-12 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 100000,],
            ['ID_TR_PENERIMAAN' => 17, 'ID_REF_PENERIMAAN' => 10, 'ID_REF_DANA' => 4, 'DESKRIPSI_TR_PENERIMAAN' => 'testing', 'TANGGAL_TR_PENERIMAAN' => '2026-05-14 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 100000,],
            ['ID_TR_PENERIMAAN' => 18, 'ID_REF_PENERIMAAN' => 5, 'ID_REF_DANA' => 4, 'DESKRIPSI_TR_PENERIMAAN' => 'ini deskripsi', 'TANGGAL_TR_PENERIMAAN' => '2026-05-14 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 1500000,],
            ['ID_TR_PENERIMAAN' => 19, 'ID_REF_PENERIMAAN' => 8, 'ID_REF_DANA' => 1, 'DESKRIPSI_TR_PENERIMAAN' => 'Dana hasil dari Kantin sekolah', 'TANGGAL_TR_PENERIMAAN' => '2026-06-19 00:00:00', 'JUMLAH_TR_PENERIMAAN' => 0,],
        ];

        foreach ($tr_penerimaan_data as $item) {
            $updateData = $item;
            unset($updateData['ID_TR_PENERIMAAN']);
            DB::table('tr_penerimaan')->updateOrInsert(
                ['ID_TR_PENERIMAAN' => $item['ID_TR_PENERIMAAN']],
                $updateData
            );
        }

        // Seed tagihan_siswa
        $tagihan_siswa_data = [
            ['ID_TAGIHAN_SISWA' => 1, 'ID_SISWA_TETAP' => 1, 'ID_JENIS_TAGIHAN' => 1, 'BULAN_TAGIHAN_SISWA' => 'Januari', 'TAHUN_TAGIHAN_SISWA' => '2005', 'JUMLAH_TAGIHAN_SISWA' => 250000, 'STATUS_TAGIHAN_SISWA' => 'LUNAS',],
            ['ID_TAGIHAN_SISWA' => 26, 'ID_SISWA_TETAP' => 5, 'ID_JENIS_TAGIHAN' => 1, 'BULAN_TAGIHAN_SISWA' => 'Februari', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 300000, 'STATUS_TAGIHAN_SISWA' => 'LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-02-10 00:00:00',],
            ['ID_TAGIHAN_SISWA' => 27, 'ID_SISWA_TETAP' => 6, 'ID_JENIS_TAGIHAN' => 1, 'BULAN_TAGIHAN_SISWA' => 'Februari', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 300000, 'STATUS_TAGIHAN_SISWA' => 'LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-02-10 00:00:00',],
            ['ID_TAGIHAN_SISWA' => 35, 'ID_SISWA_TETAP' => 1, 'ID_JENIS_TAGIHAN' => 1, 'BULAN_TAGIHAN_SISWA' => 'Mei', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 300000, 'STATUS_TAGIHAN_SISWA' => 'LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-05-10 23:59:59',],
            ['ID_TAGIHAN_SISWA' => 36, 'ID_SISWA_TETAP' => 4, 'ID_JENIS_TAGIHAN' => 2, 'BULAN_TAGIHAN_SISWA' => '-', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 1500000, 'STATUS_TAGIHAN_SISWA' => 'LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-12-31 23:59:59',],
            ['ID_TAGIHAN_SISWA' => 39, 'ID_SISWA_TETAP' => 1, 'ID_JENIS_TAGIHAN' => 1, 'BULAN_TAGIHAN_SISWA' => '2', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 9999, 'STATUS_TAGIHAN_SISWA' => 'LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-05-17 00:00:00',],
            ['ID_TAGIHAN_SISWA' => 40, 'ID_SISWA_TETAP' => 6, 'ID_JENIS_TAGIHAN' => 2, 'BULAN_TAGIHAN_SISWA' => '2', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 33333, 'STATUS_TAGIHAN_SISWA' => 'LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-05-13 00:00:00',],
            ['ID_TAGIHAN_SISWA' => 42, 'ID_SISWA_TETAP' => 6, 'ID_JENIS_TAGIHAN' => 2, 'BULAN_TAGIHAN_SISWA' => '2', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 1234567, 'STATUS_TAGIHAN_SISWA' => 'LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-05-14 00:00:00',],
            ['ID_TAGIHAN_SISWA' => 44, 'ID_SISWA_TETAP' => 1, 'ID_JENIS_TAGIHAN' => 1, 'BULAN_TAGIHAN_SISWA' => '1', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 50000, 'STATUS_TAGIHAN_SISWA' => 'LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-06-28 00:00:00',],
            ['ID_TAGIHAN_SISWA' => 45, 'ID_SISWA_TETAP' => 1, 'ID_JENIS_TAGIHAN' => 1, 'BULAN_TAGIHAN_SISWA' => '2', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 10000, 'STATUS_TAGIHAN_SISWA' => 'BELUM LUNAS', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-05-22 00:00:00',],
            ['ID_TAGIHAN_SISWA' => 47, 'ID_SISWA_TETAP' => 1, 'ID_JENIS_TAGIHAN' => 1, 'BULAN_TAGIHAN_SISWA' => '6', 'TAHUN_TAGIHAN_SISWA' => '2026', 'JUMLAH_TAGIHAN_SISWA' => 250000, 'STATUS_TAGIHAN_SISWA' => 'DICICIL', 'DUEDATETIME_TAGIHAN_SISWA' => '2026-06-30 00:00:00',],
        ];

        foreach ($tagihan_siswa_data as $item) {
            $updateData = $item;
            unset($updateData['ID_TAGIHAN_SISWA']);
            DB::table('tagihan_siswa')->updateOrInsert(
                ['ID_TAGIHAN_SISWA' => $item['ID_TAGIHAN_SISWA']],
                $updateData
            );
        }

        // Seed tr_pembayaran
        $tr_pembayaran_data = [
            ['ID_PEMBAYARAN' => 1, 'ID_SISWA_TETAP' => 1, 'KODE_TA' => 6, 'ID_TAGIHAN_SISWA' => 1, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-03-04 00:00:00', 'JUMLAH_BAYAR' => 300000, 'LINK_BUKTI_BAYAR' => 'resi_tunai_001.jpg', 'NIP_VALIDATOR_PEMBAYARAN' => '67890',],
            ['ID_PEMBAYARAN' => 12, 'ID_SISWA_TETAP' => 6, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 27, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-04-18 00:00:00', 'JUMLAH_BAYAR' => 200000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/0172136f-f2c9-4557-84a3-5c3ac37c23ba.png',],
            ['ID_PEMBAYARAN' => 13, 'ID_SISWA_TETAP' => 6, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 27, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-04-18 00:00:00', 'JUMLAH_BAYAR' => 100000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/b73bf643-4666-4a18-a6aa-8c68efe144cf.png',],
            ['ID_PEMBAYARAN' => 18, 'ID_SISWA_TETAP' => 6, 'KODE_TA' => 6, 'ID_TAGIHAN_SISWA' => 27, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-05-04 09:00:00', 'JUMLAH_BAYAR' => 150000, 'LINK_BUKTI_BAYAR' => 'bukti_27.jpg', 'NIP_VALIDATOR_PEMBAYARAN' => '19900101',],
            ['ID_PEMBAYARAN' => 19, 'ID_SISWA_TETAP' => 4, 'KODE_TA' => 6, 'ID_TAGIHAN_SISWA' => 35, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-05-04 10:30:00', 'JUMLAH_BAYAR' => 200000, 'LINK_BUKTI_BAYAR' => 'bukti_35.jpg', 'NIP_VALIDATOR_PEMBAYARAN' => '19900101',],
            ['ID_PEMBAYARAN' => 21, 'ID_SISWA_TETAP' => 1, 'KODE_TA' => 3, 'ID_TAGIHAN_SISWA' => 35, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-05-06 00:00:00', 'JUMLAH_BAYAR' => 100000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/a579141c-d8ed-480a-961d-bf6af4e8bcb0.jpg',],
            ['ID_PEMBAYARAN' => 22, 'ID_SISWA_TETAP' => 5, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 26, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-05-07 00:00:00', 'JUMLAH_BAYAR' => 30000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/c8b0afc2-dac2-4789-bf53-2173e5af19c5.jpg',],
            ['ID_PEMBAYARAN' => 23, 'ID_SISWA_TETAP' => 5, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 26, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-05-07 00:00:00', 'JUMLAH_BAYAR' => 30000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/62a739e3-53fe-4a66-89d6-0dc244f8402c.jpg', 'NIP_VALIDATOR_PEMBAYARAN' => '99992',],
            ['ID_PEMBAYARAN' => 24, 'ID_SISWA_TETAP' => 4, 'KODE_TA' => 3, 'ID_TAGIHAN_SISWA' => 36, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-05-08 00:00:00', 'JUMLAH_BAYAR' => 1500000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/0bd77401-089c-4c42-9257-185ba28fa36c.png',],
            ['ID_PEMBAYARAN' => 25, 'ID_SISWA_TETAP' => 6, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 40, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-05-12 00:00:00', 'JUMLAH_BAYAR' => 3333, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/a24e6a67-0d85-49aa-b25c-eb81bcb1ebd4.jpeg',],
            ['ID_PEMBAYARAN' => 26, 'ID_SISWA_TETAP' => 6, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 40, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-05-12 00:00:00', 'JUMLAH_BAYAR' => 3333, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/5eb10bdd-6a5b-4c3e-b97e-13b7c86ab962.jpeg',],
            ['ID_PEMBAYARAN' => 27, 'ID_SISWA_TETAP' => 6, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 40, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-05-13 00:00:00', 'JUMLAH_BAYAR' => 26667, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/372cef44-7a6f-4a80-a385-b5a41a55703f.png',],
            ['ID_PEMBAYARAN' => 28, 'ID_SISWA_TETAP' => 6, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 42, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-05-14 00:00:00', 'JUMLAH_BAYAR' => 1234560, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/af015520-bdc0-4472-8224-469990c83a50.jpg',],
            ['ID_PEMBAYARAN' => 29, 'ID_SISWA_TETAP' => 1, 'KODE_TA' => 3, 'ID_TAGIHAN_SISWA' => 39, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-05-14 00:00:00', 'JUMLAH_BAYAR' => 5000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/f7b7810b-b362-49f0-b034-27a61dc650d4.png',],
            ['ID_PEMBAYARAN' => 30, 'ID_SISWA_TETAP' => 6, 'KODE_TA' => 4, 'ID_TAGIHAN_SISWA' => 42, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-05-14 00:00:00', 'JUMLAH_BAYAR' => 7,],
            ['ID_PEMBAYARAN' => 31, 'ID_SISWA_TETAP' => 1, 'KODE_TA' => 3, 'ID_TAGIHAN_SISWA' => 44, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-05-15 00:00:00', 'JUMLAH_BAYAR' => 25000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/ff2a4403-f3ad-458a-97c5-3a87d25cc643.pdf',],
            ['ID_PEMBAYARAN' => 32, 'ID_SISWA_TETAP' => 1, 'KODE_TA' => 3, 'ID_TAGIHAN_SISWA' => 44, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-05-15 00:00:00', 'JUMLAH_BAYAR' => 25000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/78323c71-4798-47ca-bc47-0e0b43aedb85.pdf',],
            ['ID_PEMBAYARAN' => 33, 'ID_SISWA_TETAP' => 1, 'KODE_TA' => 3, 'ID_TAGIHAN_SISWA' => 47, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-06-15 00:00:00', 'JUMLAH_BAYAR' => 210000, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/c68d37f5-6125-4948-8809-60da1aa7fc0c.png',],
            ['ID_PEMBAYARAN' => 34, 'ID_SISWA_TETAP' => 1, 'KODE_TA' => 3, 'ID_TAGIHAN_SISWA' => 47, 'ID_METODE_PEMBAYARAN' => 2, 'TGL_BAYAR' => '2026-06-17 00:00:00', 'JUMLAH_BAYAR' => 1, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/63fa1d13-7b71-4054-a683-2a336d8ddbac.png',],
            ['ID_PEMBAYARAN' => 35, 'ID_SISWA_TETAP' => 1, 'KODE_TA' => 3, 'ID_TAGIHAN_SISWA' => 39, 'ID_METODE_PEMBAYARAN' => 1, 'TGL_BAYAR' => '2026-06-19 00:00:00', 'JUMLAH_BAYAR' => 4999, 'LINK_BUKTI_BAYAR' => 'pembayaran-tagihan/e80040fd-38ae-416b-b511-8d38596c69a5.png',],
        ];

        foreach ($tr_pembayaran_data as $item) {
            $updateData = $item;
            unset($updateData['ID_PEMBAYARAN']);
            DB::table('tr_pembayaran')->updateOrInsert(
                ['ID_PEMBAYARAN' => $item['ID_PEMBAYARAN']],
                $updateData
            );
        }

    }
}
