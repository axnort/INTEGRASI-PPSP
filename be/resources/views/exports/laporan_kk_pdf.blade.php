<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Pengeluaran (KK)</title>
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
    </style>
</head>
<body>
    <div class="header-title">LAPORAN PENGELUARAN (KK)</div>

    <table class="data-table">
        <thead>
            <tr>
                <th>No</th>
                <th>ID Transaksi</th>
                <th>Tanggal</th>
                <th>Program Kerja</th>
                <th>Tahun Anggaran</th>
                <th>Kategori</th>
                <th>Referensi</th>
                <th>Sumber Dana</th>
                <th>Deskripsi</th>
                <th>Validator</th>
                <th>Status</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                @php
                    $sumberDana = collect(optional($item->programKerja)->detailProgramKerjas)
                        ->map(fn($detail) => optional($detail->sumberDana)->DESKRIPSI_SUMBER_DANA)
                        ->filter()
                        ->unique()
                        ->values()
                        ->implode(', ');
                @endphp
                <tr>
                    <td class="text-center">{{ $index + 1 }}</td>
                    <td class="text-center">{{ $item->ID_PM }}</td>
                    <td class="text-center">{{ optional($item->TGL_PM)->format('d-m-Y') ?? '-' }}</td>
                    <td>{{ optional($item->programKerja)->PROGRAM_KERJA ?? '-' }}</td>
                    <td class="text-center">{{ optional(optional($item->programKerja)->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN ?? '-' }}</td>
                    <td>{{ optional(optional($item->refPm)->parent)->NAMA_PM ?? optional($item->refPm)->NAMA_PM ?? '-' }}</td>
                    <td>{{ optional($item->refPm)->NAMA_PM ?? '-' }}</td>
                    <td>{{ $sumberDana !== '' ? $sumberDana : '-' }}</td>
                    <td>{{ $item->DESKRIPSI_TR_PM ?? '-' }}</td>
                    <td>{{ optional($item->validator)->NAMA_LENGKAP_GELAR ?: (optional($item->validator)->NAMA_KARYAWAN ?? '-') }}</td>
                    <td class="text-center">{{ !empty($item->NIP_VALIDATOR_PM) ? 'Tervalidasi' : 'Draft' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="11" class="text-center">Belum ada data laporan pengeluaran.</td>
                </tr>
            @endforelse
        </tbody>
    </table>
</body>
</html>
