<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Distribusi Kunjungan Berdasarkan Hari</title>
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

    <div class="title-doc">LAPORAN DISTRIBUSI KUNJUNGAN<br>BERDASARKAN HARI</div>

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
            <td style="vertical-align: top; padding: 2px 0;">Hari/Tanggal</td>
            <td style="vertical-align: top; padding: 2px 0;">:</td>
            <td style="vertical-align: top; padding: 2px 0;">{{ $hariTanggal }}</td>
        </tr>
    </table>

    <div class="section-title">B. Latar Belakang</div>
    <div class="content-indent">
        <p>Laporan ini disusun untuk mendokumentasikan statistik kunjungan harian siswa ke perpustakaan. Dengan memantau distribusi kunjungan, perpustakaan dapat mengevaluasi efektivitas layanan dalam menumbuhkan budaya literasi di lingkungan sekolah.</p>
    </div>

    <div class="section-title">C. Tujuan Kegiatan</div>
    <div class="content-indent">
        <ol>
            <li>Menganalisis kepadatan kunjungan siswa setiap harinya.</li>
            <li>Mendorong siswa untuk lebih aktif memanfaatkan fasilitas perpustakaan.</li>
            <li>Sebagai bahan evaluasi pengembangan layanan perpustakaan ke depannya.</li>
        </ol>
    </div>

    <div class="section-title">D. Data Distribusi Kunjungan</div>
    <div class="content-indent">
        <p style="font-style:italic; margin-top:0;">Keterangan: Tabel memuat daftar siswa yang melakukan kunjungan ke perpustakaan beserta waktu kunjungannya.</p>
    </div>

    <table class="table-laporan" style="page-break-inside: auto;">
        <thead>
            <tr>
                <th width="8%" class="text-center">No</th>
                <th width="32%" class="text-center">Nama Siswa</th>
                <th width="20%" class="text-center">NISN</th>
                <th width="20%" class="text-center">Presensi Masuk</th>
                <th width="20%" class="text-center">Presensi Keluar</th>
            </tr>
        </thead>
        <tbody>
            @forelse($data as $index => $row)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td style="text-align: left;">{{ optional($row->mstSiswa)->NAMA_SISWA_TETAP ?? '-' }}</td>
                <td class="text-center">{{ optional($row->mstSiswa)->NISN_SISWA ?? '-' }}</td>
                <td class="text-center">{{ \Carbon\Carbon::parse($row->START_KUNJUNGAN)->format('H:i') }}</td>
                <td class="text-center">{{ $row->END_KUNJUNGAN ? \Carbon\Carbon::parse($row->END_KUNJUNGAN)->format('H:i') : '-' }}</td>
            </tr>
            @empty
            <tr>
                <td colspan="5" class="text-center">Belum ada kunjungan pada hari ini.</td>
            </tr>
            @endforelse
        </tbody>
    </table>

    <div class="section-title">E. Penutup</div>
    <div class="content-indent">
        <p>Demikian laporan distribusi kunjungan harian ini dibuat untuk digunakan sebagai bahan laporan dan evaluasi perpustakaan.</p>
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
