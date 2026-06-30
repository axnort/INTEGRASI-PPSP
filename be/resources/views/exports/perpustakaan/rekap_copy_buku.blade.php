<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Rekap Copy Buku</title>
    <style>
        body { font-family: 'Helvetica', 'Arial', sans-serif; font-size: 12px; color: #000; line-height: 1.5; margin: 20px 24px; }
        .title-doc { text-align: center; margin-bottom: 18px; font-size: 18px; font-weight: bold; text-transform: uppercase; }
        .meta-table { width: 100%; margin-bottom: 16px; border: none; }
        .meta-table td { padding: 4px 6px; border: none; vertical-align: top; }
        .summary-grid { margin-bottom: 16px; }
        .summary-box { display: inline-block; min-width: 180px; margin-right: 10px; padding: 10px 12px; border: 1px solid #000; }
        .summary-label { font-size: 11px; text-transform: uppercase; }
        .summary-value { display: block; margin-top: 6px; font-size: 18px; font-weight: bold; }
        .table-laporan { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 11px; }
        .table-laporan th, .table-laporan td { border: 1px solid #000; padding: 6px; text-align: center; }
        .table-laporan th { background-color: #f2f2f2; font-weight: bold; }
        .text-left { text-align: left; }
        .footer-note { margin-top: 16px; }
        .watermark { position: fixed; top: 24%; left: 18%; width: 64%; opacity: 0.08; z-index: -1000; }
    </style>
</head>
<body>
    @if(file_exists(public_path('images/logogram.png')))
        <img src="data:image/png;base64,{{ base64_encode(file_get_contents(public_path('images/logogram.png'))) }}" class="watermark" alt="Watermark">
    @endif

    <div class="title-doc">Laporan Rekap Copy Buku Perpustakaan</div>

    <table class="meta-table">
        <tr>
            <td width="18%">Perpustakaan</td>
            <td width="3%">:</td>
            <td><strong>WIGATY LIBRARY</strong></td>
        </tr>
        <tr>
            <td>Tanggal Cetak</td>
            <td>:</td>
            <td>{{ $tanggal }}</td>
        </tr>
    </table>

    <div class="summary-grid">
        <div class="summary-box">
            <span class="summary-label">Total Aset</span>
            <span class="summary-value">{{ $summary['total_aset'] ?? 0 }}</span>
        </div>
        <div class="summary-box">
            <span class="summary-label">Copy Buku</span>
            <span class="summary-value">{{ $summary['buku_baru'] ?? 0 }}</span>
        </div>
        <div class="summary-box">
            <span class="summary-label">Tidak Tersedia</span>
            <span class="summary-value">{{ $summary['buku_keluar'] ?? 0 }}</span>
        </div>
    </div>

    <table class="table-laporan">
        <thead>
            <tr>
                <th width="4%">No</th>
                <th width="10%">Barcode Copy</th>
                <th width="10%">ISBN</th>
                <th width="24%">Judul Buku</th>
                <th width="14%">Kategori</th>
                <th width="10%">Lokasi Rak</th>
                <th width="10%">Status Copy</th>
                <th width="10%">Tanggal Diterima</th>
                <th width="8%">Harga</th>
            </tr>
        </thead>
        <tbody>
            @forelse($data as $index => $row)
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td>{{ $row['barcode'] ?? '-' }}</td>
                    <td>{{ $row['isbn'] ?? '-' }}</td>
                    <td class="text-left">{{ $row['judul'] ?? '-' }}</td>
                    <td class="text-left">{{ $row['kategori'] ?? '-' }}</td>
                    <td>{{ $row['lokasi_rak'] ?? '-' }}</td>
                    <td>{{ $row['status'] ?? '-' }}</td>
                    <td>{{ $row['tanggal_diterima'] ?? '-' }}</td>
                    <td>{{ $row['harga'] ?? '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="9">Tidak ada data copy buku yang dapat ditampilkan.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer-note">
        <p>
            Laporan ini menampilkan data aset perpustakaan per copy buku berdasarkan tabel
            <strong>cp_koleksi</strong>, sehingga status seperti <strong>Tersedia</strong>,
            <strong>Booked</strong>, <strong>Dipinjam</strong>, <strong>Rusak</strong>, atau status lain
            akan mengikuti kondisi copy buku yang tersimpan di sistem.
        </p>
    </div>
</body>
</html>
