<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Kas Umum</title>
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
            margin-bottom: 4px;
        }
        .header-sub {
            font-size: 9pt;
            color: #444;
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
            background-color: #2c5f8a;
            color: #ffffff;
            font-weight: bold;
            text-align: center;
        }
        .text-center { text-align: center; }
        .text-right { text-align: right; }
        .text-danger { color: #c0392b; }
        .text-success { color: #1a6e39; }
        tfoot td {
            font-weight: bold;
            background-color: #f2f2f2;
        }
    </style>
</head>
<body>
    <div class="header-title">LAPORAN KAS UMUM</div>
    <div class="header-sub">Saldo Real-time &mdash; Pemisahan Kas Tunai dan Kas Bank</div>

    <table class="data-table">
        <thead>
            <tr>
                <th>No</th>
                <th>ID FPD</th>
                <th>Tanggal</th>
                <th>Program Kerja</th>
                <th>Pagu Anggaran (Rp)</th>
                <th>Pengeluaran / FPD (Rp)</th>
                <th>Sisa Anggaran (Rp)</th>
                <th>Jenis Kas</th>
                <th>Divalidasi Oleh</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                <tr>
                    <td class="text-center">{{ $index + 1 }}</td>
                    <td class="text-center">{{ $item->ID_FPD }}</td>
                    <td class="text-center">{{ optional($item->TGL_FPD)->format('d-m-Y') ?? '-' }}</td>
                    <td>{{ optional($item->programKerja)->PROGRAM_KERJA ?? '-' }}</td>
                    <td class="text-right">{{ number_format((float) $item->NOMINAL_ANGGARAN, 0, ',', '.') }}</td>
                    <td class="text-right text-danger">{{ number_format((float) $item->NOMINAL_FPD, 0, ',', '.') }}</td>
                    <td class="text-right text-success">{{ number_format((float) $item->NOMINAL_SISA, 0, ',', '.') }}</td>
                    <td class="text-center">Tunai</td>
                    <td>{{ optional($item->validator)->NAMA_KARYAWAN ?? '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="9" class="text-center">Belum ada data pengeluaran kas yang tervalidasi.</td>
                </tr>
            @endforelse
        </tbody>
        @if($dataList->count() > 0)
        <tfoot>
            <tr>
                <td colspan="4" class="text-right">TOTAL</td>
                <td class="text-right">{{ number_format($dataList->sum(fn($i) => (float) $i->NOMINAL_ANGGARAN), 0, ',', '.') }}</td>
                <td class="text-right text-danger">{{ number_format($dataList->sum(fn($i) => (float) $i->NOMINAL_FPD), 0, ',', '.') }}</td>
                <td class="text-right text-success">{{ number_format($dataList->sum(fn($i) => (float) $i->NOMINAL_SISA), 0, ',', '.') }}</td>
                <td colspan="2"></td>
            </tr>
        </tfoot>
        @endif
    </table>
</body>
</html>
