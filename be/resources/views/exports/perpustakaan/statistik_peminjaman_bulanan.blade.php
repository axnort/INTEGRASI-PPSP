<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Statistik Peminjaman Buku Bulanan</title>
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
        .text-center { text-align: center; }
        ol { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; }
        .ttd-container { width: 100%; margin-top: 40px; }
        .ttd-box { width: 50%; float: left; text-align: left; padding-left: 20px; box-sizing: border-box; }
        .ttd-box.right { float: right; padding-left: 20px; }
        .clear { clear: both; }
        .page-break { page-break-after: always; }
        .watermark { position: fixed; top: 25%; left: 20%; width: 60%; opacity: 0.1; z-index: -1000; }
    </style>
</head>
<body>
    @if(file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif

    <div class="title-doc">LAPORAN STATISTIK PEMINJAMAN BUKU<br>BULANAN</div>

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
            <td style="vertical-align: top; padding: 2px 0;">Jalan Kapten Laut Samadikun 6 Wirogunan Mergangsan Yogyakarta<br>55151</td>
        </tr>
        <tr>
            <td style="vertical-align: top; padding: 2px 0;">&bull;</td>
            <td style="vertical-align: top; padding: 2px 0;">Periode</td>
            <td style="vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0;">{{ $periodeTeks }}</td>
        </tr>
        <tr>
            <td style="vertical-align: top; padding: 2px 0;">&bull;</td>
            <td style="vertical-align: top; padding: 2px 0;">Tahun Ajaran</td>
            <td style="vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0;">{{ $tahunAjaran }}</td>
        </tr>
    </table>

    <div class="section-title">B. Latar Belakang</div>
    <div class="content-indent">
        <p>Laporan statistik peminjaman buku bulanan ini disusun untuk mendokumentasikan volume peredaran koleksi perpustakaan selama satu tahun kalender. Data ini mencerminkan tingkat literasi dan minat baca siswa dalam memanfaatkan sumber daya informasi yang tersedia di perpustakaan.</p>
    </div>

    <div class="section-title">C. Tujuan Kegiatan</div>
    <div class="content-indent">
        <ol>
            <li>Memantau tren peminjaman buku dari bulan ke bulan.</li>
            <li>Mengidentifikasi periode waktu dengan aktivitas peminjaman tertinggi dan terendah.</li>
            <li>Menjadi acuan dalam perencanaan pengadaan koleksi buku baru berdasarkan kebutuhan pengguna.</li>
        </ol>
    </div>

    <div class="section-title">D. Data Statistik Peminjaman Bulanan</div>
    <table class="table-laporan">
        <thead>
            <tr>
                <th width="15%">No</th>
                <th width="40%">Bulan</th>
                <th width="45%">Jumlah Peminjaman</th>
            </tr>
        </thead>
        <tbody>
            @php $total = 0; @endphp
            @foreach($data as $row)
            @php $total += $row['jumlah']; @endphp
            <tr>
                <td>{{ $row['no'] }}</td>
                <td>{{ $row['bulan'] }}</td>
                <td>{{ $row['jumlah'] }}</td>
            </tr>
            @endforeach
            <tr>
                <td colspan="2" style="font-weight:bold; text-align:left; padding-left:15px;">Total</td>
                <td style="font-weight:bold; text-align:center;">{{ $total }}</td>
            </tr>
        </tbody>
    </table>

    <div class="section-title">E. Kesimpulan</div>
    <div class="content-indent">
        <p>Melalui data statistik ini, perpustakaan dapat mengevaluasi efektivitas layanan sirkulasi. Konsistensi dalam pencatatan jumlah peminjaman sangat penting untuk memastikan bahwa perpustakaan tetap relevan sebagai pusat pembelajaran di SMK BOPKRI 2 Yogyakarta.</p>
    </div>

    <div class="section-title">F. Rekomendasi</div>
    <div class="content-indent">
        <ul>
            <li>Melakukan promosi buku-buku baru pada bulan-bulan dengan tren peminjaman rendah.</li>
            <li>Mengoptimalkan sistem administrasi perpustakaan agar data peminjaman tercatat dengan akurat dan cepat.</li>
        </ul>
    </div>

    <div class="section-title">G. Penutup</div>
    <div class="content-indent">
        <p>Demikian laporan statistik peminjaman buku bulanan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>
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
