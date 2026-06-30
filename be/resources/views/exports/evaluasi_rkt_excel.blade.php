<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Evaluasi RKT</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td colspan="9" style="font-weight: bold; font-size: 14pt;">EVALUASI RENCANA KERJA TAHUNAN (RKT)<br>TAHUN {{ date('Y') }}</td>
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
                <th>ID PM</th>
                <th>PROGRAM KERJA</th>
                <th>INDIKATOR</th>
                <th>SASARAN</th>
                <th>TANGGAL EVALUASI</th>
                <th>KATEGORI EVALUASI</th>
                <th>PARAMETER EVALUASI</th>
                <th>HASIL EVALUASI</th>
            </tr>
        </thead>
        <tbody>
            @forelse($dataList as $index => $item)
                <tr>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td>{{ $item->ID_PM }}</td>
                    <td>{{ optional($item->programKerja)->PROGRAM_KERJA ?? '-' }}</td>
                    <td>{{ optional($item->programKerja)->INDIKATOR ?? '-' }}</td>
                    <td>{{ optional($item->programKerja)->SASARAN ?? '-' }}</td>
                    <td align="center">{{ $item->TGL_PM }}</td>
                    <td>{{ optional(optional($item->refPm)->parent)->NAMA_PM ?? optional($item->refPm)->NAMA_PM ?? '-' }}</td>
                    <td>{{ optional($item->refPm)->NAMA_PM ?? '-' }}</td>
                    <td>{{ $item->DESKRIPSI_TR_PM ?? '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td colspan="9" align="center">Belum ada data evaluasi RKT</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>
</html>
