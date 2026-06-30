<?php

namespace Database\Seeders\kesiswaan;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KesiswaanReferensiPrestasiSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            ['NAMA_PRESTASI' => 'Juara I di kelas', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 10],
            ['NAMA_PRESTASI' => 'Juara II di kelas', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 7],
            ['NAMA_PRESTASI' => 'Juara III di kelas', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 5],
            ['NAMA_PRESTASI' => 'Juara paralel kelas', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 15],
            ['NAMA_PRESTASI' => 'Juara I lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 20],
            ['NAMA_PRESTASI' => 'Juara II lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 15],
            ['NAMA_PRESTASI' => 'Juara III lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 10],
            ['NAMA_PRESTASI' => 'Juara I lomba antarsekolah Tingkat Propinsi', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 30],
            ['NAMA_PRESTASI' => 'Juara II lomba antarsekolah Tingkat Propinsi', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 25],
            ['NAMA_PRESTASI' => 'Juara III lomba antarsekolah Tingkat Propinsi', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 20],
            ['NAMA_PRESTASI' => 'Juara I lomba antarsekolah Tingkat Regional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 40],
            ['NAMA_PRESTASI' => 'Juara II lomba antarsekolah Tingkat Regional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 30],
            ['NAMA_PRESTASI' => 'Juara III lomba antarsekolah Tingkat Regional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 25],
            ['NAMA_PRESTASI' => 'Juara I lomba antarsekolah Tingkat Nasional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 50],
            ['NAMA_PRESTASI' => 'Juara II lomba antarsekolah Tingkat Nasional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 40],
            ['NAMA_PRESTASI' => 'Juara III lomba antarsekolah Tingkat Nasional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 30],
            ['NAMA_PRESTASI' => 'Juara I lomba antarsekolah Tingkat Internasional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 80],
            ['NAMA_PRESTASI' => 'Juara II lomba antarsekolah Tingkat Internasional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 70],
            ['NAMA_PRESTASI' => 'Juara III lomba antarsekolah Tingkat Internasional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 60],
            ['NAMA_PRESTASI' => 'Peserta didik yang mewakili sekolah walaupun tidak mendapat juara Tingkat Kota', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 5],
            ['NAMA_PRESTASI' => 'Peserta didik yang mewakili sekolah walaupun tidak mendapat juara Tingkat Propinsi', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 8],
            ['NAMA_PRESTASI' => 'Peserta didik yang mewakili sekolah walaupun tidak mendapat juara Tingkat Regional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 8],
            ['NAMA_PRESTASI' => 'Peserta didik yang mewakili sekolah walaupun tidak mendapat juara Tingkat Nasional', 'JENIS_PRESTASI' => 'Akademik', 'POIN_PRESTASI' => 10],
            ['NAMA_PRESTASI' => 'Juara I kelompok lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 10],
            ['NAMA_PRESTASI' => 'Juara II kelompok lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 7],
            ['NAMA_PRESTASI' => 'Juara III kelompok lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 5],
            ['NAMA_PRESTASI' => 'Juara I perorangan lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 15],
            ['NAMA_PRESTASI' => 'Juara II perorangan lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 12],
            ['NAMA_PRESTASI' => 'Juara III perorangan lomba antarsekolah Tingkat Kota Yogyakarta', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 10],
            ['NAMA_PRESTASI' => 'Juara I lomba antarsekolah Tingkat Propinsi', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 15],
            ['NAMA_PRESTASI' => 'Juara II lomba antarsekolah Tingkat Propinsi', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 10],
            ['NAMA_PRESTASI' => 'Juara III lomba antarsekolah Tingkat Propinsi', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 7],
            ['NAMA_PRESTASI' => 'Juara I lomba antarsekolah Tingkat Regional', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 20],
            ['NAMA_PRESTASI' => 'Juara II lomba antarsekolah Tingkat Regional', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 15],
            ['NAMA_PRESTASI' => 'Juara III lomba antarsekolah Tingkat Regional', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 10],
            ['NAMA_PRESTASI' => 'Juara I lomba antarsekolah Tingkat Nasional', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 25],
            ['NAMA_PRESTASI' => 'Juara II lomba antarsekolah Tingkat Nasional', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 20],
            ['NAMA_PRESTASI' => 'Juara III lomba antarsekolah Tingkat Nasional', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 15],
            ['NAMA_PRESTASI' => 'Peserta didik yang mewakili sekolah walaupun tidak mendapat juara Tingkat Kota', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 3],
            ['NAMA_PRESTASI' => 'Peserta didik yang mewakili sekolah walaupun tidak mendapat juara Tingkat Propinsi', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 4],
            ['NAMA_PRESTASI' => 'Peserta didik yang mewakili sekolah walaupun tidak mendapat juara Tingkat Regional', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 8],
            ['NAMA_PRESTASI' => 'Menjalankan tugas khusus dalam kegiatan khusus atau keagamaan di sekolah', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 5],
            ['NAMA_PRESTASI' => 'Berprestasi aktif dalam pengabdian masyarakat/sosial worker', 'JENIS_PRESTASI' => 'Non-akademik', 'POIN_PRESTASI' => 5],
            ['NAMA_PRESTASI' => 'Pengurus OSIS - Ketua Umum/Ketua MPK', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 10],
            ['NAMA_PRESTASI' => 'Pengurus OSIS - Wakil Ketua, Bendahara, Sekretaris', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 7],
            ['NAMA_PRESTASI' => 'Pengurus OSIS - Koordinator Seksi', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 5],
            ['NAMA_PRESTASI' => 'Pengurus OSIS - Anggota', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 3],
            ['NAMA_PRESTASI' => 'Kepanitiaan Kegiatan OSIS - Ketua', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 7],
            ['NAMA_PRESTASI' => 'Kepanitiaan Kegiatan OSIS - Wakil Ketua, Bendahara, Sekretaris', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 5],
            ['NAMA_PRESTASI' => 'Kepanitiaan Kegiatan OSIS - Koordinator Seksi', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 4],
            ['NAMA_PRESTASI' => 'Kepanitiaan Kegiatan OSIS - Anggota', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 3],
            ['NAMA_PRESTASI' => 'Pengurus Kelas - Ketua', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 5],
            ['NAMA_PRESTASI' => 'Pengurus Kelas - Wakil Ketua, Bendahara, Sekretaris', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 3],
            ['NAMA_PRESTASI' => 'Pengurus Kelas - Koordinator 7 K', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 2],
            ['NAMA_PRESTASI' => 'Menciptakan hasil karya bagi sekolah (tidak harus diserahkan dalam lomba)', 'JENIS_PRESTASI' => 'Kepengurusan', 'POIN_PRESTASI' => 40],
        ];

        foreach ($data as $item) {
            DB::table('ref_prestasi')->updateOrInsert(
                [
                    'NAMA_PRESTASI' => $item['NAMA_PRESTASI'],
                    'JENIS_PRESTASI' => $item['JENIS_PRESTASI'],
                ],
                [
                    'POIN_PRESTASI' => $item['POIN_PRESTASI'],
                ]
            );
        }
    }
}
