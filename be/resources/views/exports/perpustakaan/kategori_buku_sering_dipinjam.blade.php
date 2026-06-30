<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Kategori Buku Paling Sering Dipinjam</title>
    <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 14px; color: #000; line-height: 1.5; margin: 20px 30px; }
        .title-doc { text-align: center; margin-bottom: 30px; font-size: 18px; font-weight: bold; text-transform: uppercase; }
        .section-title { font-weight: bold; margin-top: 20px; font-size: 14px; }
        .content-indent { margin-left: 20px; text-align: justify; }
        ul { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; list-style-type: none; }
        ul li::before { content: "•"; position: absolute; margin-left: -15px; }
        
        table.identitas { width: 100%; margin-left: 20px; margin-bottom: 20px; border: none; }
        table.identitas td { padding: 4px 5px; vertical-align: top; border: none; }
        
        .table-laporan { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; }
        .table-laporan th, .table-laporan td { border: 1px solid #000; padding: 6px; text-align: left; }
        .table-laporan th { background-color: #f2f2f2; font-weight: bold; }
        .text-center { text-align: center; }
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

    <div class="title-doc">LAPORAN KATEGORI BUKU PALING SERING<br>DIPINJAM</div>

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
        <p>Laporan ini disusun untuk mengidentifikasi kecenderungan minat baca dan kebutuhan informasi siswa berdasarkan kategori atau jenis buku yang dipinjam. Analisis ini penting untuk memastikan koleksi perpustakaan tetap relevan dengan program keahlian dan minat pengembangan diri siswa di SMK BOPKRI 2 Yogyakarta.</p>
    </div>

    <div class="section-title">C. Tujuan Kegiatan</div>
    <div class="content-indent">
        <ol>
            <li>Memetakan kategori buku yang paling banyak diminati oleh pengguna perpustakaan.</li>
            <li>Memberikan gambaran mengenai distribusi peminjaman buku per kategori.</li>
            <li>Menjadi dasar pertimbangan dalam pengadaan koleksi buku baru agar lebih tepat sasaran.</li>
        </ol>
    </div>

    <!-- Halaman 2 bisa diset pakai css page-break di dalam thead/body opsional. Untuk sekarang kita buat flow natural saja -->
    <div class="section-title">D. Data Persentase Peminjaman Berdasarkan Kategori</div>
    <div class="content-indent">
        <p style="font-style:italic; margin-top:0;">Keterangan: Tabel diurutkan berdasarkan persentase tertinggi.</p>
    </div>

    <table class="table-laporan" style="page-break-inside: auto;">
        <thead>
            <tr>
                <th width="10%">No</th>
                <th width="60%">Jenis / Kategori Buku</th>
                <th width="30%">Persentase (%)</th>
            </tr>
        </thead>
        <tbody>
            @forelse($data as $index => $row)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td>{{ $row['nama'] }}</td>
                <td>{{ $row['persentase'] }}%</td>
            </tr>
            @empty
            <tr>
                <td colspan="3" class="text-center">Tidak ada data peminjaman buku pada periode ini.</td>
            </tr>
            @endforelse
            <tr>
                <td colspan="2" style="font-weight:bold; text-align:left; padding-left:15px;">Total</td>
                <td style="font-weight:bold;">{{ $totalPersen }}%</td>
            </tr>
        </tbody>
    </table>

    <div class="section-title">E. Kesimpulan</div>
    <div class="content-indent">
        <p>Berdasarkan data di atas, dapat disimpulkan kategori buku yang menjadi prioritas utama siswa dalam mendukung kegiatan belajar mengajar maupun literasi mandiri. Kategori dengan persentase tertinggi menunjukkan fokus minat utama warga sekolah pada periode ini.</p>
    </div>

    <div class="section-title">F. Rekomendasi</div>
    <div class="content-indent">
        <ul>
            <li style="position:relative;"><span style="position: absolute; left: -15px;">•</span>Menambah jumlah eksemplar atau judul baru pada kategori buku yang memiliki persentase peminjaman tertinggi.</li>
            <li style="position:relative;"><span style="position: absolute; left: -15px;">•</span>Melakukan promosi atau kegiatan literasi khusus untuk kategori buku yang masih memiliki persentase peminjaman rendah guna pemerataan wawasan.</li>
        </ul>
    </div>

    <div class="section-title">G. Penutup</div>
    <div class="content-indent">
        <p>Demikian laporan analisis kategori buku ini dibuat sebagai bahan evaluasi dan pengembangan perpustakaan ke depannya.</p>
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
