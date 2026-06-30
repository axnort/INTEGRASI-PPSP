<?php

namespace Database\Seeders\kesiswaan;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class KesiswaanReferensiPelanggaranSeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            ['NAMA_PELANGGARAN' => 'Melepaskan sepatu pada saat jam pelajaran', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 1],
            ['NAMA_PELANGGARAN' => 'Duduk dengan kaki di atas bangku/meja', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Duduk di atas bangku/meja', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Peserta didik memakai gelang/kalung/anting-anting, asesoris lainnya', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Peserta didik ditatto atau ditindik', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Peserta didik putri ditindik pada kedua telinga lebih dari sepasang', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Peserta didik memakai perhiasan dan atau make up berlebihan', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Makan, minum, menghisap, kembang gula pada waktu pembelajaran berlangsung', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Mengendarai mobil ke sekolah pada jam efektif', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Memarkir sepeda motor di luar lingkungan sekolah pada saat jam efektif', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Menyakiti perasaan sesama dan atau melakukan tindakan yang tidak sopan', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 25],
            ['NAMA_PELANGGARAN' => 'Melakukan pelecehan seksual', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 75],
            ['NAMA_PELANGGARAN' => 'Menggunakan walkman/HP dan alat permainan lainnya yang tidak ada hubungannya dengan pelajaran pada waktu pembelajaran berlangsung', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Meminjamkan HP, head set dan alat komunikasi lainnya kepada teman saat KBM/Upacara', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Menyimpan dan atau membawa dan atau melihat gambar porno pada media elektronik maupun non elektronik', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Penyalahgunaan jam pembelajaran untuk makan dan minum di kantin atau untuk bermain', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Penyalahgunaan fasilitas sekolah yang tidak sesuai dengan peruntukkannya', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Mengikuti kegiatan organisasi yang tidak diizinkan Kepala Sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Masuk dan/atau mengikuti kegiatan geng baik di dalam maupun di luar sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Mencemarkan nama baik sekolah, mengenakan atribut geng dalam bentuk apapun di luar sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Mengadakan kegiatan sekolah di luar sekolah tanpa sepengetahuan sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 25],
            ['NAMA_PELANGGARAN' => 'Peserta didik putra berada di UKS putri atau sebaliknya', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 25],
            ['NAMA_PELANGGARAN' => 'Menyontek/memberi dan atau menerima bantuan pada saat ulangan atau Ujian Kompetensi', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 20],
            ['NAMA_PELANGGARAN' => 'Membuat kegaduhan di dalam kelas dan lingkungan sekolah pada waktu pembelajaran', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 10],
            ['NAMA_PELANGGARAN' => 'Mengotori, mencoret-coret, merusak fasilitas milik sekolah atau pihak lain', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 10],
            ['NAMA_PELANGGARAN' => 'Memindahkan fasilitas milik sekolah atau pihak lain', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Membuang sampah sembarangan', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Membawa, menghisap rokok di lingkungan sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 15],
            ['NAMA_PELANGGARAN' => 'Mengancam/mengintimidasi/bermusuhan sesama peserta didik secara individu di dalam atau di luar sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 25],
            ['NAMA_PELANGGARAN' => 'Mengancam/mengintimidasi/bermusuhan sesama peserta didik secara berkelompok di dalam atau di luar sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Membawa dan menjualbelikan buku, majalah, stensil, kaset, CD/VCD, foto porno, alat kontrasepsi dan sejenisnya di lingkungan sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Mengancam Kepala Sekolah, Guru, atau Karyawan', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Menjadi provokator perkelahian', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Melakukan pacaran di sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Membawa senjata tajam tanpa izin', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Mengompas, memalsu tanda tangan, melakukan tindakan perjudian dalam bentuk apapun', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 60],
            ['NAMA_PELANGGARAN' => 'Menjual dan atau membeli bocoran soal (ulangan harian, ulangan tengah semester, ulangan akhir semester, ulangan kelas, tes uji coba, ujian sekolah, ujian nasional)', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 75],
            ['NAMA_PELANGGARAN' => 'Membawa senjata tanpa izin', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 75],
            ['NAMA_PELANGGARAN' => 'Berkelahi antarpeserta didik satu sekolah secara individu', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 75],
            ['NAMA_PELANGGARAN' => 'Berkelahi antarpeserta didik dalam satu sekolah secara berkelompok', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 75],
            ['NAMA_PELANGGARAN' => 'Berkelahi antarpeserta didik dalam satu sekolah dengan melibatkan pihak luar secara individu', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 75],
            ['NAMA_PELANGGARAN' => 'Berkelahi antarpeserta didik dalam satu sekolah dengan melibatkan pihak luar secara berkelompok', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 101],
            ['NAMA_PELANGGARAN' => 'Berkelahi dengan peserta didik sekolah lain', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 101],
            ['NAMA_PELANGGARAN' => 'Berkelahi melawan atau merespon sekolah yang menyerang', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 25],
            ['NAMA_PELANGGARAN' => 'Menggunakan senjata tajam atau senjata api untuk mengancam, melukai orang lain', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 101],
            ['NAMA_PELANGGARAN' => 'Membawa, mengkonsumsi dan atau menjual belikan narkoba dan miras di dalam atau di luar sekolah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 101],
            ['NAMA_PELANGGARAN' => 'Menganiaya dan atau mengeroyok kepala sekolah, guru atau karyawan', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 101],
            ['NAMA_PELANGGARAN' => 'Peserta didik berpacaran sampai menikah', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 101],
            ['NAMA_PELANGGARAN' => 'Mengambil barang milik teman/orang lain', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 51],
            ['NAMA_PELANGGARAN' => 'Menyembunyikan barang milik teman/orang lain', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 10],
            ['NAMA_PELANGGARAN' => 'Memindahkan/menyembunyikan/mengambil barang milik teman/orang lain', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Mencuri barang yang bernilai Rp 00 - Rp 100.000,00', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 15],
            ['NAMA_PELANGGARAN' => 'Mencuri barang yang bernilai Rp 100.001,00 - Rp 500.000,00', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 25],
            ['NAMA_PELANGGARAN' => 'Mencuri barang yang bernilai Rp 500.001,00 - Rp 1.000.000,00', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 50],
            ['NAMA_PELANGGARAN' => 'Mencuri barang yang bernilai Rp 1.000.000,00 ke atas', 'JENIS_PELANGGARAN' => 'Kelakuan', 'POIN_PELANGGARAN' => 75],
            ['NAMA_PELANGGARAN' => 'Terlambat masuk jam pertama kurang dari sepuluh menit', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Terlambat masuk jam pertama lebih dari sepuluh menit setelah bel berbunyi', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Terlambat masuk kelas ketika pergantian jam pelajaran', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Tidak melaksanakan piket kelas', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Terlambat masuk setelah jam istirahat', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 4],
            ['NAMA_PELANGGARAN' => 'Tidak berangkat ekstrakurikuler wajib/pilihan tanpa keterangan', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 4],
            ['NAMA_PELANGGARAN' => 'Tidak masuk sekolah tanpa keterangan', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Membolos/tidak ikut pelajaran dan atau kegiatan sekolah', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 15],
            ['NAMA_PELANGGARAN' => 'Tidak masuk sekolah dengan keterangan palsu', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 20],
            ['NAMA_PELANGGARAN' => 'Terlambat mengikuti upacara', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 10],
            ['NAMA_PELANGGARAN' => 'Tidak mengikuti upacara', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 20],
            ['NAMA_PELANGGARAN' => 'Tidak masuk selama tiga hari berturut-turut tanpa keterangan', 'JENIS_PELANGGARAN' => 'Kerajinan', 'POIN_PELANGGARAN' => 20],
            ['NAMA_PELANGGARAN' => 'Baju lengan panjang dilipat', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Kancing baju/lengan tidak dikancingkan', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Tidak memakai badge/atribut', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Badge/atribut sekolah diberi warna warni', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Tidak memakai kaos kaki putih pada hari Senin atau pada saat upacara bendera', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Berlaku panjang dan atau dicat', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Celana / rok sekolah ujungnya melebihi kaki', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Celana / rok yang ujungnya tidak dijahit', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Celana / rok ketat dan atau panjangnya tidak sesuai ketentuan sekolah', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Peserta didik putra / putri tidak memakai ikat pinggang', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Ikat pinggang tidak berwarna hitam', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Tidak memakai kaos kaki bagi peserta didik putra', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 3],
            ['NAMA_PELANGGARAN' => 'Memakai seragam tidak sesuai dengan ketentuan atau jadwal pemakaian seragam', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 10],
            ['NAMA_PELANGGARAN' => 'Mengenakan model seragam sendiri atau menggunakan bahan dan atau warna tidak sesuai', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Memasang hansplas, corat-coret tulisan/gambar dan atau sejenisnya pada baju / celana seragam sekolah', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Memakai sepatu sandal', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Tas ada graffiti atau tulisan "seronok"', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Tidak memakai seragam olah raga sekolah', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Baju peserta didik tidak dimasukkan', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 2],
            ['NAMA_PELANGGARAN' => 'Celana / rok / baju seragam sekolah ada graffiti/ gambar/ tulisan/ kumal, sobek-sobek', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Rambut panjang (bagi peserta didik putra) dan atau dicat warna warni (selain warna hitam) dan atau potongan tidak rapi', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 15],
            ['NAMA_PELANGGARAN' => 'Memakai sepatu selain warna hitam pada hari Senin atau pada saat Upacara Bendera', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 5],
            ['NAMA_PELANGGARAN' => 'Memakai sepatu dengan tidak semestinya (dunjak, bukan sepatu kets)', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 10],
            ['NAMA_PELANGGARAN' => 'Potongan rambut putri tidak rapi dan atau dicat warna warni (selain warna hitam)', 'JENIS_PELANGGARAN' => 'Kerapihan', 'POIN_PELANGGARAN' => 15],
        ];

        foreach ($data as $item) {
            DB::table('ref_pelanggaran')->updateOrInsert(
                [
                    'NAMA_PELANGGARAN' => $item['NAMA_PELANGGARAN'],
                    'JENIS_PELANGGARAN' => $item['JENIS_PELANGGARAN'],
                ],
                [
                    'POIN_PELANGGARAN' => $item['POIN_PELANGGARAN'],
                ]
            );
        }
    }
}
