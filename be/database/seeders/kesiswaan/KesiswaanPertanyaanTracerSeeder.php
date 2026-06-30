<?php

namespace Database\Seeders\kesiswaan;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KesiswaanPertanyaanTracerSeeder extends Seeder
{
    public function run(): void
    {
        $questions = [
            1 => 'Apa status pernikahan Anda saat ini?',
            2 => 'Di provinsi mana Anda berdomisili saat ini?',
            3 => 'Di kota/kabupaten mana Anda berdomisili saat ini?',
            4 => 'Apa alamat email aktif Anda?',
            5 => 'Berapa nomor HP/WhatsApp aktif Anda?',
            6 => 'Apa aktivitas utama Anda saat ini?',
            7 => 'Mohon jelaskan keterangan tambahan terkait aktivitas Anda saat ini.',
            8 => 'Berapa lama masa tunggu Anda hingga memperoleh pekerjaan pertama setelah lulus?',
            9 => 'Apakah Anda memiliki sertifikat kompetensi? Jika ya, sebutkan nama sertifikat kompetensi tersebut.',
            10 => 'Apa jabatan atau posisi Anda saat ini?',
            11 => 'Apa nama instansi/perusahaan/tempat Anda bekerja saat ini?',
            12 => 'Di provinsi mana tempat kerja Anda berada?',
            13 => 'Di kota/kabupaten mana tempat kerja Anda berada?',
            14 => 'Di negara mana tempat kerja Anda berada?',
            15 => 'Apakah pekerjaan Anda saat ini sesuai dengan kompetensi keahlian yang Anda pelajari di SMK?',
            16 => 'Di provinsi mana lokasi usaha Anda berada?',
            17 => 'Di kota/kabupaten mana lokasi usaha Anda berada?',
            18 => 'Di negara mana lokasi usaha Anda berada?',
            19 => 'Apa bidang usaha yang Anda jalankan?',
            20 => 'Apa jenis usaha yang Anda jalankan?',
            21 => 'Apakah usaha Anda sesuai dengan kompetensi keahlian yang Anda pelajari di SMK?',
            22 => 'Apa nama produk atau nama usaha yang Anda jalankan?',
            23 => 'Ke jenjang pendidikan apa Anda melanjutkan studi?',
            24 => 'Di perguruan tinggi mana Anda melanjutkan studi?',
            25 => 'Apa nama program studi yang Anda ambil?',
            26 => 'Apakah program studi yang Anda ambil sesuai dengan kompetensi keahlian yang Anda pelajari di SMK?',
            27 => 'Berapa pendapatan Anda dari bekerja jika dibandingkan dengan UMP?',
            28 => 'Berapa pendapatan Anda dari bekerja jika dibandingkan dengan UMK?',
            29 => 'Berapa pendapatan Anda dari berwirausaha jika dibandingkan dengan UMP?',
            30 => 'Berapa pendapatan Anda dari berwirausaha jika dibandingkan dengan UMK?',
            31 => 'Berapa pendapatan Anda dari studi sambil bekerja jika dibandingkan dengan UMP?',
            32 => 'Berapa pendapatan Anda dari studi sambil bekerja jika dibandingkan dengan UMK?',
            33 => 'Berapa pendapatan Anda dari studi sambil berwirausaha jika dibandingkan dengan UMP?',
            34 => 'Berapa pendapatan Anda dari studi sambil berwirausaha jika dibandingkan dengan UMK?',
        ];

        foreach ($questions as $id => $question) {
            DB::table('mst_pertanyaan_tracer')->updateOrInsert(
                ['ID_MST_PERTANYAAN' => $id],
                [
                    'ID_TRACER' => null,
                    'PERTANYAAN_TRACER' => $question,
                    'IS_DELETE' => 0,
                ]
            );
        }

        DB::table('mst_pertanyaan_tracer')
            ->whereNotIn('ID_MST_PERTANYAAN', array_keys($questions))
            ->update(['IS_DELETE' => 1]);
    }
}
