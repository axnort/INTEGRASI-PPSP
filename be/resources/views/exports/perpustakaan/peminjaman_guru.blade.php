<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Peminjaman Buku Guru</title>
    <style>
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 12pt;
            color: #000;
            line-height: 1.45;
            margin: 24px 20px;
        }
        .title-doc {
            text-align: center;
            font-size: 18pt;
            font-weight: bold;
            text-transform: uppercase;
            margin-bottom: 35px;
        }
        .header-line {
            width: 100%;
            margin-bottom: 18px;
            font-size: 12pt;
        }
        .header-line td {
            vertical-align: top;
            padding: 0;
        }
        .section-title {
            font-weight: bold;
            margin-top: 14px;
            margin-bottom: 4px;
        }
        .content-indent {
            margin-left: 18px;
            text-align: justify;
        .content-indent p {
            margin: 0 0 8px 0;
        }
        .paragraph-indent {
            text-indent: 32px;
        }
        .content-indent ul {
            margin: 4px 0 8px 18px;
            padding: 0;
        }
        .content-indent li {
            margin-bottom: 3px;
        }
        .table-laporan {
            width: 100%;
            border-collapse: collapse;
            margin-top: 8px;
            margin-bottom: 14px;
            table-layout: fixed;
            font-size: 10pt;
        }
        .table-laporan th,
        .table-laporan td {
            border: 1px solid #000;
            padding: 3px;
            vertical-align: top;
            word-wrap: break-word;
        }
        .table-laporan th {
            text-align: center;
            font-weight: bold;
        }
        .text-center {
            text-align: center;
        }
        .table-laporan td {
            overflow-wrap: break-word;
        }
        .ttd-container {
            width: 100%;
            margin-top: 28px;
        }
        .ttd-box {
            width: 50%;
            float: left;
            text-align: left;
        }
        .ttd-box.right {
            float: right;
            text-align: right;
        }
        .clear {
            clear: both;
        }
        .watermark {
            position: fixed;
            top: 26%;
            left: 20%;
            width: 60%;
            opacity: 0.09;
            z-index: -1000;
        }
    </style>
</head>
<body>
    @if(file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif

    @php
        $rows = collect($data)->values();

        $formatDate = function ($value) {
            if (empty($value)) {
                return '';
            }

            try {
                return \Carbon\Carbon::parse($value)->locale('id')->translatedFormat('d F Y');
            } catch (\Throwable $e) {
                return (string) $value;
            }
        };
    @endphp

    <div class="title-doc">Laporan Peminjaman Buku Guru</div>

    <div class="header-line">
        <p>
            <strong>Perpustakaan</strong> WIGATY LIBRARY
        </p>

        <p>
            <strong>Periode :</strong> {{ $periodeLaporan }}
        </p>
    </div>

    <div class="section-title">A. Pendahuluan</div>
    <div class="content-indent">
        <p class="paragraph-indent">
            Perpustakaan sekolah merupakan pusat sumber belajar yang menyediakan berbagai koleksi buku untuk mendukung kegiatan pembelajaran. Selain melayani siswa, perpustakaan juga memberikan layanan peminjaman buku kepada guru sebagai bahan referensi dalam proses pembelajaran, pengembangan materi ajar, serta peningkatan kompetensi profesional.
        </p>

        <p class="paragraph-indent">
            Kegiatan peminjaman buku khusus guru ini dilakukan secara teratur dan dicatat sebagai bagian dari administrasi perpustakaan.
        </p>
    </div>

    <div class="section-title">B. Tujuan</div>
    <div class="content-indent">
        <ol>
            <li>Mendukung kegiatan pembelajaran guru dengan menyediakan sumber referensi yang relevan.</li>
            <li>Meningkatkan pemanfaatan koleksi perpustakaan oleh guru.</li>
            <li>Mendokumentasikan kegiatan peminjaman buku oleh guru secara tertib dan sistematis.</li>
            <li>Mengetahui tingkat penggunaan koleksi perpustakaan oleh tenaga pendidik.</li>
        </ol>
    </div>

    <div class="section-title">C. Waktu Pelaksanaan</div>
    <div class="content-indent">
        <p>
            Periode laporan: {{ $periodeLaporan }}<br>
            Tempat: {{ $tempat }}
        </p>
    </div>

    <div class="section-title">D. Data Peminjaman Buku Guru</div>
    <table class="table-laporan">
        <thead>
            <tr>
                <th width="4%">No</th>
                <th width="12%">Tanggal Pinjam</th>
                <th width="14%">Nama Guru</th>
                <th width="12%">Mata Pelajaran</th>
                <th width="19%">Judul Buku</th>
                <th width="12%">Pengarang</th>
                <th width="11%">No Inventaris / Barcode</th>
                <th width="10%">Tanggal Kembali</th>
                <th width="6%">Keterangan</th>
            </tr>
        </thead>

        <tbody>
            @foreach($rows as $index => $row)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td class="text-center">{{ $formatDate($row['tgl_pinjam']) }}</td>
                <td class="text-center">{{ $row['nama_guru'] ?? '' }}</td>
                <td class="text-center">{{ $row['mata_pelajaran'] ?? '' }}</td>
                <td class="text-center">{{ $row['judul_buku'] ?? '' }}</td>
                <td class="text-center">{{ $row['pengarang'] ?? '' }}</td>
                <td class="text-center">{{ $row['barcode'] ?? '' }}</td>
                <td class="text-center">{{ $formatDate($row['tgl_kembali']) }}</td>
                <td class="text-center">{{ $row['keterangan'] ?? '' }}</td>
            </tr>
        @endforeach
        </tbody>
    </table>
    <div class="content-indent">
        <p>
            Jumlah Guru yang Meminjam: {{ $totalGuru }} orang<br>
            Jumlah Buku Dipinjam: {{ $totalBuku }} eksemplar
        </p>
    </div>

    <div class="section-title">E. Hasil Kegiatan</div>
    <div class="content-indent">
        <p class="paragraph-indent">
            Berdasarkan data peminjaman buku selama periode laporan, diketahui bahwa guru memanfaatkan koleksi perpustakaan sebagai sumber referensi dalam mendukung kegiatan pembelajaran di kelas. Buku yang dipinjam meliputi buku referensi mata pelajaran, buku pengembangan profesi guru, serta buku literasi umum.
        </p>

        <p class="paragraph-indent">
            Kegiatan ini menunjukkan bahwa perpustakaan berperan aktif dalam mendukung peningkatan kualitas pembelajaran di sekolah.
        </p>
    </div>

    <div class="section-title">F. Kesimpulan</div>
    <div class="content-indent">
        <p class="paragraph-indent">
            Layanan peminjaman buku khusus guru berjalan dengan baik dan tertib. Pencatatan peminjaman dilakukan secara sistematis sehingga memudahkan dalam pemantauan pengembalian buku serta pengelolaan koleksi perpustakaan.
        </p>
    </div>

    <div class="section-title">G. Penutup</div>
    <div class="content-indent">
        <p class="paragraph-indent">
            Demikian laporan peminjaman buku khusus guru ini dibuat sebagai dokumentasi kegiatan layanan perpustakaan dan sebagai bahan evaluasi dalam pengelolaan perpustakaan sekolah.
        </p>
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
