<?php

namespace Database\Seeders\coffeeshop;

use App\Models\RefElemenKompetensiCoffeeshop;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;

class RefElemenKompetensiCoffeeshopSeeder extends Seeder
{
    public const DEFAULT_REFERENCES = [
        // --- DEFAULT_COMPETENCY_SECTIONS ---
        1 => 'Datang tepat waktu di meja kasir 25 menit sebelum jam istirahat atau jam buka.',
        2 => 'Memastikan kebersihan diri dan penampilan profesional.',
        3 => 'Menyiapkan kertas pesanan, bill tamu, pembayaran, dan pencatatan nota.',
        4 => 'Mencatat penjualan harian dan memastikan area kasir tertata rapi.',
        5 => 'Menghitung uang receh untuk kembalian dan mencatat jumlahnya.',
        6 => 'Memastikan pulpen, buku nota, dan kalkulator tersedia dan berfungsi.',
        7 => 'Membersihkan area kasir dan sekitarnya sebelum operasional dimulai.',
        8 => 'Menyapa tamu dengan ramah dan sopan saat datang ke area pelayanan.',
        9 => 'Mengonfirmasi pesanan dengan jelas dan tidak terjadi salah input.',
        10 => 'Menjaga komunikasi tetap sopan saat menjelaskan menu atau promo.',
        11 => 'Melakukan transaksi pembayaran dengan teliti dan cepat.',
        12 => 'Memberikan struk dan kembalian dengan jumlah yang benar.',
        13 => 'Menyimpan uang dan bukti transaksi dengan rapi setelah pembayaran selesai.',
        14 => 'Merapikan area kerja sebelum pergantian shift atau selesai bertugas.',
        15 => 'Melaporkan hasil penjualan dan kendala operasional kepada pembimbing.',
        16 => 'Memastikan peralatan dan area kasir kembali aman sebelum ditinggalkan.',

        // --- KASIR_COMPETENCY_SECTIONS ---
        17 => 'Datang tepat waktu 25 menit sebelum buka. Menggunakan seragam SOP lengkap dan memakai parfum.',
        18 => 'Menyiapkan kertas pesanan, melayani bill tamu, pembayaran, dan pencatatan nota.',
        19 => 'Mencatat penjualan Aice, kelola stok & kunci kotak. Serahkan pemasukan Aice ke Bu Elysa.',
        20 => 'Menghitung uang receh untuk kembalian dari pembimbing. Catat di Buku Kas Harian.',
        21 => 'Memastikan pulpen, buku nota/bon, dan kalkulator sudah tersedia dan berfungsi.',
        22 => 'Memberikan senyum dan sapaan khas (contoh: "Halo, selamat pagi! Mau pesan kopi apa hari ini?").',
        23 => 'Menulis pesanan di nota secara jelas & akurat dengan kalkulator. Sebutkan totalnya ke pembeli.',
        24 => 'Menjaga komunikasi tetap sopan saat menjelaskan menu, promo, atau pesanan tambahan.',
        25 => 'Menyebutkan nominal uang yang diterima dan menghitung kembalian dengan teliti.',
        26 => 'Memberikan uang kembalian & nota asli ke pembeli. Simpan salinan nota untuk arsip.',
        27 => 'Memberikan sobekan pesanan ke bagian Barista dan kitchen agar segera dibuatkan.',
        28 => 'Menjumlahkan total pemasukan dari nota dan menghitung semua uang fisik di laci kasir.',
        29 => 'Bertanggung jawab penuh atas keuangan dan utamakan kejujuran.',
        30 => 'Menerahkan uang penjualan dan catatan ke guru pembimbing untuk dicek dan diparaf.',
        31 => 'Membersihkan area meja kasir sebelum meninggalkan lokasi.',
        32 => 'Dilarang mengambil kembalian untuk pribadi atau memberikan produk gratis tanpa izin.',
        33 => 'Tidak diperbolehkan meninggalkan meja kasir tanpa ada petugas pengganti.',
        34 => 'Dilarang makan/cemil produk saat bertugas, mabar HP, atau tidur-tiduran di lantai.',

        // --- KITCHEN_COMPETENCY_SECTIONS ---
        35 => 'Datang tepat waktu dan memakai seragam chef jacket, apron, penutup kepala, safety shoes sesuai SOP.',
        36 => 'Mengecek kompor, oven, chiller, dan alat potong dalam keadaan berfungsi dan bersih.',
        37 => 'Menyiapkan bahan baku (sayur, protein, bumbu) sesuai proyeksi penjualan harian.',
        38 => 'Mengecek bahan, belanja bahan-bahan yang dibutuhkan.',
        39 => 'Gunakan stok lama dahulu. Lakukan pencairan bahan beku di dalam chiller atau air mengalir.',
        40 => 'Ikuti resep standar. Jangan ubah takaran bumbu. Pastikan protein matang pada suhu aman.',
        41 => 'Gunakan sendok bersih untuk mencicipi masakan. Terapkan Clean as you go pada area kerja.',
        42 => 'Membuat pesanan dari waiter. Wajib mencuci semua alat memasak yang telah digunakan.',
        43 => 'Memastikan piring saji tidak retak, bersih dari noda sidik jari atau tumpahan saus.',
        44 => 'Menggunakan garnish yang segar dan sesuai standar menu.',
        45 => 'Memastikan makanan keluar tepat waktu sesuai target durasi (misal: 15-20 menit).',
        46 => 'Masukkan sisa bahan ke wadah tertutup, beri label (nama bahan & tanggal buka/produksi).',
        47 => 'Membersihkan kompor, deep fryer, panggangan, dan sikat lantai kitchen dengan detergen/degreaser.',
        48 => 'Matikan semua gas, cabut listrik yang tidak perlu, dan pastikan pintu chiller tertutup rapat.',
        49 => 'Menempelkan nota belanja, hitung totalnya dan serahkan ke koordinator setiap hari.',
        50 => 'Mencatat bahan yang sudah habis untuk dilaporkan ke guru piket.',

        // --- WAITER_COMPETENCY_SECTIONS ---
        51 => 'Datang tepat waktu dan mengenakan seragam lengkap serta rapi.',
        52 => 'Mengecek daftar reservasi dan menghafal menu yang tersedia.',
        53 => 'Memastikan meja, kursi, peralatan makan, dan area restoran bersih serta tertata rapi.',
        54 => 'Menyambut tamu, membukakan pintu dengan senyum dan sapaan ramah.',
        55 => 'Menanyakan jumlah tamu dan mengantarkan ke meja yang tersedia.',
        56 => 'Menyediakan buku menu dan memberikan waktu kepada tamu untuk memilih.',
        57 => 'Menjelaskan menu dengan jelas dan memberikan rekomendasi jika diperlukan.',
        58 => 'Mencatat pesanan dengan benar dan memastikan tidak ada kesalahan.',
        59 => 'Menyampaikan pesanan ke dapur dengan cepat dan akurat.',
        60 => 'Memastikan makanan dan minuman yang disajikan sesuai dengan pesanan.',
        61 => 'Menyajikan dengan cara yang sopan dan profesional.',
        62 => 'Memastikan tamu memiliki semua yang mereka butuhkan sebelum meninggalkan meja.',
        63 => 'Mengecek kebutuhan tamu secara berkala tanpa mengganggu kenyamanan mereka.',
        64 => 'Menjawab pertanyaan atau permintaan tamu dengan sopan dan sigap.',
        65 => 'Mengatasi keluhan pelanggan dengan solusi baik, laporkan ke manajer jika diperlukan.',
        66 => 'Menyajikan tagihan dengan rapi dan memastikan transaksi berjalan lancar.',
        67 => 'Mengucapkan terima kasih dan memberikan salam perpisahan kepada tamu.',
        68 => 'Membersihkan meja dan menata ulang untuk tamu berikutnya.',
        69 => 'Memeriksa kebersihan restoran dan memastikan semua peralatan dalam keadaan baik ditempat semula.',
        70 => 'Membersihkan meja, kursi, peralatan makan, dan area restoran serta tertata rapi.',
        71 => 'Memeriksa kebersihan restoran dan memastikan semua peralatan dalam keadaan baik.',
        72 => 'Melaporkan barang yang habis atau perlu diperbaiki kepada Guru Piket.',
    ];

    public function run(): void
    {
        if (! Schema::hasTable('REF_ELEMEN_KOMPETENSI_COFFEESH')
            && ! Schema::hasTable('ref_elemen_kompetensi_coffeesh')) {
            $this->command?->warn('Tabel referensi elemen kompetensi coffeeshop tidak ditemukan. Seeder dilewati.');
            return;
        }

        foreach (self::DEFAULT_REFERENCES as $referenceId => $label) {
            RefElemenKompetensiCoffeeshop::query()->updateOrCreate(
                ['ID_ELEMEN_KOMPETENSI' => $referenceId],
                ['KET_ELEMEN_KOMPETENSI' => $label],
            );
        }
    }
}
