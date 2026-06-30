<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Berita Acara Pemusnahan Buku Perpustakaan</title>
    <style>
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 12px;
            color: #000;
            line-height: 1.5;
            margin: 20px 30px;
        }

        .nomor {
            text-align: left;
            margin: 20px 0;
            font-size: 12px;
        }
        .content p {
            text-indent: 0;
            margin: 0 0 18px 70px;
            text-align: justify;
            max-width: 620px;
        }

        .title-doc {
            text-align: center;
            margin-bottom: 20px;
            font-size: 20px;
            font-weight: bold;
            text-transform: uppercase;
            line-height: 1.4;
        }

        .nomor {
            text-align: left;
            margin-bottom: 20px;
            font-size: 12px;
        }

        .content {
            text-align: justify;
        }

        .content p {
            text-indent: 0;
            margin: 0 0 8px 0;
            text-align: left;
        }

        .section-title {
            font-size: 14px;
            font-weight: bold;
            margin-top: 16px;
            margin-bottom: 8px;
        }

        .metode-box {
            margin-top: 10px;
            margin-bottom: 16px;
        }

        .metode-box p {
            margin-bottom: 8px;
            text-align: left;
        }

        .check-item {
            margin-left: 20px;
            margin-bottom: 6px;
            text-align: left;
        }

        ol {
            margin-top: 0;
            margin-bottom: 0;
            padding-left: 24px;
        }

        li {
            margin-bottom: 6px;
            text-align: justify;
        }

        .table-laporan {
            width: 100%;
            border-collapse: collapse;
            margin-top: 10px;
            margin-bottom: 16px;
            font-size: 12px;
        }

        .table-laporan th,
        .table-laporan td {
            border: 1px solid #000;
            padding: 6px;
            text-align: center;
            vertical-align: top;
        }

        .table-laporan th {
            font-weight: bold;
        }

        .text-left {
            text-align: left;
        }

        .metode-box {
            margin-top: 10px;
            margin-bottom: 16px;
        }

        .metode-box p {
            margin: 0 0 4px 0;
            text-indent: 0;
        }

        .ttd-table {
            width: 100%;
            margin-top: 30px;
            border-collapse: collapse;
        }

        .ttd-table td {
            width: 33.33%;
            border: none;
            vertical-align: top;
            text-align: center;
        }

        .ttd-space {
            height: 70px;
        }

        .lampiran-title {
            margin-top: 30px;
            font-size: 14px;
            font-weight: bold;
        }

        .lampiran-subtitle {
            margin-bottom: 8px;
        }

        .watermark {
            position: fixed;
            top: 28%;
            left: 20%;
            width: 60%;
            opacity: 0.08;
            z-index: -1000;
        }

        .metode-box {
            margin-top: 10px;
            margin-bottom: 16px;
        }

        .metode-title {
            margin-bottom: 10px;
        }

        .metode-table {
            border-collapse: collapse;
            margin-left: 20px;
        }

        .metode-table td {
            padding: 3px 0;
            vertical-align: top;
            border: none;
            text-align: left;
        }

        .metode-box {
            margin-top: 10px;
            margin-bottom: 16px;
        }

        .metode-box p {
            margin: 0 0 8px 0;
        }

        .metode-item {
            margin: 4px 0;
        }

        .box {
            display: inline-block;
            width: 10px;
            height: 10px;
            border: 1px solid #000;
            margin-right: 6px;
        }
    </style>
