<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Pencatatan Penerimaan</title>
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

    <div class="header-title">DAFTAR PENCATATAN PENERIMAAN</div>

    <table class="data-table">
        <thead>
            <tr>
                <th>NO</th>
                <th>ID PENERIMAAN</th>
                <th>KATEGORI PENERIMAAN</th>
                <th>SUMBER DANA</th>
                <th>DESKRIPSI</th>
                <th>TANGGAL</th>
                <th>JUMLAH</th>
                <th>SALDO</th>
                <th>PENERIMA</th>
            </tr>
        </thead>
        <tbody>
            @forelse($penerimaanList as $index => $penerimaan)
                <tr>
                    <td class="text-center">{{ $index + 1 }}</td>
                    <td class="text-center">{{ $penerimaan->ID_TR_PENERIMAAN }}</td>
                    <td>{{ optional($penerimaan->refPenerimaan)->DESKRIPSI_REF_PENERIMAAN ?? '-' }}</td>
                    <td>{{ optional($penerimaan->sumberDana)->DESKRIPSI_REF_PENERIMAAN ?? '-' }}</td>
                    <td>{{ $penerimaan->DESKRIPSI_TR_PENERIMAAN ?? '-' }}</td>
                    <td class="text-center">{{ $penerimaan->TANGGAL_TR_PENERIMAAN }}</td>
                    <td class="text-right">{{ number_format($penerimaan->JUMLAH_TR_PENERIMAAN, 2, ',', '.') }}</td>
                    <td class="text-right">{{ number_format($penerimaan->SALDO ?? 0, 2, ',', '.') }}</td>
                    <td>{{ optional($penerimaan->penerima)->NAMA_KARYAWAN ?? '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="9" class="text-center">Belum ada data penerimaan</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>
</html>
