<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Print Data Master Buku</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #111827; margin: 18px 22px; }
        .title { text-align: center; font-size: 16px; font-weight: bold; margin-bottom: 4px; text-transform: uppercase; }
        .subtitle { text-align: center; font-size: 10px; margin-bottom: 14px; }
        .meta { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .meta td { padding: 2px 0; vertical-align: top; }
        .meta .label { width: 110px; font-weight: bold; }
        .table { width: 100%; border-collapse: collapse; }
        .table th, .table td { border: 1px solid #6b7280; padding: 5px 6px; vertical-align: middle; }
        .table th { background: #e5edf8; text-align: center; font-weight: bold; }
        .text-left { text-align: left; }
        .text-center { text-align: center; }
        .footer-note { margin-top: 10px; font-size: 9px; color: #374151; }
    </style>
</head>
<body>
    <div class="title">Print Data Master Buku</div>
    <div class="subtitle">Rekap data inventaris master buku perpustakaan</div>

    <table class="meta">
        <tr>
            <td class="label">Tanggal Export</td>
            <td>: {{ $tanggalExport }}</td>
        </tr>
        <tr>
            <td class="label">Total Data</td>
            <td>: {{ $rows->count() }}</td>
        </tr>
    </table>

    <table class="table">
        <thead>
            <tr>
                <th style="width: 28px;">No</th>
                <th style="width: 76px;">No. Kode</th>
                <th>Judul Buku</th>
                <th style="width: 112px;">Pengarang</th>
                <th style="width: 110px;">Penerbit / Tahun</th>
                <th style="width: 76px;">Tgl Diterima</th>
                <th style="width: 62px;">Jml Eks.</th>
                <th style="width: 84px;">ISBN</th>
                <th style="width: 62px;">Rak</th>
                <th style="width: 108px;">Keterangan</th>
            </tr>
        </thead>
        <tbody>
            @forelse ($rows as $row)
                <tr>
                    <td class="text-center">{{ $row['no'] }}</td>
                    <td class="text-center">{{ $row['no_kode'] }}</td>
                    <td class="text-left">{{ $row['judul'] }}</td>
                    <td class="text-left">{{ $row['pengarang'] }}</td>
                    <td class="text-left">{{ $row['penerbit_tahun'] }}</td>
                    <td class="text-center">{{ $row['tanggal_masuk'] }}</td>
                    <td class="text-center">{{ $row['jumlah_eksemplar'] }}</td>
                    <td class="text-center">{{ $row['isbn'] }}</td>
                    <td class="text-center">{{ $row['rak'] }}</td>
                    <td class="text-left">{{ $row['keterangan'] }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="10" class="text-center">Tidak ada data master buku yang memenuhi filter export.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <div class="footer-note">
        File PDF ini menampilkan data master buku sesuai konteks inventaris, bukan data copy buku.
    </div>
</body>
</html>
