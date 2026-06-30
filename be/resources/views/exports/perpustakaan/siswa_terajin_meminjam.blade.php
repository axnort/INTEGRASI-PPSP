<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Siswa Terajin Meminjam Buku</title>
    <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 14px; color: #000; line-height: 1.5; margin: 20px 30px; }
        .title-doc { text-align: center; margin-bottom: 30px; font-size: 18px; font-weight: bold; }
        .section-title { font-weight: bold; margin-top: 20px; font-size: 14px; }
        .content-indent { margin-left: 20px; text-align: justify; }
        table.identitas { width: 100%; margin-left: 20px; margin-bottom: 20px; border: none; }
        table.identitas td { padding: 4px 5px; vertical-align: top; border: none; }
        .table-laporan { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; }
        .table-laporan th, .table-laporan td { border: 1px solid #000; padding: 6px; text-align: center; }
        .table-laporan th { background-color: #f2f2f2; text-align: center; }
        .text-center { text-align: center; }
        ol { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; }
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
    <!-- Devin - menampilkan logo sekolah sebagai watermark jika server mendukung render PNG -->
    @if(extension_loaded('gd') && file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif
    
    <div class="title-doc">LAPORAN SISWA TERAJIN MEMINJAM BUKU</div>

    <div class="section-title">PERPUSTAKAAN WIGATY LIBRARY</div>
    
    <div class="section-title">A. Identitas Perpustakaan</div>
    <table class="identitas">
        <tr><td width="25%">Nama Perpustakaan</td><td width="3%">:</td><td>WIGATY LIBRARY</td></tr>
        <tr><td>Nama Sekolah</td><td>:</td><td>SMK BOPKRI 2 YOGYAKARTA</td></tr>
        <tr><td>Alamat Sekolah</td><td>:</td><td>Jalan Kapten Laut Samadikun 6 Wirogunan Mergangsan<br>Yogyakarta 55151</td></tr>
        <tr><td>Tahun Ajaran</td><td>:</td><td>{{ $tahunAjaran }}</td></tr>
        <tr><td>Periode Penilaian</td><td>:</td><td>{{ $periodePenilaian }}</td></tr>
    </table>

    <div class="section-title">B. Latar Belakang</div>
    <div class="content-indent">
        <p>Program pemilihan siswa terajin meminjam buku merupakan salah satu upaya perpustakaan dalam meningkatkan minat baca siswa. Melalui kegiatan ini, perpustakaan memberikan apresiasi kepada siswa yang aktif memanfaatkan layanan peminjaman buku sebagai sumber belajar dan pengetahuan.</p>
    </div>

    <div class="section-title">C. Tujuan Kegiatan</div>
    <div class="content-indent">
        <ol>
            <li>Meningkatkan minat baca siswa.</li>
            <li>Mendorong siswa untuk lebih aktif memanfaatkan perpustakaan.</li>
            <li>Memberikan apresiasi kepada siswa yang rajin meminjam buku.</li>
            <li>Menumbuhkan budaya literasi di lingkungan sekolah.</li>
        </ol>
    </div>

    <div class="section-title">D. Kriteria Penilaian</div>
    <div class="content-indent">
        <p>Penentuan siswa terajin meminjam buku didasarkan pada beberapa kriteria berikut:</p>
        <ol>
            <li>Jumlah buku yang dipinjam dalam periode tertentu.</li>
            <li>Ketepatan waktu dalam pengembalian buku.</li>
            <li>Keaktifan dalam memanfaatkan layanan perpustakaan.</li>
        </ol>
    </div>

    <!-- Halaman 2 -->
    <div class="page-break"></div>

    <div class="section-title">E. Data Siswa Terajin Meminjam Buku</div>
    <table class="table-laporan">
        <thead>
            <tr>
                <th width="5%">No</th>
                <th width="35%">Nama Siswa</th>
                <th width="15%">NISN</th>
                <th width="15%">Kelas</th>
                <th width="15%">Jumlah Buku<br>Dipinjam</th>
                <th width="15%">Periode</th>
            </tr>
        </thead>
        <tbody>
            @forelse($data as $index => $row)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td>{{ $row->NAMA_SISWA_TETAP ?? 'Anonim' }}</td>
                <td class="text-center">{{ $row->NISN_SISWA ?? '-' }}</td>
                <td class="text-center">{{ $row->kode_kelas ?? '-' }}</td>
                <td class="text-center">{{ $row->total_peminjaman }}</td>
                <td class="text-center">{{ $semester }}</td>
            </tr>
            @empty
            <tr><td colspan="6" class="text-center">Tidak ada data peminjaman untuk periode ini.</td></tr>
            @endforelse
        </tbody>
    </table>

    <div class="section-title">F. Hasil Kegiatan</div>
    <div class="content-indent">
        <p>Berdasarkan data peminjaman buku pada periode ini, siswa yang paling aktif meminjam buku adalah sebagai berikut:</p>
        <ol style="list-style-type: none; padding-left: 0;">
            @for ($i = 0; $i < min(3, count($data)); $i++)
                <li>Juara {{ $i + 1 }} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;: {{ $data[$i]->NAMA_SISWA_TETAP ?? 'Anonim' }}</li>
            @endfor
            @if(count($data) == 0)
                <li>Belum ada data juara untuk periode ini.</li>
            @endif
        </ol>
    </div>

    <div class="section-title">G. Kesimpulan</div>
    <div class="content-indent">
        <p>Program siswa terajin meminjam buku dapat menjadi salah satu strategi untuk meningkatkan budaya membaca di sekolah. Melalui kegiatan ini, siswa lebih termotivasi untuk mengunjungi perpustakaan dan memanfaatkan koleksi buku yang tersedia.</p>
    </div>

    <div class="section-title">H. Rekomendasi</div>
    <div class="content-indent">
        <ol>
            <li>Program ini dapat dilaksanakan secara rutin setiap bulan atau semester.</li>
            <li>Memberikan penghargaan berupa sertifikat atau hadiah kepada siswa terpilih.</li>
            <li>Mengumumkan siswa terajin melalui papan pengumuman atau media sekolah.</li>
        </ol>
    </div>

    <!-- Halaman 3 -->
    <div class="page-break"></div>

    <div class="section-title">I. Penutup</div>
    <div class="content-indent">
        <p>Demikian laporan siswa terajin meminjam buku ini dibuat sebagai bentuk dokumentasi kegiatan perpustakaan.</p>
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
