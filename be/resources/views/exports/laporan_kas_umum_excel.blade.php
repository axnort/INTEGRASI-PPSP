<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Laporan Kas Umum</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td colspan="9" style="font-weight: bold; font-size: 14pt;">LAPORAN KAS UMUM</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="9" style="font-size: 10pt;">Saldo Real-time — Pemisahan Kas Tunai dan Kas Bank</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="9"></td>
        </tr>
        <tr>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Nama Sekolah</td>
            <td colspan="7" style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Tahun Ajaran</td>
            <td colspan="7" style="font-weight: bold;">: {{ date('Y') }}/{{ date('Y') + 1 }}</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="9"></td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
                <th></th>
                <th>NO</th>
                <th>ID FPD</th>
                <th>TANGGAL</th>
                <th>PROGRAM KERJA</th>
                <th>PAGU ANGGARAN (Rp)</th>
                <th>PENGELUARAN / FPD (Rp)</th>
                <th>SISA ANGGARAN (Rp)</th>
                <th>JENIS KAS</th>
                <th>DIVALIDASI OLEH</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                <tr>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td align="center">{{ $item->ID_FPD }}</td>
                    <td align="center">{{ optional($item->TGL_FPD)->format('d-m-Y') ?? '-' }}</td>
                    <td>{{ optional($item->programKerja)->PROGRAM_KERJA ?? '-' }}</td>
                    <td align="right">{{ number_format((float) $item->NOMINAL_ANGGARAN, 0, ',', '.') }}</td>
                    <td align="right">{{ number_format((float) $item->NOMINAL_FPD, 0, ',', '.') }}</td>
                    <td align="right">{{ number_format((float) $item->NOMINAL_SISA, 0, ',', '.') }}</td>
                    <td align="center">Tunai</td>
                    <td>{{ optional($item->validator)->NAMA_KARYAWAN ?? '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td colspan="9" align="center">Belum ada data pengeluaran kas yang tervalidasi</td>
                </tr>
            @endforelse
            @if($dataList->count() > 0)
                <tr>
                    <td></td>
                    <td colspan="4" align="right" style="font-weight: bold;">TOTAL</td>
                    <td align="right" style="font-weight: bold;">{{ number_format($dataList->sum(fn($i) => (float) $i->NOMINAL_ANGGARAN), 0, ',', '.') }}</td>
                    <td align="right" style="font-weight: bold;">{{ number_format($dataList->sum(fn($i) => (float) $i->NOMINAL_FPD), 0, ',', '.') }}</td>
                    <td align="right" style="font-weight: bold;">{{ number_format($dataList->sum(fn($i) => (float) $i->NOMINAL_SISA), 0, ',', '.') }}</td>
                    <td colspan="2"></td>
                </tr>
            @endif
        </tbody>
    </table>

</body>
</html>
