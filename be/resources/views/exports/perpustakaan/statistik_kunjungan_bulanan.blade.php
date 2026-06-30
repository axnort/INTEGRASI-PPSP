<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Statistik Kunjungan Bulanan</title>
    <style>
        @page { margin: 20px 30px; }
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 14px; color: #000; line-height: 1.5; margin: 20px 30px; }
        .header { text-align: center; margin-bottom: 30px; }
        .header h1 { font-size: 18px; font-weight: bold; margin: 0; text-transform: uppercase; }
        .header h2 { font-size: 18px; font-weight: bold; margin: 15px 0 0 0; text-transform: uppercase; }
        
        .section { margin-bottom: 15px; }

        .title-doc { text-align: center; margin-bottom: 30px; font-size: 18px; font-weight: bold; text-transform: uppercase; }
        .section-title { font-weight: bold; margin-top: 20px; font-size: 14px; }
        .content-indent { margin-left: 20px; text-align: justify; }
        
        table.identitas { width: 100%; margin-left: 20px; margin-bottom: 20px; border: none; }
        table.identitas td { padding: 4px 5px; vertical-align: top; border: none; }
        
        ul, ol { margin-top: 5px; margin-bottom: 5px; padding-left: 20px; }
        ul { list-style-type: none; }
        ul li::before { content: "•"; position: absolute; margin-left: -15px; }
        
        .table-laporan { width: 100%; border-collapse: collapse; margin-top: 10px; margin-bottom: 20px; }
        .table-laporan th, .table-laporan td { border: 1px solid #000; padding: 6px; text-align: center; font-size: 14px; }
        .table-laporan th { font-weight: bold; background-color: #f2f2f2; }
        .table-laporan tfoot th { text-align: center; background-color: #fff; }
        
        .ttd-container { width: 100%; margin-top: 40px; }
        .ttd-box { width: 50%; float: left; text-align: left; padding-left: 20px; }
        .ttd-box.right { float: right; padding-left: 5px; }
        .clear { clear: both; }

        .watermark { position: fixed; top: 25%; left: 20%; width: 60%; opacity: 0.1; z-index: -1000; }
    </style>
</head>
<body>
    @if(file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif

    <div class="title-doc">LAPORAN STATISTIK KUNJUNGAN BULANAN</div>

    <div class="section-title">PERPUSTAKAAN WIGATY LIBRARY</div>

    @php
        $currentYear = \Carbon\Carbon::now()->year;
        if ($currentYear % 2 != 0) {
            $tahunAjaran = $currentYear . '/' . ($currentYear + 1);
        } else {
            $tahunAjaran = ($currentYear - 1) . '/' . $currentYear;
        }

        $namaBulan = explode(' ', $periode)[0] ?? $periode;
    @endphp

    <div class="section">
        <div class="section-title">A. Identitas Perpustakaan</div>
        <table class="identitas" cellspacing="0" cellpadding="0">
            <tr>
                <td width="3%">•</td>
                <td width="25%">Nama Perpustakaan</td>
                <td width="5%">:</td>
                <td><strong>WIGATY LIBRARY</strong></td>
            </tr>
            <tr>
                <td>•</td>
                <td>Nama Sekolah</td>
                <td>:</td>
                <td><strong>SMK BOPKRI 2 YOGYAKARTA</strong></td>
            </tr>
            <tr>
                <td>•</td>
                <td>Alamat Sekolah</td>
                <td>:</td>
                <td>Jalan Kapten Laut Samadikun 6 Wirogunan Mergangsan Yogyakarta<br>55151</td>
            </tr>
            <tr>
                <td>•</td>
                <td>Tahun Ajaran</td>
                <td>:</td>
                <td>{{ $tahunAjaran }}</td>
            </tr>
            <tr>
                <td>•</td>
                <td>Bulan</td>
                <td>:</td>
                <td>{{ $namaBulan }}</td>
            </tr>
        </table>
    </div>

    <div class="section">
        <div class="section-title">B. Latar Belakang</div>
        <div class="content-indent">
            Laporan statistik kunjungan harian ini disusun untuk mencatat kehadiran pengguna perpustakaan secara mendetail setiap harinya dalam periode satu bulan. Data ini sangat penting untuk melihat fluktuasi kunjungan siswa pada hari-hari tertentu selama jam operasional sekolah.
        </div>
    </div>

    <div class="section">
        <div class="section-title">C. Tujuan Kegiatan</div>
        <div class="content-indent">
            <ol>
                <li>Mendokumentasikan data kehadiran pengunjung harian secara akurat.</li>
                <li>Menganalisis hari-hari sibuk di perpustakaan untuk mengoptimalkan layanan staf.</li>
                <li>Menghitung total akumulasi kunjungan dalam satu bulan sebagai bahan evaluasi bulanan.</li>
            </ol>
        </div>
    </div>

    <div class="section">
        <div class="section-title">D. Data Statistik Kunjungan</div>
        <table class="table-laporan">
            <thead>
                <tr>
                    <th width="10%">No</th>
                    <th width="45%">Tanggal Kunjungan</th>
                    <th width="45%">Jumlah Kunjungan</th>
                </tr>
            </thead>
            <tbody>
                @php $total = 0; @endphp
                @forelse($data as $index => $row)
                @php $total += $row->total_kunjungan; @endphp
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td style="text-align: left; padding-left: 20px;">{{ \Carbon\Carbon::parse($row->tanggal)->locale('id')->translatedFormat('d F Y') }}</td>
                    <td>{{ $row->total_kunjungan }}</td>
                </tr>
                @empty
                <tr>
                    <td>1</td>
                    <td></td>
                    <td></td>
                </tr>
                <tr><td>2</td><td></td><td></td></tr>
                <tr><td>3</td><td></td><td></td></tr>
                <tr><td>4</td><td></td><td></td></tr>
                @endempty
            </tbody>
            <tfoot>
                <tr>
                    <th colspan="2" style="text-align: center; font-weight: bold;">Total Kunjungan</th>
                    <th style="text-align: center; font-weight: bold;">{{ $total }}</th>
                </tr>
            </tfoot>
        </table>
    </div>

    <div class="section">
        <div class="section-title">E. Kesimpulan</div>
        <div class="content-indent">
            Berdasarkan pencatatan harian di atas, total kunjungan bulan ini mencerminkan tingkat pemanfaatan sarana perpustakaan oleh para siswa dan guru. Data ini akan digunakan sebagai dasar penyusunan laporan tahunan perpustakaan.
        </div>
    </div>

    <div class="section">
        <div class="section-title">F. Penutup</div>
        <div class="content-indent">
            Demikian laporan statistik kunjungan harian ini dibuat untuk digunakan sebagai bahan dokumentasi perpustakaan SMK BOPKRI 2 Yogyakarta.
        </div>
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
