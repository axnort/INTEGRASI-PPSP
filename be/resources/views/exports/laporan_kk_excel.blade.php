<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Laporan Pengeluaran (KK)</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td colspan="10" style="font-weight: bold; font-size: 14pt;">LAPORAN PENGELUARAN (KK)</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="10"></td>
        </tr>
        <tr>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Nama Sekolah</td>
            <td colspan="8" style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Tahun Ajaran</td>
            <td colspan="8" style="font-weight: bold;">: {{ date('Y') }}/{{ date('Y') + 1 }}</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="10"></td>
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
                <th>TAHUN ANGGARAN</th>
                <th>NOMINAL ANGGARAN</th>
                <th>NOMINAL PENGELUARAN</th>
                <th>SISA ANGGARAN</th>
                <th>VALIDATOR</th>
                <th>STATUS</th>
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
                    <td align="center">{{ optional(optional($item->programKerja)->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN ?? '-' }}</td>
                    <td align="right">{{ number_format((float) $item->NOMINAL_ANGGARAN, 0, ',', '.') }}</td>
                    <td align="right">{{ number_format((float) $item->NOMINAL_FPD, 0, ',', '.') }}</td>
                    <td align="right">{{ number_format((float) $item->NOMINAL_SISA, 0, ',', '.') }}</td>
                    <td>{{ optional($item->validator)->NAMA_LENGKAP_GELAR ?: (optional($item->validator)->NAMA_KARYAWAN ?? '-') }}</td>
                    <td align="center">{{ $item->status ?? '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td colspan="10" align="center">Belum ada data laporan pengeluaran</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>
</html>
