<?php
/**
 * Template Laporan PKL SMK Si Boda (BOPKRI YOGYAKARTA)
 * Format: PHP (Web-based printable template)
 */

// Data Statis (Bisa diintegrasikan dengan database/form)
$nama_siswa = "[Masukkan Nama Lengkap]";
$nis_nisn = "[Masukkan NIS/NISN]";
$kompetensi = "[Masukkan Kompetensi Keahlian]";
$tempat_pkl = "[Masukkan Tempat PKL]";
$periode_pkl = "[Tanggal Mulai s.d Selesai]";
$tahun_pelajaran = "20___ / 20___";

$logo_path = public_path('images/logogram.png');
$logo_base64 = '';
if (file_exists($logo_path)) {
    $logo_data = file_get_contents($logo_path);
    $logo_base64 = 'data:image/png;base64,' . base64_encode($logo_data);
}
?>
<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Template Laporan PKL - SMK Si Boda</title>
    <style>
        body {
            font-family: 'Times New Roman', Times, serif;
            line-height: 1.5;
            margin: 0;
            padding: 0;
            background-color: #f4f4f4;
            color: #000;
        }
        .page {
            width: 210mm;
            min-height: 297mm;
            padding: 20mm;
            margin: 10mm auto;
            background: white;
            box-shadow: 0 0 10px rgba(0,0,0,0.1);
            box-sizing: border-box;
        }
        .page-break {
            page-break-after: always;
        }
        
        /* Cover Styling */
        .header-cover {
            text-align: center;
            margin-top: 20px;
        }
        .logo-placeholder {
            width: 150px;
            height: 180px;
            border: 2px solid #000;
            margin: 0 auto 20px auto;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: bold;
            text-align: center;
            border-radius: 10px;
            flex-direction: column;
        }
        .school-name {
            font-size: 20pt;
            font-weight: bold;
            margin: 10px 0;
        }
        .tagline {
            font-family: 'Brush Script MT', cursive, sans-serif;
            font-size: 24pt;
            margin-bottom: 40px;
        }
        .report-title {
            font-size: 18pt;
            font-weight: bold;
            margin-top: 50px;
            margin-bottom: 50px;
        }
        .student-info {
            margin: 0 auto;
            width: 80%;
        }
        .student-info table {
            width: 100%;
            font-size: 14pt;
            border-collapse: collapse;
        }
        .student-info td {
            padding: 8px 5px;
            vertical-align: bottom;
        }
        .border-bottom-line {
            border-bottom: 1px solid #000;
            width: 100%;
            display: inline-block;
        }

        /* TOC Styling */
        .toc-title {
            text-align: center;
            font-size: 14pt;
            font-weight: bold;
            margin-bottom: 30px;
        }
        .toc-list {
            list-style: none;
            padding: 0;
            font-size: 12pt;
        }
        .toc-item {
            display: flex;
            align-items: baseline;
            margin-bottom: 5px;
        }
        .toc-text {
            flex-shrink: 0;
        }
        .toc-dots {
            flex-grow: 1;
            border-bottom: 1px dotted #000;
            margin: 0 10px;
        }
        .indent-1 { padding-left: 20px; }
        
        /* Content Styling */
        h2 { font-size: 14pt; margin-top: 30px; text-transform: uppercase; }
        h3 { font-size: 12pt; margin-top: 20px; font-weight: bold; }
        p { margin-top: 5px; margin-bottom: 10px; text-align: justify; }
        
        .info-box {
            background-color: #f9f9f9;
            border-left: 4px solid #fbc02d;
            padding: 10px 15px;
            margin: 15px 0;
            font-style: italic;
        }

        .footer-note {
            text-align: center;
            font-size: 10pt;
            margin-top: 50px;
            color: #555;
            border-top: 1px solid #ccc;
            padding-top: 10px;
        }

        @media print {
            body { background: none; }
            .page { margin: 0; padding: 20mm; box-shadow: none; border: none; }
            .no-print { display: none; }
        }
    </style>
