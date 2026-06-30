<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Daftar Buku Paling Sering Dipinjam</title>
    <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 14px; color: #000; line-height: 1.5; margin: 20px 30px; }
        .title-doc { text-align: center; margin-bottom: 30px; font-size: 18px; font-weight: bold; text-transform: uppercase; }
        .section-title { font-weight: bold; margin-top: 20px; font-size: 14px; }
        .content-indent { margin-left: 20px; text-align: justify; }
        ul { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; list-style-type: none; }
        ul li::before { content: "•"; position: absolute; margin-left: -15px; }
        .identitas-list { margin-top: 5px; margin-bottom: 20px; padding-left: 20px; }
        .identitas-list li { margin-bottom: 5px; position: relative; }
        
        table.identitas { width: 100%; margin-left: 20px; margin-bottom: 20px; border: none; }
        table.identitas td { padding: 4px 5px; vertical-align: top; border: none; }
        
        .table-laporan { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; }
        .table-laporan th, .table-laporan td { border: 1px solid #000; padding: 6px; text-align: center; }
        .table-laporan th { background-color: #f2f2f2; font-weight: bold; }
        ol { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; }
        .ttd-container { width: 100%; margin-top: 40px; }
        .ttd-box { width: 50%; float: left; text-align: left; padding-left: 20px; }
        .ttd-box.right { float: right; padding-left: 5px; }
        .clear { clear: both; }
        .page-break { page-break-after: always; }
        .watermark { position: fixed; top: 25%; left: 20%; width: 60%; opacity: 0.1; z-index: -1000; }
    </style>
</head>
<body>
    @if(file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif

    <div class="title-doc">LAPORAN DAFTAR BUKU PALING SERING<br>DIPINJAM</div>

    <div class="section-title">PERPUSTAKAAN WIGATY LIBRARY</div>
    
    <div class="section-title">A. Identitas Perpustakaan</div>
    <table class="identitas" style="width: 100%; margin-left: 20px; border: none; margin-bottom: 20px;" cellspacing="0" cellpadding="0">
        <tr>
            <td width="3%" style="vertical-align: top; padding: 2px 0;">&bull;</td>
            <td width="25%" style="vertical-align: top; padding: 2px 0;">Nama Perpustakaan</td>
            <td width="5%" style="vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0;"><strong>WIGATY LIBRARY</strong></td>
        </tr>
        <tr>
            <td style="vertical-align: top; padding: 2px 0;">&bull;</td>
            <td style="vertical-align: top; padding: 2px 0;">Nama Sekolah</td>
            <td style="vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0;"><strong>SMK BOPKRI 2 YOGYAKARTA</strong></td>
        </tr>
        <tr>
            <td style="vertical-align: top; padding: 2px 0;">&bull;</td>
            <td style="vertical-align: top; padding: 2px 0;">Alamat Sekolah</td>
            <td style="vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0;">Jalan Kapten Laut Samadikun 6 Wirogunan Mergangsan Yogyakarta 55151</td>
        </tr>
        <tr>
            <td style="vertical-align: top; padding: 2px 0;">&bull;</td>
            <td style="vertical-align: top; padding: 2px 0;">Tahun Ajaran</td>
            <td style="vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0;">{{ $tahunAjaran }}</td>
        </tr>
        <tr>
            <td style="vertical-align: top; padding: 2px 0;">&bull;</td>
            <td style="vertical-align: top; padding: 2px 0;">Periode Laporan</td>
            <td style="vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0;">{{ $periodeTeks }}</td>
        </tr>
    </table>

    <div class="section-title">B. Latar Belakang</div>
    <div class="content-indent">
        <p>Laporan ini disusun untuk mengevaluasi pemanfaatan koleksi buku perpustakaan secara spesifik berdasarkan judul buku. Dengan mengetahui judul-judul buku yang paling sering dipinjam oleh siswa, perpustakaan dapat memahami tren literasi dan referensi utama yang dibutuhkan oleh warga sekolah SMK BOPKRI 2 Yogyakarta.</p>
    </div>

    <div class="section-title">C. Tujuan Kegiatan</div>
    <div class="content-indent">
        <ol>
            <li>Mengidentifikasi judul buku yang menjadi favorit atau paling dibutuhkan oleh siswa.</li>
            <li>Memberikan data statistik mengenai frekuensi peminjaman buku per judul.</li>
            <li>Menjadi dasar pertimbangan untuk pengadaan judul buku serupa atau penambahan eksemplar pada judul yang memiliki antrean pinjam tinggi.</li>
        </ol>
    </div>

    <div class="section-title">D. Data Buku Paling Sering Dipinjam</div>
    <div class="content-indent">
        <p style="font-style:italic; margin-top:0; margin-bottom:5px;">Keterangan: Tabel diurutkan berdasarkan jumlah peminjaman tertinggi</p>
    </div>
    
    <table class="table-laporan">
        <thead>
            <tr>
                <th width="10%">No</th>
                <th width="70%">Judul Buku</th>
                <th width="20%">Jumlah Peminjaman</th>
            </tr>
        </thead>
        <tbody>
            @forelse($data->take(5) as $index => $row)
            <tr>
                <td>{{ $index + 1 }}</td>
                <td style="text-align: left;">{{ $row->judul }}</td>
                <td>{{ $row->total_peminjaman }}</td>
            </tr>
            @empty
            <tr>
                <td colspan="3">Tidak ada data peminjaman buku pada periode ini.</td>
            </tr>
            @endforelse
        </tbody>
    </table>

    <div class="section-title">E. Kesimpulan</div>
    <div class="content-indent">
        <p>Data buku yang paling sering dipinjam menunjukkan relevansi koleksi tertentu terhadap kurikulum maupun minat bakat siswa. Buku dengan intensitas peminjaman tinggi akan terus dipantau kondisinya agar tetap layak digunakan oleh peminjam berikutnya.</p>
    </div>

    <div class="section-title">F. Rekomendasi</div>
    <div class="content-indent">
        <ul>
            <li style="position:relative;"><span style="position: absolute; left: -15px;">•</span>Melakukan pemeliharaan ekstra (sampul ulang atau perbaikan) pada buku-buku yang paling sering dipinjam karena tingkat pemakaian yang tinggi.</li>
            <li style="position:relative;"><span style="position: absolute; left: -15px;">•</span>Mempertimbangkan untuk menambah jumlah eksemplar pada judul buku yang selalu habis dipinjam (out of stock).</li>
        </ul>
    </div>

    <div class="section-title">G. Penutup</div>
    <div class="content-indent">
        <p>Demikian laporan statistik buku paling sering dipinjam ini dibuat untuk dipergunakan dalam pengembangan layanan perpustakaan.</p>
    </div>

    <div class="ttd-container" style="page-break-inside: avoid;">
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
