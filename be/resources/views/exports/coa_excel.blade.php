<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export COA</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td width="2%"></td>
            <td colspan="8" style="font-weight: bold; font-size: 14pt;">DAFTAR CHART OF ACCOUNT (COA)</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="8"></td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Nama Sekolah</td>
            <td colspan="6" style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Tanggal Export</td>
            <td colspan="6" style="font-weight: bold;">: {{ date('d F Y') }}</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="8"></td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
                <th></th>
                <th></th>
                <th>NO</th>
                <th>ID COA</th>
                <th>PARENT ID</th>
                <th>KODE COA</th>
                <th>DESKRIPSI COA</th>
                <th>KODE PARENT</th>
                <th>DESKRIPSI PARENT</th>
                <th>DIGUNAKAN</th>
            </tr>
        </thead>
        <tbody>
            @forelse($coaList as $index => $coa)
                <tr>
                    <td></td>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td align="center">{{ $coa->ID_MASTER_COA }}</td>
                    <td align="center">{{ $coa->MST_ID_MASTER_COA ?? '-' }}</td>
                    <td>{{ $coa->KODE_COA }}</td>
                    <td>{{ $coa->DESKRIPSI_COA }}</td>
                    <td>{{ optional($coa->parent)->KODE_COA ?? '-' }}</td>
                    <td>{{ optional($coa->parent)->DESKRIPSI_COA ?? '-' }}</td>
                    <td align="center">{{ ($coa->has_usage ?? $coa->hasUsage()) ? 'Ya' : 'Tidak' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td></td>
                    <td colspan="8" align="center">Belum ada data COA</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>
</html>
