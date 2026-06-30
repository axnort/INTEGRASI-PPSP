<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan RKAS</title>
    <style>
        body {
            font-family: 'Times New Roman', Times, serif, Arial;
            font-size: 9pt;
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
    <div class="header-title">LAPORAN RKAS</div>

    <table class="data-table">
        <thead>
            <tr>
                <th>No</th>
                <th>ID RKA</th>
                <th>Tahun</th>
                <th>Program Kerja</th>
                <th>Kegiatan</th>
                <th>Kode COA</th>
                <th>Nama COA</th>
                <th>Sumber Dana</th>
                <th>QTY</th>
                <th>Volume</th>
                <th>Satuan</th>
                <th>Harga Satuan</th>
                <th>NOMINAL</th>
            </tr>
        </thead>
        <tbody>
            @php $total = 0; @endphp
            @forelse($dataList as $index => $item)
                @php $total += (float) $item->NOMINAL; @endphp
                <tr>
                    <td class="text-center">{{ $index + 1 }}</td>
                    <td class="text-center">{{ $item->ID_DT_PROGKER }}</td>
                    <td class="text-center">{{ optional(optional($item->programKerja)->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN ?? '-' }}</td>
                    <td>{{ optional($item->programKerja)->PROGRAM_KERJA ?? '-' }}</td>
                    <td>{{ optional(optional($item->programKerja)->kegiatan)->DESKRIPSI_KEGIATAN ?? '-' }}</td>
                    <td class="text-center">{{ optional(optional($item->programKerja)->coa)->KODE_COA ?? '-' }}</td>
                    <td>{{ optional(optional($item->programKerja)->coa)->DESKRIPSI_COA ?? '-' }}</td>
                    <td>{{ optional($item->sumberDana)->DESKRIPSI_SUMBER_DANA ?? '-' }}</td>
                    <td class="text-center">{{ (int) $item->QTY }}</td>
                    <td class="text-center">{{ (int) $item->VOLUME }}</td>
                    <td class="text-center">{{ $item->SATUAN ?? '-' }}</td>
                    <td class="text-right">{{ number_format((float) $item->HARGA_SATUAN, 2, ',', '.') }}</td>
                    <td class="text-right">{{ number_format((float) $item->NOMINAL, 2, ',', '.') }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="13" class="text-center">Belum ada data laporan RKAS.</td>
                </tr>
            @endforelse
            <tr>
                <td colspan="12" class="text-right"><strong>NOMINAL</strong></td>
                <td class="text-right"><strong>{{ number_format($total, 2, ',', '.') }}</strong></td>
            </tr>
        </tbody>
    </table>
</body>
</html>