</head>
<body>
    @if(file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif

    <div class="title-doc">
        BERITA ACARA PEMUSNAHAN BUKU<br>
        PERPUSTAKAAN
    </div>

    <div class="nomor">
        Nomor: {{ $nomorSurat }}
    </div>

    <div class="content">
        <p>
            Pada hari ini {{ $hari }},
            tanggal {{ $tanggalAngka }}
            bulan {{ $bulan }}
            tahun {{ $tahun }},
            kami yang bertanda tangan di bawah ini telah melaksanakan kegiatan
            pemusnahan koleksi buku perpustakaan yang sudah tidak layak pakai.
        </p>
    </div>

    <div class="content">
        <p>
            Pemusnahan ini dilakukan berdasarkan hasil inventarisasi dan seleksi koleksi perpustakaan
            karena kondisi buku rusak berat, tidak lengkap, usang, atau tidak dapat digunakan lagi
            sebagai bahan pustaka.
        </p>

        <p>
            Adapun buku-buku yang dimusnahkan adalah sebagai berikut:
        </p>
    </div>

    <table class="table-laporan">
        <thead>
            <tr>
                <th width="4%">No</th>
                <th width="20%">Judul Buku</th>
                <th width="14%">Pengarang</th>
                <th width="14%">Penerbit</th>
                <th width="10%">Tahun Terbit</th>
                <th width="12%">No Inventaris</th>
                <th width="8%">Jumlah</th>
                <th width="18%">Kondisi</th>
            </tr>
        </thead>
        <tbody>
            @php $totalBuku = 0; @endphp

            @forelse($data as $index => $row)
                @php
                    $copy = $row->cpKoleksi;
                    $buku = $copy?->mstKoleksiBuku;
                    $laporan = $copy?->mstKoleksiLaporan;
                    $pkl = $laporan?->pklSiswa;
                    $totalBuku += 1;
                @endphp
                <tr>
                    <td>{{ $index + 1 }}</td>

                    <td class="text-left">
                        {{ $buku->JUDUL_KOLEKSI ?? $pkl->JUDUL_LAPORAN ?? $pkl->JUDUL_PKL ?? $pkl->JUDUL ?? '-' }}
                    </td>

                    <td class="text-left">
                        {{ $buku->PENGARANG ?? $pkl->NAMA_SISWA ?? $pkl->NAMA ?? '-' }}
                    </td>

                    <td class="text-left">
                        {{ $buku->PENERBIT ?? '-' }}
                    </td>

                    <td>
                        {{ $buku->TAHUN_TERBIT ?? $buku->TAHUN ?? $pkl->TAHUN ?? '-' }}
                    </td>

                    <td>{{ $copy->ID_CP_KOLEKSI ?? '-' }}</td>
                    <td>1</td>
                    <td class="text-left">{{ $copy->STATUS_BUKU ?? 'Rusak / tidak layak pakai' }}</td>
                </tr>
            @empty
             <tr>
                    <td colspan="8">Tidak ada data buku yang dimusnahkan.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="content">
        <p>Jumlah buku yang dimusnahkan: {{ $totalBuku }} eksemplar</p>
    </div>

    <div class="metode-box">
        <p>Metode pemusnahan yang dilakukan adalah:</p>

        <div class="metode-item"><span class="box"></span> Dihancurkan / dicacah</div>
        <div class="metode-item"><span class="box"></span> Dibakar</div>
        <div class="metode-item"><span class="box"></span> Didaur ulang</div>
        <div class="metode-item"><span class="box"></span> Lainnya: ........................................</div>
    </div>

    <div class="content">
        <p>
            Demikian <strong>Berita Acara Pemusnahan Buku Perpustakaan</strong> ini dibuat dengan sebenarnya untuk dipergunakan sebagaimana mestinya.
        </p>
    </div>

    <div style="margin-top: 20px; margin-bottom: 10px;">
        Yogyakarta,
    </div>

    <table class="ttd-table">
        <tr>
            <td><strong>Mengetahui</strong></td>
            <td><strong>Petugas Perpustakaan</strong></td>
            <td><strong>Saksi</strong></td>
        </tr>
        <tr>
            <td>Kepala Sekolah</td>
            <td>Kepala Perpustakaan</td>
            <td>1. ....................</td>
        </tr>
        <tr>
            <td class="ttd-space"></td>
            <td class="ttd-space"></td>
            <td class="ttd-space"></td>
        </tr>
        <tr>
            <td>({{ $kepalaSekolah['nama'] ?? 'Kepala Sekolah' }})<br>NIP. {{ $kepalaSekolah['nip'] ?? '-' }}</td>
            <td>({{ $kepalaPerpustakaan['nama'] ?? 'Kepala Perpustakaan' }})<br>NIP. {{ $kepalaPerpustakaan['nip'] ?? '-' }}</td>
            <td>2. ....................</td>
        </tr>
    </table>
    <div style="page-break-after: always;"></div>
    <div class="lampiran-title">Lampiran (Jika Ada)</div>
    <div class="lampiran-subtitle"><strong>Daftar lengkap buku yang dimusnahkan</strong></div>

    <table class="table-laporan">
        <thead>
            <tr>
                <th width="5%">No</th>
                <th width="30%">Judul Buku</th>
                <th width="20%">Pengarang</th>
                <th width="10%">Tahun</th>
                <th width="15%">No Inventaris</th>
                <th width="10%">Jumlah</th>
            </tr>
        </thead>
        <tbody>
            @forelse($data as $index => $row)
                @php
                    $copy = $row->cpKoleksi;
                    $buku = $copy?->mstKoleksiBuku;
                    $laporan = $copy?->mstKoleksiLaporan;
                    $pkl = $laporan?->pklSiswa;
                @endphp
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td class="text-left">{{ $buku->JUDUL_KOLEKSI ?? $pkl->JUDUL_LAPORAN ?? $pkl->JUDUL_PKL ?? $pkl->JUDUL ?? '-' }}</td>
                    <td class="text-left">{{ $buku->PENGARANG ?? $pkl->NAMA_SISWA ?? $pkl->NAMA ?? '-' }}</td>
                    <td>{{ $buku->TAHUN_TERBIT ?? $buku->TAHUN ?? $pkl->TAHUN ?? '-' }}</td>
                    <td>{{ $copy->ID_CP_KOLEKSI ?? '-' }}</td>
                    <td>1</td>
                </tr>
            @empty
                <tr>
                    <td colspan="6">Tidak ada lampiran data buku yang dimusnahkan.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>
</html>
