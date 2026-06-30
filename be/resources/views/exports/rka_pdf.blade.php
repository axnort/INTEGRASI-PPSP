<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Export RKA</title>
    <style>
        @page {
            margin: 1cm;
        }

        body {
            font-family: 'Times New Roman', Times, serif, Arial;
            font-size: 8pt;
            color: #000;
            position: relative;
        }

        .watermark {
            position: fixed;
            top: 25%;
            left: 50%;
            transform: translateX(-50%);
            opacity: 0.08;
            z-index: -1;
        }

        .watermark img {
            width: 400px;
            height: auto;
        }

        .header-title {
            text-align: left;
            font-weight: bold;
            font-size: 14pt;
            margin-bottom: 20px;
        }

        .info-table {
            width: 50%;
            margin-bottom: 20px;
            font-size: 12pt;
            font-weight: bold;
        }

        .info-table td {
            padding: 3px;
        }

        .data-table {
            width: 100%;
            border-collapse: collapse;
        }

        .data-table th,
        .data-table td {
            border: 1px solid #000;
            padding: 3px;
            vertical-align: top;
        }

        .data-table th {
            background-color: #4472c4;
            color: #ffffff;
            font-weight: bold;
            text-align: center;
        }

        .text-right {
            text-align: right;
        }

        .text-center {
            text-align: center;
        }
    </style>
</head>

<body>

    <div class="watermark">
        <img src="{{ public_path('images/smk_boda.jpg') }}" alt="watermark">
    </div>

    <div class="header-title">RENCANA KERJA DAN ANGGARAN SEKOLAH (RKAS)<br>TAHUN {{ date('Y') }}</div>

    <table class="info-table">
        <tr>
            <td width="30%">Nama Sekolah</td>
            <td width="70%">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td>Kecamatan</td>
            <td>: MERGANGSAN</td>
        </tr>
        <tr>
            <td>Kabupaten</td>
            <td>: YOGYAKARTA</td>
        </tr>
        <tr>
            <td>Provinsi</td>
            <td>: DAERAH ISTIMEWA YOGYAKARTA</td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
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
                    <td class="text-center">{{ $index + 1 }}</td>
                    <td>{{ $kodeTujuan ?? '-' }}</td>
                    <td>{{ $kodeAkun ?? '-' }}</td>
                    <td>{{ $programKegiatan ?? '-' }}</td>
                    <td class="text-center">{{ $rka->QTY }}</td>
                    <td class="text-right">{{ number_format((float) $rka->HARGA_SATUAN, 0, ',', '.') }}</td>
                    <td class="text-center">{{ $rka->VOLUME }}</td>
                    <td class="text-center">{{ $rka->SATUAN }}</td>
                    <td class="text-right">{{ number_format($jumlah, 0, ',', '.') }}</td>
                    @php
                        // Tentukan kolom sumber dana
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
                    <td class="text-right">{{ $orangtuaSiswa > 0 ? number_format($orangtuaSiswa, 0, ',', '.') : '-' }}</td>
                    <td class="text-right">{{ $bosnas > 0 ? number_format($bosnas, 0, ',', '.') : '-' }}</td>
                    <td class="text-right">{{ $bosda > 0 ? number_format($bosda, 0, ',', '.') : '-' }}</td>
                    <td class="text-right">{{ $apbn > 0 ? number_format($apbn, 0, ',', '.') : '-' }}</td>
                    <td class="text-right">{{ $apbd > 0 ? number_format($apbd, 0, ',', '.') : '-' }}</td>
                    <td class="text-right">{{ $yayasan > 0 ? number_format($yayasan, 0, ',', '.') : '-' }}</td>
                    <td class="text-right">{{ $lainLain > 0 ? number_format($lainLain, 0, ',', '.') : '-' }}</td>
                    <td class="text-right">{{ number_format($nominal, 0, ',', '.') }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="17" class="text-center">Belum ada data RKA</td>
                </tr>
            @endforelse
            <tr>
                <td colspan="9" class="text-right" style="font-weight: bold;">TOTAL KESELURUHAN</td>
                <td colspan="7"></td>
                <td class="text-right" style="font-weight: bold;">{{ number_format($totalKeseluruhan, 0, ',', '.') }}
                </td>
            </tr>
        </tbody>
    </table>

</body>

</html>