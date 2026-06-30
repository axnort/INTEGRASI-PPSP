<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Jumlah Kunjungan Per Bulan</title>
    <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 14px; color: #000; line-height: 1.5; margin: 20px 30px; }
        .title-doc { text-align: center; margin-bottom: 30px; font-size: 18px; font-weight: bold; }
        .section-title { font-weight: bold; margin-top: 20px; font-size: 14px; }
        .content-indent { margin-left: 20px; text-align: justify; }
        table.identitas { width: 100%; margin-left: 20px; margin-bottom: 20px; border: none; }
        table.identitas td { padding: 4px 5px; vertical-align: top; border: none; }
        .table-laporan { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; }
        .table-laporan th, .table-laporan td { border: 1px solid #000; padding: 6px; text-align: left; }
        .table-laporan th { background-color: #f2f2f2; text-align: center; }
        .text-center { text-align: center; }
        ol { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; }
        ul { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; list-style-type: none; }
        ul li::before { content: "•"; position: absolute; margin-left: -15px; }
        .ttd-container { width: 100%; margin-top: 40px; }
        .ttd-box { width: 50%; float: left; text-align: left; padding-left: 20px; }
        .ttd-box.right { float: right; padding-left: 40px; }
        .clear { clear: both; }
        .page-break { page-break-after: always; }
        /* Devin - styling untuk watermark logo sekolah */
        .watermark { position: fixed; top: 25%; left: 20%; width: 60%; opacity: 0.1; z-index: -1000; }
    </style>
</head>
<body>
    <!-- Devin - menampilkan logo sekolah sebagai watermark jika ada -->
    @if(file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif
    
    <div class="title-doc">LAPORAN JUMLAH KUNJUNGAN PERPUSTAKAAN PER BULAN</div>

    <div class="section-title">PERPUSTAKAAN WIGATY LIBRARY</div>
    
    <div class="section-title">A. Identitas Perpustakaan</div>
    <table class="identitas">
        <tr><td width="25%">Nama Perpustakaan</td><td width="3%">:</td><td>WIGATY LIBRARY</td></tr>
        <tr><td>Nama Sekolah</td><td>:</td><td>SMK BOPKRI 2 YOGYAKARTA</td></tr>
        <tr><td>Alamat Sekolah</td><td>:</td><td>Jalan Kapten Laut Samadikun 6 Wirogunan Mergangsan<br>Yogyakarta 55151</td></tr>
        <tr><td>Tahun Ajaran</td><td>:</td><td>{{ $tahunAjaran }}</td></tr>
    </table>

    <div class="section-title">B. Latar Belakang</div>
    <div class="content-indent">
        <p>Laporan kunjungan ini disusun untuk memantau tingkat pemanfaatan fasilitas perpustakaan oleh warga sekolah. Data ini berfungsi sebagai indikator keaktifan siswa dalam mengunjungi perpustakaan untuk mengakses sumber belajar dan pengetahuan.</p>
    </div>

    <div class="section-title">C. Tujuan Kegiatan</div>
    <div class="content-indent">
        <ol>
            <li>Memantau jumlah kunjungan siswa ke perpustakaan setiap bulan.</li>
            <li>Mengevaluasi efektivitas layanan perpustakaan dalam menarik minat pengunjung.</li>
            <li>Menjadi dasar pengambilan keputusan untuk pengembangan koleksi dan fasilitas.</li>
        </ol>
    </div>

    <!-- Halaman 2 -->
    <div class="page-break"></div>

    <div class="section-title">D. Data Kunjungan Bulanan</div>
    <table class="table-laporan">
        <thead>
            <tr>
                <th width="10%">No</th>
                <th width="45%">Bulan</th>
                <th width="45%">Jumlah Kunjungan</th>
            </tr>
        </thead>
        <tbody>
            @foreach($data as $index => $row)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td>{{ $row['bulan'] }}</td>
                <td class="text-center">{{ $row['jumlah'] }}</td>
            </tr>
            @endforeach
        </tbody>
    </table>

    <div class="section-title">E. Kesimpulan</div>
    <div class="content-indent">
        <p>Melalui pemantauan jumlah kunjungan secara rutin, pihak perpustakaan dapat melihat pola aktivitas literasi di lingkungan sekolah. Kenaikan jumlah kunjungan menunjukkan peningkatan motivasi siswa untuk memanfaatkan koleksi buku yang tersedia.</p>
    </div>

    <div class="section-title">F. Rekomendasi</div>
    <div class="content-indent">
        <ol>
            <li>Melakukan analisis terhadap bulan dengan tingkat kunjungan terendah untuk membuat program literasi yang lebih menarik.</li>
            <li>Meningkatkan kenyamanan ruang perpustakaan agar jumlah pengunjung terus meningkat setiap periodenya.</li>
        </ol>
    </div>

    <!-- Halaman 3 -->
    <div class="page-break"></div>

    <div class="section-title">G. Penutup</div>
    <div class="content-indent">
        <p>Demikian laporan jumlah kunjungan perpustakaan ini dibuat sebagai bentuk dokumentasi dan evaluasi kegiatan perpustakaan.</p>
    </div>

    <div class="ttd-container">
        <div class="ttd-box">
            <p style="margin-bottom: 60px;">Mengetahui,<br>Kepala Sekolah</p>
            <p>{{ $kepalaSekolah['nama'] ?? 'Kepala Sekolah' }}<br>NIP. {{ $kepalaSekolah['nip'] ?? '-' }}</p>
        </div>
        <div class="ttd-box right" style="width:38%; text-align:left; padding-left:0; margin-left:12%; box-sizing:border-box;">
            <p style="margin-bottom: 60px;">Yogyakarta,<br>Kepala Perpustakaan</p>
            <p>{{ $kepalaPerpustakaan['nama'] ?? 'Kepala Perpustakaan' }}<br>NIP. {{ $kepalaPerpustakaan['nip'] ?? '-' }}</p>
        </div>
        <div class="clear"></div>
    </div>
</body>
</html>
