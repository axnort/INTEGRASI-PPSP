<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Peminjaman Buku Per Kelas</title>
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
        .table-laporan th, .table-laporan td { border: 1px solid #000; padding: 6px; text-align: center; }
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

    <div class="title-doc">LAPORAN PEMINJAMAN BUKU PER KELAS</div>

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
            <td style="vertical-align: top; padding: 2px 0;">{{ $periodeLaporan }}</td>
        </tr>
    </table>

    <div class="section-title">B. Latar Belakang</div>
    <div class="content-indent">
        <p>Laporan statistik peminjaman buku per kelas ini disusun untuk memantau tingkat partisipasi siswa dalam kegiatan literasi berdasarkan kelompok kelas masing-masing. Data ini memungkinkan pihak sekolah untuk melihat distribusi penggunaan layanan perpustakaan di seluruh jenjang kelas yang ada di SMK BOPKRI 2 Yogyakarta.</p>
    </div>

    <div class="section-title">C. Tujuan Kegiatan</div>
    <div class="content-indent">
        <ol>
            <li>Mengukur keaktifan meminjam buku di setiap kelas.</li>
            <li>Mengidentifikasi kelas yang memiliki tingkat literasi tinggi dalam pemanfaatan koleksi perpustakaan.</li>
            <li>Menjadi dasar evaluasi bagi wali kelas untuk terus mendorong siswanya memanfaatkan fasilitas perpustakaan.</li>
        </ol>
    </div>

    <div class="section-title">D. Data Statistik Peminjaman Per Kelas</div>
    <div class="content-indent">
        <p style="font-style:italic; margin-top:0;">Keterangan: Tabel memuat daftar kelas dan akumulasi jumlah peminjaman buku.</p>
    </div>

    <table class="table-laporan" style="page-break-inside: auto;">
        <thead>
            <tr>
                <th width="10%" class="text-center">No</th>
                <th width="50%" class="text-center">Kelas</th>
                <th width="20%" class="text-center">Jumlah Peminjaman</th>
                <th width="20%" class="text-center">Persentase</th>
            </tr>
        </thead>
        <tbody>
            @forelse($data as $index => $row)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td class="text-center">{{ $row['kelas'] }}</td>
                <td class="text-center">{{ $row['total'] }}</td>
                <td class="text-center">{{ $row['persentase'] }}%</td>
            </tr>
            @empty
            <tr>
                <td colspan="4" class="text-center">tidak ada kelas yang meminjam buku</td>
            </tr>
            @endforelse
            <tr style="background-color: #555555; color: #ffffff;">
                <td colspan="2" class="text-center" style="font-weight:bold; border-color: #000;">Total</td>
                <td class="text-center" style="font-weight:bold; border-color: #000;">{{ $totalPeminjaman }}</td>
                <td class="text-center" style="font-weight:bold; border-color: #000;">{{ $totalPersen }}%</td>
            </tr>
        </tbody>
    </table>

    <div class="section-title">E. Kesimpulan</div>
    <div class="content-indent">
        <p>Melalui data per kelas ini, perpustakaan dapat melihat pola minat baca di berbagai tingkatan. Kelas dengan jumlah peminjaman yang tinggi mencerminkan antusiasme siswa yang baik terhadap sumber belajar yang tersedia.</p>
    </div>

    <div class="section-title">F. Rekomendasi</div>
    <div class="content-indent">
        <ul>
            <li style="position:relative;"><span style="position: absolute; left: -15px;">•</span>Memberikan apresiasi atau motivasi tambahan bagi kelas-kelas yang menunjukkan angka peminjaman buku yang signifikan.</li>
            <li style="position:relative;"><span style="position: absolute; left: -15px;">•</span>Melakukan sosialisasi layanan perpustakaan yang lebih intensif pada kelas-kelas dengan tingkat peminjaman yang masih rendah.</li>
        </ul>
    </div>

    <div class="section-title">G. Penutup</div>
    <div class="content-indent">
        <p>Demikian laporan statistik peminjaman buku per kelas ini dibuat untuk digunakan sebagai bahan laporan dan evaluasi perpustakaan.</p>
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
