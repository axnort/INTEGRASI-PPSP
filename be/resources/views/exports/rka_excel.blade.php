<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export RKA</title>
</head>
<body>

    <table>
        <tr>
            <td width="2%"></td>
            <td width="2%"></td>
            <td colspan="17" style="font-weight: bold; font-size: 14pt;">RENCANA KERJA DAN ANGGARAN SEKOLAH (RKAS)<br>TAHUN {{ date('Y') }}</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="17"></td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" width="20%" style="font-weight: bold;">Nama Sekolah</td>
            <td colspan="15" width="76%" style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Kecamatan</td>
            <td colspan="15" style="font-weight: bold;">: MERGANGSAN</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Kabupaten</td>
            <td colspan="15" style="font-weight: bold;">: YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="2" style="font-weight: bold;">Provinsi</td>
            <td colspan="15" style="font-weight: bold;">: DAERAH ISTIMEWA YOGYAKARTA</td>
        </tr>
        <tr>
            <td></td>
            <td></td>
            <td colspan="17"></td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
                <th></th>
                <th></th>
                <th>NO</th>
                <th>KODE TUJUAN</th>
                <th>KODE AKUN</th>
                <th>PROGRAM KEGIATAN</th>
                <th>QTY</th>
                <th>HARGA SATUAN</th>
                <th>VOLUME</th>
                <th>SATUAN</th>
                <th>JUMLAH</th>
                <th>ORANGTUA SISWA</th>
                <th>BOSNAS</th>
                <th>BOSDA</th>
                <th>APBN</th>
                <th>APBD</th>
                <th>YAYASAN</th>
                <th>LAIN-LAIN</th>
                <th>TOTAL</th>
            </tr>
        </thead>
        <tbody>
            @php
                $totalKeseluruhan = 0;

                // Pre-generate kode akun for each RKA: BULAN.KODE_COA.HARI.URUT
                $kodeTujuanPerRka = [];
                $kodeAkunPerRka = [];
                $seqCounter = [];

                foreach ($rkaList as $rka) {
                    $coaCode = rtrim(optional(optional($rka->programKerja)->coa)->KODE_COA ?? '-', '.');
                    $kodeTujuanPerRka[$rka->ID_DT_PROGKER] = $coaCode;

                    $tglAwal = $rka->TGL_AWAL ? \Carbon\Carbon::parse($rka->TGL_AWAL) : null;
                    $bulan = $tglAwal ? str_pad($tglAwal->month, 2, '0', STR_PAD_LEFT) : '00';
                    $hari = $tglAwal ? str_pad($tglAwal->day, 2, '0', STR_PAD_LEFT) : '00';
                    $prefix = $bulan . '.' . $coaCode . '.' . $hari;

                    if (!isset($seqCounter[$prefix])) {
                        $seqCounter[$prefix] = 0;
                    }
                    $seqCounter[$prefix]++;
                    $nomorUrut = str_pad($seqCounter[$prefix], 2, '0', STR_PAD_LEFT);

                    $kodeAkunPerRka[$rka->ID_DT_PROGKER] = $prefix . '.' . $nomorUrut;
                }
            @endphp
            @forelse($rkaList as $index => $rka)
                @php
                    $kodeTujuan = $kodeTujuanPerRka[$rka->ID_DT_PROGKER] ?? '-';
                    $kodeAkun = $kodeAkunPerRka[$rka->ID_DT_PROGKER] ?? '-';
                    $programKegiatan = optional(optional($rka->programKerja)->kegiatan)->DESKRIPSI_KEGIATAN;
                    $jumlah = (float) $rka->QTY;
                    $nominal = (float) $rka->NOMINAL;
                    $totalKeseluruhan += $nominal;
                @endphp
                <tr>
                    <td></td>
                    <td></td>
                    <td align="center">{{ $index + 1 }}</td>
                    <td>{{ $kodeTujuan ?? '-' }}</td>
                    <td>{{ $kodeAkun ?? '-' }}</td>
                    <td>{{ $programKegiatan ?? '-' }}</td>
                    <td align="center">{{ $rka->QTY }}</td>
                    <td align="right">{{ number_format((float) $rka->HARGA_SATUAN, 0, ',', '.') }}</td>
                    <td align="center">{{ $rka->VOLUME }}</td>
                    <td align="center">{{ $rka->SATUAN }}</td>
                    <td align="right">{{ number_format($jumlah, 0, ',', '.') }}</td>
                    @php
                        $sumberDana = $rka->sumberDana;
                        while ($sumberDana && $sumberDana->parent) {
                            $sumberDana = $sumberDana->parent;
                        }
                        
                        $rootSumberDanaName = strtolower($sumberDana->DESKRIPSI_SUMBER_DANA ?? '');
                        $orangtuaSiswa = 0;
                        $bosnas = 0;
                        $bosda = 0;
                        $apbn = 0;
                        $apbd = 0;
                        $yayasan = 0;
                        $lainLain = 0;

                        if (str_contains($rootSumberDanaName, 'spp') || str_contains($rootSumberDanaName, 'orangtua')) {
                            $orangtuaSiswa = $nominal;
                        } elseif (str_contains($rootSumberDanaName, 'bosnas') || str_contains($rootSumberDanaName, 'boss')) {
                            $bosnas = $nominal;
                        } elseif (str_contains($rootSumberDanaName, 'bosda')) {
                            $bosda = $nominal;
                        } elseif (str_contains($rootSumberDanaName, 'apbn')) {
                            $apbn = $nominal;
                        } elseif (str_contains($rootSumberDanaName, 'apbd')) {
                            $apbd = $nominal;
                        } elseif (str_contains($rootSumberDanaName, 'yayasan')) {
                            $yayasan = $nominal;
                        } else {
                            $lainLain = $nominal;
                        }
                    @endphp
                    <td align="right">{{ $orangtuaSiswa > 0 ? number_format($orangtuaSiswa, 0, ',', '.') : '-' }}</td>
                    <td align="right">{{ $bosnas > 0 ? number_format($bosnas, 0, ',', '.') : '-' }}</td>
                    <td align="right">{{ $bosda > 0 ? number_format($bosda, 0, ',', '.') : '-' }}</td>
                    <td align="right">{{ $apbn > 0 ? number_format($apbn, 0, ',', '.') : '-' }}</td>
                    <td align="right">{{ $apbd > 0 ? number_format($apbd, 0, ',', '.') : '-' }}</td>
                    <td align="right">{{ $yayasan > 0 ? number_format($yayasan, 0, ',', '.') : '-' }}</td>
                    <td align="right">{{ $lainLain > 0 ? number_format($lainLain, 0, ',', '.') : '-' }}</td>
                    <td align="right">{{ number_format($nominal, 0, ',', '.') }}</td>
                </tr>
            @empty
                <tr>
                    <td></td>
                    <td></td>
                    <td colspan="17" align="center">Belum ada data RKA</td>
                </tr>
            @endforelse
            <tr>
                <td></td>
                <td></td>
                <td colspan="9" align="right" style="font-weight: bold;">TOTAL KESELURUHAN</td>
                <td colspan="7"></td>
                <td align="right" style="font-weight: bold;">{{ number_format($totalKeseluruhan, 0, ',', '.') }}</td>
            </tr>
        </tbody>
    </table>

</body>
</html>
