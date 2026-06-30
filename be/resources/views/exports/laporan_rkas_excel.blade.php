<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Laporan RKAS</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td colspan="13" style="font-weight: bold; font-size: 14pt;">LAPORAN RKAS</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="13"></td>
        </tr>
        <tr>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Nama Sekolah</td>
            <td colspan="11" style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Tahun Ajaran</td>
            <td colspan="11" style="font-weight: bold;">: {{ date('Y') }}/{{ date('Y') + 1 }}</td>
        </tr>
        <tr>
            <td></td>
            <td colspan="13"></td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
                <th></th>
                <th>NO</th>
                <th>ID RKA</th>
                <th>TAHUN ANGGARAN</th>
                <th>PROGRAM KERJA</th>
                <th>KEGIATAN</th>
                <th>KODE COA</th>
                <th>NAMA COA</th>
                <th>SUMBER DANA</th>
                <th>QTY</th>
                <th>VOLUME</th>
                <th>SATUAN</th>
                <th>HARGA SATUAN</th>
                <th>NOMINAL</th>
            </tr>
        </thead>
        <tbody>
            @php $total = 0; @endphp
            @forelse($dataList as $index => $item)
                @php $total += (float) $item->NOMINAL; @endphp
                <tr>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td align="center">{{ $item->ID_DT_PROGKER }}</td>
                    <td align="center">{{ optional(optional($item->programKerja)->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN ?? '-' }}</td>
                    <td>{{ optional($item->programKerja)->PROGRAM_KERJA ?? '-' }}</td>
                    <td>{{ optional(optional($item->programKerja)->kegiatan)->DESKRIPSI_KEGIATAN ?? '-' }}</td>
                    <td align="center">{{ optional(optional($item->programKerja)->coa)->KODE_COA ?? '-' }}</td>
                    <td>{{ optional(optional($item->programKerja)->coa)->DESKRIPSI_COA ?? '-' }}</td>
                    <td>{{ optional($item->sumberDana)->DESKRIPSI_SUMBER_DANA ?? '-' }}</td>
                    <td align="center">{{ (int) $item->QTY }}</td>
                    <td align="center">{{ (int) $item->VOLUME }}</td>
                    <td align="center">{{ $item->SATUAN ?? '-' }}</td>
                    <td align="right">{{ number_format((float) $item->HARGA_SATUAN, 0, ',', '.') }}</td>
                    <td align="right">{{ number_format((float) $item->NOMINAL, 0, ',', '.') }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td colspan="13" align="center">Belum ada data laporan RKAS</td>
                </tr>
            @endforelse
            <tr>
                <td></td>
                <td colspan="12" align="right" style="font-weight: bold;">TOTAL</td>
                <td align="right" style="font-weight: bold;">{{ number_format($total, 0, ',', '.') }}</td>
            </tr>
        </tbody>
    </table>

</body>
</html>
