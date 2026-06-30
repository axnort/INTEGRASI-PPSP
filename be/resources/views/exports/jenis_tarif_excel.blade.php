<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Jenis Tarif</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td width="2%"></td>
            <td colspan="6" style="font-weight: bold; font-size: 14pt;">DAFTAR JENIS TARIF</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="6"></td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Nama Sekolah</td>
            <td colspan="4" style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Tanggal Export</td>
            <td colspan="4" style="font-weight: bold;">: {{ date('d F Y') }}</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="6"></td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
                <th></th>
                <th></th>
                <th>NO</th>
                <th>ID JENIS TARIF</th>
                <th>DESKRIPSI JENIS TARIF</th>
                <th>DIGUNAKAN</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                <tr>
                    <td></td>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td align="center">{{ $item->ID_JENIS_TARIF }}</td>
                    <td>{{ $item->DESKRIPSI_JENIS_TARIF }}</td>
                    <td align="center">{{ $item->masterTarifs->count() > 0 ? 'Ya' : 'Tidak' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td></td>
                    <td colspan="4" align="center">Belum ada data Jenis Tarif</td>
                </tr>
            @endforelse
            <tr>
                <td></td>
                <td></td>
                <td colspan="2" align="right" style="font-weight: bold;">TOTAL DATA</td>
                <td align="center" style="font-weight: bold;">{{ $dataList->count() }} Jenis Tarif</td>
                <td></td>
            </tr>
        </tbody>
    </table>

</body>
</html>