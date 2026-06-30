<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Tarif</title>
    <style>
        body {
            font-family: 'Times New Roman', Times, serif, Arial;
            font-size: 11pt;
            color: #000;
        }
        .header-title {
            text-align: left;
            font-weight: bold;
            font-size: 14pt;
            margin-bottom: 20px;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
        }
        .data-table th, .data-table td {
            border: 1px solid #000;
            padding: 5px;
            vertical-align: top;
        }
        .data-table th {
            background-color: #4472c4;
            color: #ffffff;
            font-weight: bold;
            text-align: center;
        }
        .text-center {
            text-align: center;
        }
        .text-right {
            text-align: right;
        }
    </style>
</head>
<body>

<div class="header-title">DAFTAR TARIF</div>

<table class="data-table">
    <thead>
        <tr>
            <th>NO</th>
            <th>JENIS TARIF</th>
            <th>TAHUN ANGGARAN</th>
            <th>NOMINAL</th>
            <th>TANGGAL PENETAPAN</th>
        </tr>
    </thead>
    <tbody>
        @forelse($dataList as $index => $item)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td>{{ $item->jenisTarif->DESKRIPSI_JENIS_TARIF ?? '-' }}</td>
                <td>{{ $item->tahunAnggaran->DESKRIPSI_TAHUN_ANGGARAN ?? '-' }}</td>
                <td class="text-right">{{ number_format($item->NOMINAL, 0, ',', '.') }}</td>
                <td class="text-center">{{ $item->TGL_PENETAPAN ? $item->TGL_PENETAPAN->format('d-m-Y') : '-' }}</td>
            </tr>
        @empty
            <tr>
                <td colspan="5" class="text-center">Belum ada data Tarif</td>
            </tr>
        @endforelse
    </tbody>
</table>

</body>
</html>
