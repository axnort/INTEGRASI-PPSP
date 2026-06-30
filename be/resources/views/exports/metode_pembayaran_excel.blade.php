<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Metode Pembayaran</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td colspan="4" style="font-weight: bold; font-size: 14pt;">DATA METODE PEMBAYARAN</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="4"></td>
        </tr>
        <tr>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Nama Sekolah</td>
            <td colspan="2" style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="4"></td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
                <th></th>
                <th>NO</th>
                <th>ID METODE PEMBAYARAN</th>
                <th>DESKRIPSI METODE PEMBAYARAN</th>
                <th>DIGUNAKAN</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                <tr>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td align="center">{{ $item->ID_METODE_PEMBAYARAN }}</td>
                    <td>{{ $item->DESKRIPSI_METODE_PEMBAYARAN }}</td>
                    <td align="center">{{ $item->trPembayarans->count() > 0 ? 'Ya' : 'Tidak' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td colspan="4" align="center">Belum ada data metode pembayaran</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>
</html>
