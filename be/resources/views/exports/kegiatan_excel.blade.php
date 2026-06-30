<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Kegiatan</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td width="2%"></td>
            <td colspan="7" style="font-weight: bold; font-size: 14pt;">DAFTAR KEGIATAN</td>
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
                <th>ID KEGIATAN</th>
                <th>DESKRIPSI KEGIATAN</th>
                <th>PARENT KEGIATAN</th>
                <th>DIGUNAKAN DI RKT</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                <tr>
                    <td></td>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td align="center">{{ $item->ID_KEGIATAN }}</td>
                    <td>{{ $item->DESKRIPSI_KEGIATAN }}</td>
                    <td>{{ $item->parent?->DESKRIPSI_KEGIATAN ?? '-' }}</td>
                    <td align="center">{{ $item->programKerjas->count() > 0 ? 'Ya' : 'Tidak' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td></td>
                    <td colspan="5" align="center">Belum ada data Kegiatan</td>
                </tr>
            @endforelse
            <tr>
                <td></td>
                <td></td>
                <td colspan="2" align="right" style="font-weight: bold;">TOTAL DATA</td>
                <td align="center" style="font-weight: bold;">{{ $dataList->count() }} Kegiatan</td>
                <td></td>
                <td></td>
            </tr>
        </tbody>
    </table>

</body>
</html>