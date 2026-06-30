<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Penerimaan (KM)</title>
    <style>
        body {
            font-family: 'Times New Roman', Times, serif, Arial;
            font-size: 10pt;
            color: #000;
        }
        .header-title {
            text-align: left;
            font-weight: bold;
            font-size: 13pt;
            margin-bottom: 20px;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
        }
        .data-table th, .data-table td {
            border: 1px solid #000;
            padding: 4px;
            vertical-align: top;
        }
        .data-table th {
            background-color: #4472c4;
            color: #ffffff;
            font-weight: bold;
            text-align: center;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
    </style>
</head>
<body>
    <div class="header-title">LAPORAN PENERIMAAN (KM)</div>

    <table class="data-table">
        <thead>
            <tr>
                <th>No</th>
                <th>ID Transaksi</th>
                <th>Tanggal</th>
                <th>Kategori</th>
                <th>Sumber Dana</th>
                <th>Deskripsi</th>
                <th>Jumlah</th>
                <th>Penerima</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                <tr>
                    <td class="text-center">{{ $index + 1 }}</td>
                    <td class="text-center">{{ $item->ID_TR_PENERIMAAN }}</td>
                    <td class="text-center">{{ optional($item->TANGGAL_TR_PENERIMAAN)->format('d-m-Y') ?? '-' }}</td>
                    <td>{{ optional($item->refPenerimaan)->DESKRIPSI_REF_PENERIMAAN ?? '-' }}</td>
                    <td>{{ optional($item->sumberDana)->DESKRIPSI_SUMBER_DANA ?? '-' }}</td>
                    <td>{{ $item->DESKRIPSI_TR_PENERIMAAN ?? '-' }}</td>
                    <td class="text-right">{{ number_format((float) $item->JUMLAH_TR_PENERIMAAN, 2, ',', '.') }}</td>
                    <td>{{ optional($item->penerima)->NAMA_LENGKAP_GELAR ?: (optional($item->penerima)->NAMA_KARYAWAN ?? '-') }}</td>
                    <td class="text-center">{{ !empty($item->NIP_PENERIMA) ? 'Tervalidasi' : 'Draft' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="9" class="text-center">Belum ada data laporan penerimaan.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>
