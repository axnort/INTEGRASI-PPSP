<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Tarif</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td width="2%"></td>
            <td colspan="7" style="font-weight: bold; font-size: 14pt;">DAFTAR TARIF</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="7"></td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Nama Sekolah</td>
            <td colspan="5" style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Tanggal Export</td>
            <td colspan="5" style="font-weight: bold;">: {{ date('d F Y') }}</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="7"></td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
                <th></th>
                <th></th>
                <th>NO</th>
                <th>JENIS TARIF</th>
                <th>TAHUN ANGGARAN</th>
                <th>NOMINAL</th>
                <th>TANGGAL PENETAPAN</th>
            </tr>
        </thead>
        <tbody>
            @php $totalNominal = 0; @endphp
            @forelse($dataList as $index => $item)
                @php $totalNominal += (float) $item->NOMINAL; @endphp
                <tr>
                    <td></td>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td>{{ $item->jenisTarif->DESKRIPSI_JENIS_TARIF ?? '-' }}</td>
                    <td align="center">{{ $item->tahunAnggaran->DESKRIPSI_TAHUN_ANGGARAN ?? '-' }}</td>
                    <td align="right">{{ number_format((float) $item->NOMINAL, 0, ',', '.') }}</td>
                    <td align="center">{{ $item->TGL_PENETAPAN ? $item->TGL_PENETAPAN->format('d-m-Y') : '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td></td>
                    <td colspan="5" align="center">Belum ada data Tarif</td>
                </tr>
            @endforelse
            <tr>
                <td></td>
                <td></td>
                <td colspan="3" align="right" style="font-weight: bold;">TOTAL NOMINAL</td>
                <td align="right" style="font-weight: bold;">{{ number_format($totalNominal, 0, ',', '.') }}</td>
                <td></td>
            </tr>
        </tbody>
    </table>

</body>
</html>