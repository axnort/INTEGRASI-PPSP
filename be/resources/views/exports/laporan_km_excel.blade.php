<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Laporan Penerimaan (KM)</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td colspan="9" style="font-weight: bold; font-size: 14pt;">LAPORAN PENERIMAAN (KM)</td>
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
                <th>ID TRANSAKSI</th>
                <th>TANGGAL</th>
                <th>KATEGORI PENERIMAAN</th>
                <th>SUMBER DANA</th>
                <th>DESKRIPSI</th>
                <th>JUMLAH</th>
                <th>PENERIMA</th>
                <th>STATUS VALIDASI</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                <tr>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td align="center">{{ $item->ID_TR_PENERIMAAN }}</td>
                    <td align="center">{{ optional($item->TANGGAL_TR_PENERIMAAN)->format('d-m-Y') ?? '-' }}</td>
                    <td>{{ optional($item->refPenerimaan)->DESKRIPSI_REF_PENERIMAAN ?? '-' }}</td>
                    <td>{{ optional($item->sumberDana)->DESKRIPSI_SUMBER_DANA ?? '-' }}</td>
                    <td>{{ $item->DESKRIPSI_TR_PENERIMAAN ?? '-' }}</td>
                    <td align="right">{{ number_format((float) $item->JUMLAH_TR_PENERIMAAN, 0, ',', '.') }}</td>
                    <td>{{ optional($item->penerima)->NAMA_LENGKAP_GELAR ?: (optional($item->penerima)->NAMA_KARYAWAN ?? '-') }}</td>
                    <td align="center">{{ !empty($item->NIP_PENERIMA) ? 'Tervalidasi' : 'Draft' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td colspan="9" align="center">Belum ada data laporan penerimaan</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>
</html>