</head>
<body>

    <div class="no-print" style="text-align:center; padding: 20px; background-color: #ddd;">
        <button onclick="window.print()" style="padding: 10px 20px; font-size: 16px; cursor: pointer;">Cetak / Simpan PDF</button>
        <p><i>Tekan tombol di atas untuk mencetak atau menyimpan sebagai PDF.</i></p>
    </div>

    <!-- HALAMAN 1: COVER -->
    <div class="page page-break">
        <div class="header-cover">
            <div class="logo-placeholder" style="border: none; height: auto;">
                <?php if ($logo_path): ?>
                    <img src="<?php echo $logo_path; ?>" alt="Logo BOPKRI" style="width: 150px; height: auto; display: block; margin: 0 auto;">
                <?php else: ?>
                    <div>BOPKRI</div>
                    <div style="font-size: 30px; margin: 10px 0;">&#x1F989;</div>
                    <div>YOGYAKARTA</div>
                <?php endif; ?>
            </div>
            
            <div class="tagline">Develop Your Talents</div>
            
            <div class="report-title">
                LAPORAN<br>
                PRAKTIK KERJA LAPANGAN (PKL)
            </div>
        </div>

        <div class="student-info">
            <table>
                <tr>
                    <td width="35%">Nama Siswa</td>
                    <td width="5%">:</td>
                    <td width="60%"><span class="border-bottom-line"><?php echo $nama_siswa; ?></span></td>
                </tr>
                <tr>
                    <td>NIS / NISN</td>
                    <td>:</td>
                    <td><span class="border-bottom-line"><?php echo $nis_nisn; ?></span></td>
                </tr>
                <tr>
                    <td>Kompetensi Keahlian</td>
                    <td>:</td>
                    <td><span class="border-bottom-line"><?php echo $kompetensi; ?></span></td>
                </tr>
                <tr>
                    <td>Tempat PKL</td>
                    <td>:</td>
                    <td><span class="border-bottom-line"><?php echo $tempat_pkl; ?></span></td>
                </tr>
                <tr>
                    <td>Periode PKL</td>
                    <td>:</td>
                    <td><span class="border-bottom-line"><?php echo $periode_pkl; ?></span></td>
                </tr>
            </table>
        </div>

        <div style="text-align: center; margin-top: 80px;">
            <p style="text-align: center; font-size: 14pt; font-weight: bold; margin: 0;">TAHUN PELAJARAN</p>
            <p style="text-align: center; font-size: 14pt; font-weight: bold; margin: 0;"><?php echo $tahun_pelajaran; ?></p>
        </div>
    </div>

    <!-- HALAMAN 2: DAFTAR ISI -->
    <div class="page page-break">
        <div class="toc-title">DAFTAR ISI</div>
        <ul class="toc-list">
            <li class="toc-item"><span class="toc-text">Halaman Judul / Cover</span><span class="toc-dots"></span> i</li>
            <li class="toc-item"><span class="toc-text">Halaman Pengesahan</span><span class="toc-dots"></span> ii</li>
            <li class="toc-item"><span class="toc-text">Kata Pengantar</span><span class="toc-dots"></span> iii</li>
            <li class="toc-item"><span class="toc-text">Daftar Isi</span><span class="toc-dots"></span> iv</li>
            <li class="toc-item"><span class="toc-text">Daftar Gambar</span><span class="toc-dots"></span> v</li>
            <li class="toc-item"><span class="toc-text">Daftar Tabel</span><span class="toc-dots"></span> vi</li>
            <li style="margin-top:15px"></li>
            <li class="toc-item"><b><span class="toc-text">BAB I &ndash; PENDAHULUAN</span></b><span class="toc-dots"></span> 1</li>
            <li class="toc-item indent-1"><span class="toc-text">1.1 Latar Belakang</span><span class="toc-dots"></span> 1</li>
            <li class="toc-item indent-1"><span class="toc-text">1.2 Tujuan PKL</span><span class="toc-dots"></span> 2</li>
            <li class="toc-item indent-1"><span class="toc-text">1.3 Manfaat PKL</span><span class="toc-dots"></span> 3</li>
            <li class="toc-item indent-1"><span class="toc-text">1.4 Tempat dan Waktu Pelaksanaan</span><span class="toc-dots"></span> 4</li>
            <li style="margin-top:15px"></li>
            <li class="toc-item"><b><span class="toc-text">BAB II &ndash; GAMBARAN UMUM PERUSAHAAN / INSTANSI</span></b><span class="toc-dots"></span> 5</li>
            <li class="toc-item indent-1"><span class="toc-text">2.1 Profil Perusahaan / Instansi</span><span class="toc-dots"></span> 5</li>
            <li class="toc-item indent-1"><span class="toc-text">2.2 Visi dan Misi</span><span class="toc-dots"></span> 6</li>
            <li class="toc-item indent-1"><span class="toc-text">2.3 Struktur Organisasi</span><span class="toc-dots"></span> 7</li>
            <li class="toc-item indent-1"><span class="toc-text">2.4 Bidang Usaha / Layanan</span><span class="toc-dots"></span> 8</li>
            <li style="margin-top:15px"></li>
            <li class="toc-item"><b><span class="toc-text">BAB III &ndash; PELAKSANAAN PKL</span></b><span class="toc-dots"></span> 9</li>
            <li class="toc-item indent-1"><span class="toc-text">3.1 Deskripsi Kegiatan Harian</span><span class="toc-dots"></span> 9</li>
            <li class="toc-item indent-1"><span class="toc-text">3.2 Kompetensi yang Dipelajari</span><span class="toc-dots"></span> 12</li>
            <li class="toc-item indent-1"><span class="toc-text">3.3 Hambatan dan Solusi</span><span class="toc-dots"></span> 14</li>
            <li style="margin-top:15px"></li>
            <li class="toc-item"><b><span class="toc-text">BAB IV &ndash; PENUTUP</span></b><span class="toc-dots"></span> 16</li>
            <li class="toc-item indent-1"><span class="toc-text">4.1 Kesimpulan</span><span class="toc-dots"></span> 16</li>
            <li class="toc-item indent-1"><span class="toc-text">4.2 Saran</span><span class="toc-dots"></span> 17</li>
            <li style="margin-top:15px"></li>
            <li class="toc-item"><b><span class="toc-text">DAFTAR PUSTAKA</span></b><span class="toc-dots"></span> 18</li>
            <li class="toc-item"><b><span class="toc-text">LAMPIRAN</span></b><span class="toc-dots"></span> 19</li>
        </ul>
    </div>

    <!-- HALAMAN 3: PANDUAN PENULISAN -->
    <div class="page">
        <div style="text-align: center; font-weight: bold; font-size: 16pt; margin-bottom: 20px; border-bottom: 2px solid #000; padding-bottom: 10px;">
            PANDUAN PENULISAN LAPORAN PKL
        </div>
        <p>Panduan ini menjelaskan isi dan cara penulisan setiap bagian laporan Praktik Kerja Lapangan (PKL). Bacalah dengan teliti sebelum mulai menulis laporan.</p>

        <h3>1. HALAMAN COVER</h3>
        <p>Cover adalah halaman pertama laporan yang memuat identitas diri dan informasi PKL secara singkat. Unsur yang harus ada di cover:</p>
        <ul>
            <li>Logo SMK Si Boda BOPKRI Yogyakarta</li>
            <li>Nama lengkap siswa</li>
            <li>NIS / NISN</li>
            <li>Kompetensi Keahlian</li>
            <li>Nama tempat PKL (perusahaan / instansi)</li>
            <li>Periode pelaksanaan PKL (tanggal mulai s.d. selesai)</li>
            <li>Tahun pelajaran</li>
        </ul>
        <div class="info-box">&#128161; Cover dicetak menggunakan kertas berwarna sesuai ketentuan sekolah. Tidak ada nomor halaman di cover.</div>

        <h3>2. HALAMAN PENGESAHAN</h3>
        <p>Halaman pengesahan membuktikan bahwa laporan PKL telah diperiksa dan disetujui oleh pihak yang berwenang. Yang menandatangani:</p>
        <ul>
            <li>Pembimbing Industri (dari tempat PKL)</li>
            <li>Guru Pembimbing PKL dari sekolah</li>
            <li>Kepala Sekolah SMK Si Boda BOPKRI Yogyakarta</li>
        </ul>

        <h3>3. KATA PENGANTAR</h3>
        <p>Kata Pengantar berisi ucapan syukur kepada Tuhan Yang Maha Esa dan terima kasih kepada seluruh pihak yang telah membantu pelaksanaan PKL. Isi kata pengantar:</p>
        <ul>
            <li>Ucapan syukur kepada Tuhan</li>
            <li>Penjelasan singkat tentang laporan ini</li>
            <li>Ucapan terima kasih kepada Kepala Sekolah, Guru Pembimbing, Pembimbing Industri, orang tua, dan pihak lain yang membantu</li>
            <li>Permohonan maaf jika ada kekurangan dalam laporan</li>
        </ul>

        <h3>4. BAB I – PENDAHULUAN</h3>
        <p><b>1.1 Latar Belakang</b><br>Jelaskan alasan dilaksanakannya PKL, kaitkan dengan Kurikulum SMK yang mewajibkan siswa terjun langsung ke dunia industri. Tuliskan juga alasan memilih tempat PKL tersebut.</p>
        <p><b>1.2 Tujuan PKL</b><br>Tuliskan tujuan-tujuan yang ingin dicapai selama PKL, misalnya: menerapkan ilmu yang dipelajari di sekolah, mendapatkan pengalaman kerja nyata, dan meningkatkan kompetensi sesuai bidang keahlian.</p>
        <p><b>1.3 Manfaat PKL</b><br>Uraikan manfaat PKL bagi tiga pihak: (1) Siswa, (2) Sekolah, dan (3) Perusahaan/Instansi tempat PKL.</p>
        <p><b>1.4 Tempat dan Waktu Pelaksanaan</b><br>Cantumkan nama, alamat lengkap tempat PKL, serta tanggal mulai dan berakhirnya PKL. Sertakan juga hari dan jam kerja yang berlaku di tempat tersebut.</p>
        <div class="info-box">&#128161; Bab I ditulis minimal 3-5 halaman. Gunakan bahasa formal dan hindari singkatan yang tidak baku.</div>
    </div>

    <!-- HALAMAN 4: PANDUAN LANJUTAN -->
    <div class="page">
        <h3>5. BAB II – GAMBARAN UMUM PERUSAHAAN / INSTANSI</h3>
        <p><b>2.1 Profil Perusahaan / Instansi</b><br>Uraikan secara singkat sejarah berdirinya perusahaan/instansi, termasuk tahun berdiri, pendiri, dan perkembangannya hingga saat ini.</p>
        <p><b>2.2 Visi dan Misi</b><br>Tuliskan visi dan misi perusahaan/instansi tempat PKL secara lengkap sesuai dokumen resmi yang berlaku.</p>
        <p><b>2.3 Struktur Organisasi</b><br>Cantumkan bagan struktur organisasi perusahaan dan jelaskan tugas dan fungsi dari masing-masing bagian, terutama bagian tempat siswa ditempatkan.</p>
        <p><b>2.4 Bidang Usaha / Layanan</b><br>Jelaskan produk atau layanan utama yang dihasilkan/diberikan oleh perusahaan/instansi tersebut.</p>

        <h3>6. BAB III – PELAKSANAAN PKL</h3>
        <p><b>3.1 Deskripsi Kegiatan Harian</b><br>Ceritakan kegiatan yang dilakukan sehari-hari selama PKL. Bisa disajikan dalam bentuk jurnal harian (terlampir) atau narasi mingguan. Jelaskan pekerjaan yang dilakukan, alat/sistem yang digunakan, dan hasilnya.</p>
        <p><b>3.2 Kompetensi yang Dipelajari</b><br>Uraikan keterampilan dan pengetahuan baru yang diperoleh selama PKL. Kaitkan dengan kompetensi yang telah dipelajari di sekolah. Sertakan foto kegiatan jika tersedia.</p>
        <p><b>3.3 Hambatan dan Solusi</b><br>Ceritakan kendala yang ditemui selama PKL (teknis maupun non-teknis) dan bagaimana cara mengatasinya.</p>
        <div class="info-box">&#128161; Bab III adalah inti laporan. Tuliskan dengan jelas dan terperinci. Lampirkan foto, dokumen, atau bukti kerja nyata sebagai pendukung.</div>

        <h3>7. BAB IV – PENUTUP</h3>
        <p><b>4.1 Kesimpulan</b><br>Rangkumkan pengalaman dan hasil yang diperoleh selama PKL. Tuliskan apakah tujuan PKL yang ditetapkan di Bab I sudah tercapai.</p>
        <p><b>4.2 Saran</b><br>Berikan saran yang membangun kepada tiga pihak: (1) sekolah terkait persiapan PKL, (2) perusahaan/instansi terkait pengembangan program PKL, dan (3) siswa angkatan berikutnya.</p>

        <h3>8. DAFTAR PUSTAKA</h3>
        <p>Tuliskan semua sumber referensi yang digunakan dalam penulisan laporan, mencakup buku, modul, website resmi, dan dokumen perusahaan. Gunakan format penulisan yang konsisten (contoh: format APA atau sesuai arahan guru).</p>
        <p>Contoh format:</p>
        <div class="info-box">&#128161; Pratama, A. (2023). Panduan Praktis Administrasi Perkantoran. Jakarta: Erlangga.</div>

        <h3>9. LAMPIRAN</h3>
        <p>Lampiran berisi dokumen pendukung laporan. Setiap lampiran diberi judul dan nomor urut. Contoh lampiran yang perlu disertakan:</p>
        <ul>
            <li>Surat penerimaan PKL dari perusahaan</li>
            <li>Jurnal kegiatan harian (form yang telah ditandatangani pembimbing)</li>
            <li>Foto-foto kegiatan PKL</li>
            <li>Nilai / sertifikat dari tempat PKL</li>
            <li>Dokumen-dokumen lain yang relevan</li>
        </ul>

        <div class="footer-note">
            SMK Si Boda BOPKRI Yogyakarta | Develop Your Talents
        </div>
    </div>

</body>
</html>
