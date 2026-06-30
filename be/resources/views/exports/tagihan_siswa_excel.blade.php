<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Tagihan Siswa</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td colspan="9" style="font-weight: bold; font-size: 14pt;">DATA TAGIHAN SISWA</td>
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
                <th>NAMA SISWA</th>
                <th>NISN</th>
                <th>JENIS TAGIHAN</th>
                <th>BULAN</th>
                <th>TAHUN</th>
                <th>JUMLAH TAGIHAN</th>
                <th>STATUS</th>
                <th>JATUH TEMPO</th>
            </tr>
        </thead>
        <tbody>
            @forelse($data as $index => $item)
                <tr>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td>{{ optional($item->siswa)->NAMA_SISWA_TETAP ?? '-' }}</td>
                    <td align="center">{{ optional($item->siswa)->NISN_SISWA ?? '-' }}</td>
                    <td>{{ optional($item->jenisTagihan)->DESKRIPSI_JENIS_TAGIHAN ?? '-' }}</td>
                    <td align="center">{{ $item->BULAN_TAGIHAN_SISWA }}</td>
                    <td align="center">{{ $item->TAHUN_TAGIHAN_SISWA }}</td>
                    <td align="right">{{ number_format((float) $item->JUMLAH_TAGIHAN_SISWA, 0, ',', '.') }}</td>
                    <td align="center">{{ $item->STATUS_TAGIHAN_SISWA }}</td>
                    <td align="center">{{ $item->DUEDATETIME_TAGIHAN_SISWA }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td colspan="9" align="center">Belum ada data tagihan siswa</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>
</html>
