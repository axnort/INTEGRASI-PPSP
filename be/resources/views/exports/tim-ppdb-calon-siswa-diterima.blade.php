<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Hasil Seleksi Calon Siswa</title>
    <style>
        body {
            font-family: "Times New Roman";
            font-size: 12px;
            color: #1f2937;
        }

        .page {
            position: relative;
            z-index: 1;
        }

        .watermark {
            position: fixed;
            top: 34%;
            left: 0;
            width: 100%;
            text-align: center;
            opacity: 0.08;
            z-index: 0;
        }

        .watermark img {
            width: 180px;
            margin: 0 auto 14px;
            display: block;
        }

        .watermark-text {
            font-size: 42px;
            font-weight: bold;
            letter-spacing: 1px;
            color: #1d4f91;
            text-transform: uppercase;
        }

        .header {
            margin-bottom: 18px;
            padding: 16px 0 18px;
            border-bottom: 3px solid #EDA60F;
            text-align: center;
        }

        .header-logo {
            position: fixed;
            top: 18px;
            left: 8px;
            width: 68px;
            height: 68px;
            object-fit: contain;
            display: block;
        }

        .header-content {
            text-align: center;
            color: #111111;
        }

        .foundation-name {
            margin: 0;
            font-size: 13px;
            color: #111111;
        }

        .school-name {
            margin: 2px 0 4px;
            font-size: 17px;
            font-weight: bold;
            color: #2f68a7;
            text-transform: uppercase;
        }

        .school-address,
        .school-contact {
            margin: 1px 0;
            font-size: 12px;
            color: #111111;
        }

        .contact-icon {
            display: inline-block;
            width: 9px;
            height: 9px;
            margin: 4px 0 0 0;
            vertical-align: middle;
        }

        .contact-separator {
            margin: 0 6px;
        }

        h1 {
            margin: 14px 0 4px;
            font-size: 20px;
        }

        .subtitle {
            margin: 0 0 18px;
            color: #4b5563;
        }

        .meta {
            width: 100%;
            margin-bottom: 18px;
            border-collapse: collapse;
        }

        .meta td {
            padding: 4px 0;
            vertical-align: top;
        }

        .meta td:first-child {
            width: 155px;
            font-weight: bold;
            white-space: nowrap;
        }

        table.data {
            width: 100%;
            border-collapse: collapse;
        }

        table.data th,
        table.data td {
            border: 1px solid #d1d5db;
            padding: 8px;
            text-align: left;
            vertical-align: top;
        }

        table.data th {
            background: #2f68a7;
            color: #ffffff;
            font-size: 11px;
        }

        .text-center {
            text-align: center;
        }
    </style>
</head>
<body>
    <div class="watermark">
        @if (!empty($watermarkLogo))
            <img src="{{ $watermarkLogo }}" alt="Logo SMK BOPKRI 2 Yogyakarta">
        @endif
        <div class="watermark-text">SMK BOPKRI 2 YOGYAKARTA</div>
    </div>

    <div class="page">
        <div class="header">
            @if (!empty($watermarkLogo))
                <img class="header-logo" src="{{ $watermarkLogo }}" alt="Logo SMK BOPKRI 2 Yogyakarta">
            @endif

            <div class="header-content">
                <p class="foundation-name">YAYASAN BOPKRI YOGYAKARTA</p>
                <p class="school-name">SEKOLAH MENENGAH KEJURUAN BOPKRI 2 YOGYAKARTA</p>
                <p class="school-address">Jalan Kapten Laut Samadikun 6 Wirogunan Mergangsan Yogyakarta 55151</p>
                <p class="school-contact">
                    @if (!empty($phoneIcon))
                        <img class="contact-icon" src="{{ $phoneIcon }}" alt="Telepon">
                    @endif
                    (0274) 376563
                    <span class="contact-separator">|</span>
                    @if (!empty($mailIcon))
                        <img class="contact-icon" src="{{ $mailIcon }}" alt="Email">
                    @endif
                    bopkri2smk@gmail.com
                    <span class="contact-separator">|</span>
                    @if (!empty($webIcon))
                        <img class="contact-icon" src="{{ $webIcon }}" alt="Website">
                    @endif
                    smkbopkri2yogya.sch.id
                </p>
            </div>
        </div>

        <h1>Hasil Seleksi Calon Siswa</h1>

        <table class="meta">
            <tr>
                <td>Tanggal Cetak</td>
                <td>: {{ $generatedAt->format('d-m-Y') }}</td>
            </tr>
            <tr>
                <td>Jalur Pendaftaran</td>
                <td>: {{ $filters['jalur'] }}</td>
            </tr>
            <tr>
                <td>Tahun Ajaran</td>
                <td>: {{ $filters['tahun_ajaran'] }}</td>
            </tr>
            <tr>
                <td>Status Penerimaan</td>
                <td>: {{ $filters['status'] }}</td>
            </tr>
            <tr>
                <td>Kata Kunci</td>
                <td>: {{ $filters['search'] }}</td>
            </tr>
            <tr>
                <td>Total Data</td>
                <td>: {{ $rows->count() }} calon siswa</td>
            </tr>
        </table>

        <table class="data">
            <thead>
                <tr>
                    <th style="width: 34px;">No</th>
                    <th style="width: 112px;">No Pendaftaran</th>
                    <th>Nama Calon</th>
                    <th style="width: 90px;">NISN</th>
                    <th>Jalur</th>
                    <th style="width: 120px;">Tahun Ajaran</th>
                    <th style="width: 82px;">Status</th>
                </tr>
            </thead>
            <tbody>
                @foreach ($rows as $index => $row)
                    <tr>
                        <td class="text-center">{{ $index + 1 }}</td>
                        <td>{{ $row->NO_PENDAFTARAN ?: '-' }}</td>
                        <td>{{ $row->calonSiswa?->NAMA_CALON ?: '-' }}</td>
                        <td>{{ $row->calonSiswa?->NISN_CALON ?: '-' }}</td>
                        <td>{{ $row->jalurPendaftaran?->NAMA_JALUR ?: '-' }}</td>
                        <td>
                            {{ $row->tahunAjaran?->TA ?: '-' }}
                            @if (!empty($row->tahunAjaran?->SEMESTER))
                                - {{ $row->tahunAjaran?->SEMESTER }}
                            @endif
                        </td>
                        <td>
                            @if (in_array($row->STATUS_PENDAF, ['DITERIMA', 'DITERIMA_DRAFT'], true))
                                {{ $row->STATUS_PENDAF === 'DITERIMA' ? 'Diterima' : 'Diterima Draft' }}
                            @else
                                {{ $row->STATUS_PENDAF === 'TIDAK_DITERIMA' ? 'Ditolak' : 'Ditolak Draft' }}
                            @endif
                        </td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    </div>
</body>
</html>
