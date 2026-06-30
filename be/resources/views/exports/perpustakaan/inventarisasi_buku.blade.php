<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Inventarisasi Buku</title>
    <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 14px; color: #000; line-height: 1.5; margin: 20px 30px; }
        .title-doc { text-align: center; margin-bottom: 30px; font-size: 18px; font-weight: bold; text-transform: uppercase; }
        .section-title { font-weight: bold; margin-top: 20px; font-size: 14px; }
        .content-indent { margin-left: 20px; text-align: justify; }
        table.identitas { width: 100%; margin-bottom: 20px; border: none; }
        table.identitas td { padding: 4px 5px; vertical-align: top; border: none; }
        .table-laporan { width: 100%; border-collapse: collapse; table-layout: fixed; margin-top: 10px; margin-bottom: 20px; font-size: 9px; line-height: 1.25; }
        .table-laporan th, .table-laporan td { border: 1px solid #000; padding: 4px; text-align: center; vertical-align: middle; word-wrap: break-word; overflow-wrap: break-word; }
        .table-laporan th { background-color: #f2f2f2; font-weight: bold; }
        .table-laporan .keterangan-cell { text-align: left; vertical-align: top; font-size: 8.5px; line-height: 1.25; }
        .text-center { text-align: center; }
        ol { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; }
        .ttd-container { width: 100%; margin-top: 40px; }
        .ttd-box { width: 50%; float: left; text-align: left; padding-left: 20px; }
        .ttd-box.right { float: right; padding-left: 40px; }
        .clear { clear: both; }
        .page-break { page-break-after: always; }
        .watermark { position: fixed; top: 25%; left: 20%; width: 60%; opacity: 0.1; z-index: -1000; }
    </style>
</head>
<body>
    @if(file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif
    
    <div class="title-doc">LAPORAN INVENTARISASI DAN<br>KATALOGISASI BUKU BARU</div>

    <table class="identitas" style="width: 60%;">
        <tr><td width="30%">Perpustakaan</td><td width="5%">:</td><td><strong>WIGATY LIBRARY</strong></td></tr>
        <tr><td>Tahun/Periode</td><td>:</td><td>{{ $periodeTeks }}</td></tr>
    </table>

    <div class="section-title">A. Pendahuluan</div>
    <div class="content-indent">
        <p>Perpustakaan sebagai pusat sumber belajar memiliki peran penting dalam menyediakan bahan bacaan yang relevan bagi siswa, guru, dan seluruh warga sekolah. Untuk mendukung kegiatan literasi dan pembelajaran, perpustakaan melakukan kegiatan <strong>inventarisasi dan katalogisasi buku baru</strong> yang diperoleh melalui pembelian, hibah, atau sumbangan.</p>
        <p>Kegiatan ini bertujuan untuk mendata, mengolah, serta menata buku agar mudah ditemukan dan dimanfaatkan oleh pemustaka.</p>
    </div>

    <div class="section-title">B. Tujuan Kegiatan</div>
    <div class="content-indent">
        <ol>
            <li>Mendata buku baru yang masuk ke perpustakaan.</li>
            <li>Memberikan nomor inventaris pada setiap buku.</li>
            <li>Melakukan proses katalogisasi agar buku mudah dicari dalam sistem perpustakaan.</li>
            <li>Menata buku sesuai dengan klasifikasi yang berlaku.</li>
            <li>Menambah koleksi bahan pustaka untuk mendukung kegiatan belajar.</li>
        </ol>
    </div>

    <div class="section-title">C. Waktu dan Tempat</div>
    <div class="content-indent">
        <table class="identitas" style="width: 80%; margin-left: 0;">
            <tr><td width="30%">Hari/Tanggal</td><td width="5%">:</td><td>{{ $tanggal }}</td></tr>
            <tr><td>Tempat</td><td>:</td><td>Perpustakaan <strong>WIGATY LIBRARY</strong></td></tr>
        </table>
    </div>

    <!-- Halaman 2 -->

    <div class="section-title">D. Kegiatan yang Dilakukan</div>
    <div class="content-indent">
        <p style="margin-top:0;">Kegiatan inventarisasi dan katalogisasi buku baru meliputi beberapa tahap berikut:</p>
        <ol>
            <li><strong>Penerimaan Buku</strong><br>Buku baru diterima dari pembelian, hibah, atau sumbangan.</li>
            <li><strong>Pencatatan Inventaris</strong><br>Setiap buku dicatat dalam buku inventaris atau sistem perpustakaan dengan mencantumkan nomor inventaris.</li>
            <li><strong>Katalogisasi Buku</strong><br>Buku diolah dengan mencatat data bibliografi seperti judul, pengarang, penerbit, tahun terbit, dan klasifikasi.</li>
            <li><strong>Pemberian Label dan Barcode</strong><br>Buku diberi label nomor panggil serta barcode untuk memudahkan peminjaman.</li>
            <li><strong>Pelapisan dan Stempel Buku</strong><br>Buku diberi stempel perpustakaan dan dilapisi sampul pelindung.</li>
            <li><strong>Penataan Buku di Rak</strong><br>Buku ditempatkan di rak sesuai dengan klasifikasi.</li>
        </ol>
    </div>

    <div class="section-title">E. Hasil Kegiatan</div>
    <div class="content-indent">
        <p style="margin-top:0;">Berikut adalah tabel hasil inventarisasi buku baru.</p>
    </div>

    <table class="table-laporan">
        <thead>
            <tr>
                <th width="4%">No</th>
                <th width="8%">Tanggal<br>Masuk</th>
                <th width="10%">No<br>Inventaris</th>
                <th width="16%">Judul<br>Buku</th>
                <th width="11%">Pengarang</th>
                <th width="10%">Penerbit</th>
                <th width="6%">Tahun</th>
                <th width="10%">Klasifikasi</th>
                <th width="5%">Jumlah</th>
                <th width="20%">Keterangan</th>
            </tr>
        </thead>
        <tbody>
            @php $totalBuku = 0; @endphp
            @forelse($data as $index => $row)
            @php
                $totalBuku += (int) ($row->JUMLAH_EKSEMPLAR ?? 0);
                $kategoriBuku = $row->refKoleksis?->pluck('DESKRIPSI_KATEGORI')->filter()->implode(', ');
            @endphp
            <tr>
                <td>{{ $index + 1 }}</td>
                <td>{{ \Carbon\Carbon::parse($row->TGL_MASUK_KOLEKSI)->format('d/m/Y') }}</td>
                <td>{{ $row->ISBN }}</td>
                <td style="text-align: left;">{{ $row->JUDUL_KOLEKSI }}</td>
                <td style="text-align: left;">{{ $row->PENGARANG }}</td>
                <td style="text-align: left;">{{ $row->PENERBIT }}</td>
                <td>{{ $row->TAHUN }}</td>
                <td>{{ $kategoriBuku ?: '-' }}</td>
                <td>{{ $row->JUMLAH_EKSEMPLAR }}</td>
                <td class="keterangan-cell">{{ $row->KETERANGAN_BUKU ?? '' }}</td>
            </tr>
            @empty
            <tr>
                <td colspan="10">Tidak ada buku baru pada periode ini.</td>
            </tr>
            @endforelse
        </tbody>
    </table>

    <div class="content-indent">
        <p>Total Buku Baru : {{ $totalBuku }} Eksemplar</p>
    </div>

    <div class="section-title">F. Kesimpulan</div>
    <div class="content-indent">
        <p>Kegiatan inventarisasi dan katalogisasi buku baru telah dilaksanakan dengan baik. Buku-buku yang diterima telah didata, diberi nomor inventaris, dikatalogkan, serta ditata di rak perpustakaan sehingga siap dimanfaatkan oleh pemustaka untuk mendukung kegiatan pembelajaran dan literasi di sekolah.</p>
    </div>

    <!-- Halaman 3 -->
    <div class="page-break"></div>

    <div class="section-title">G. Penutup</div>
    <div class="content-indent">
        <p>Demikian laporan kegiatan inventarisasi dan katalogisasi buku baru ini dibuat sebagai dokumentasi kegiatan pengelolaan perpustakaan.</p>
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
