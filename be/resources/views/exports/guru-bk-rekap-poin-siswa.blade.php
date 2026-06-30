<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Rekap Poin Siswa</title>
    <style>
        body {
            font-family: "Times New Roman", serif;
            font-size: 11px;
            color: #111827;
        }

        .page {
            position: relative;
            z-index: 1;
        }

        .watermark {
            position: fixed;
            top: 30%;
            left: 0;
            width: 100%;
            text-align: center;
            opacity: 0.06;
            z-index: 0;
        }

        .watermark img {
            display: block;
            width: 180px;
            margin: 0 auto 12px;
        }

        .watermark-text {
            color: #1d4f91;
            font-size: 38px;
            font-weight: bold;
            letter-spacing: 1px;
            text-transform: uppercase;
        }

        .header {
            margin-bottom: 16px;
            padding: 10px 0 14px;
            border-bottom: 3px solid #eda60f;
            text-align: center;
        }

        .header-logo {
            position: fixed;
            top: 14px;
            left: 8px;
            width: 60px;
            height: 60px;
            object-fit: contain;
        }

        .foundation-name {
            margin: 0;
            font-size: 12px;
        }

        .school-name {
            margin: 2px 0 4px;
            color: #2f68a7;
            font-size: 16px;
            font-weight: bold;
            text-transform: uppercase;
        }

        .school-address,
        .school-contact {
            margin: 1px 0;
            font-size: 11px;
        }

        .contact-icon {
            display: inline-block;
            width: 8px;
            height: 8px;
            vertical-align: -1px;
        }

        .contact-separator {
            margin: 0 6px;
        }

        h1 {
            margin: 12px 0 10px;
            font-size: 18px;
            text-align: center;
            text-transform: uppercase;
        }

        table {
            width: 100%;
            border-collapse: collapse;
        }

        .meta {
            margin-bottom: 12px;
        }

        .meta td {
            padding: 3px 0;
            vertical-align: top;
        }

        .meta td:first-child {
            width: 145px;
            font-weight: bold;
            white-space: nowrap;
        }

        .summary {
            margin-bottom: 14px;
        }

        .summary th,
        .summary td,
        .data th,
        .data td {
            border: 1px solid #d1d5db;
            padding: 6px;
            vertical-align: top;
        }

        .summary th,
        .data th {
            background: #2f68a7;
            color: #ffffff;
            font-size: 10px;
            text-align: center;
        }

        .group-title {
            margin: 12px 0 6px;
            color: #1f2937;
            font-size: 13px;
            font-weight: bold;
        }

        .text-center {
            text-align: center;
        }

        .text-right {
            text-align: right;
        }

        .nowrap {
            white-space: nowrap;
        }
    </style>
</head>
<body>
    <div class="watermark">
        @if (!empty($logo))
            <img src="{{ $logo }}" alt="Logo SMK BOPKRI 2 Yogyakarta">
        @endif
        <div class="watermark-text">SMK BOPKRI 2 YOGYAKARTA</div>
    </div>

    <div class="page">
        <div class="header">
            @if (!empty($logo))
                <img class="header-logo" src="{{ $logo }}" alt="Logo SMK BOPKRI 2 Yogyakarta">
            @endif

            <p class="foundation-name">{{ $school['foundation'] }}</p>
            <p class="school-name">{{ $school['name'] }}</p>
            <p class="school-address">{{ $school['address'] }}</p>
            <p class="school-contact">
                @if (!empty($phoneIcon))
                    <img class="contact-icon" src="{{ $phoneIcon }}" alt="Telepon">
                @endif
                {{ $school['phone'] }}
                <span class="contact-separator">|</span>
                @if (!empty($mailIcon))
                    <img class="contact-icon" src="{{ $mailIcon }}" alt="Email">
                @endif
                {{ $school['email'] }}
                <span class="contact-separator">|</span>
                @if (!empty($webIcon))
                    <img class="contact-icon" src="{{ $webIcon }}" alt="Website">
                @endif
                {{ $school['website'] }}
            </p>
        </div>

        <h1>Rekap Poin Siswa</h1>

        <table class="meta">
            <tr>
                <td>Tanggal Cetak</td>
                <td>: {{ $generatedAt->format('d-m-Y') }}</td>
            </tr>
            <tr>
                <td>Tahun Angkatan</td>
                <td>: {{ $filters['tahun_angkatan'] }}</td>
            </tr>
            <tr>
                <td>Kelas</td>
                <td>: {{ $filters['kelas'] }}</td>
            </tr>
            <tr>
                <td>Kata Kunci</td>
                <td>: {{ $filters['search'] }}</td>
            </tr>
            <tr>
                <td>Total Siswa</td>
                <td>: {{ $ringkasan['total_siswa'] }} siswa</td>
            </tr>
        </table>

        @foreach ($groupedRows as $kelas => $items)
            <div class="group-title">Kelas: {{ $kelas }}</div>
            <table class="data">
                <thead>
                    <tr>
                        <th style="width: 28px;">No</th>
                        <th style="width: 88px;">NISN</th>
                        <th>Nama Siswa</th>
                        <th style="width: 90px;">Jurusan</th>
                        <th style="width: 70px;">Prestasi</th>
                        <th style="width: 80px;">Pelanggaran</th>
                        <th style="width: 72px;">Poin Prestasi</th>
                        <th style="width: 82px;">Poin Pelanggaran</th>
                        <th style="width: 64px;">Poin Akhir</th>
                        <th style="width: 58px;">SP</th>
                    </tr>
                </thead>
                <tbody>
                    @foreach ($items as $index => $row)
                        <tr>
                            <td class="text-center">{{ $index + 1 }}</td>
                            <td class="nowrap">{{ $row['NISN_SISWA'] ?: '-' }}</td>
                            <td>{{ $row['NAMA_SISWA_TETAP'] ?: '-' }}</td>
                            <td>{{ $row['JURUSAN'] ?: '-' }}</td>
                            <td class="text-center">{{ $row['total_data_prestasi'] }}</td>
                            <td class="text-center">{{ $row['total_data_pelanggaran'] }}</td>
                            <td class="text-center">{{ $row['total_poin_prestasi'] }}</td>
                            <td class="text-center">{{ $row['total_poin_pelanggaran'] }}</td>
                            <td class="text-center">{{ $row['total_poin_akhir'] }}</td>
                            <td class="text-center">{{ $row['rekomendasi_surat']['label'] ?? '-' }}</td>
                        </tr>
                    @endforeach
                </tbody>
            </table>
        @endforeach
    </div>
</body>
</html>
