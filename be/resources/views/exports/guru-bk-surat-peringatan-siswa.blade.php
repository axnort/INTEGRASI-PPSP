<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Surat Peringatan {{ $level }}</title>
    <style>
        @page {
            margin: 12mm 11mm 12mm 11mm;
        }

        body {
            font-family: "Times New Roman", Times, serif;
            font-size: 12pt;
            color: #000000;
        }

        .page {
            position: relative;
            min-height: 273mm;
        }

        .header {
            position: relative;
            padding: 8px 0 10px;
            border-bottom: 3px solid #EDA60F;
            text-align: center;
            line-height: 1.15;
        }

        .header-logo {
            position: absolute;
            top: 0;
            left: 14px;
            width: 68px;
            height: 68px;
            object-fit: contain;
        }

        .header-motto {
            position: absolute;
            top: 70px;
            left: 6px;
            width: 88px;
            margin: 0;
            font-size: 8pt;
            font-style: italic;
            white-space: nowrap;
            text-align: center;
        }

        .foundation-name {
            margin: 0;
            font-size: 10pt;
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
        }

        .contact-icon {
            display: inline-block;
            width: 9px;
            height: 9px;
            margin-top: 0;
            vertical-align: -1px;
        }

        .contact-separator {
            margin: 0 6px;
        }

        .title {
            margin-top: 22px;
            text-align: center;
            font-weight: bold;
            line-height: 1.35;
        }

        .title p {
            margin: 0;
        }

        .content {
            width: 608px;
            margin: 24px 0 0 58px;
            line-height: 1.5;
        }

        .content p {
            margin: 0 0 14px;
        }

        .identity {
            width: 608px;
            margin: 0 0 14px;
            border-collapse: collapse;
        }

        .identity td {
            padding: 0 0 2px;
            vertical-align: top;
        }

        .identity td:first-child {
            width: 150px;
        }

        .identity td:nth-child(2) {
            width: 12px;
            text-align: center;
        }

        .paragraph {
            text-align: justify;
            width: 608px;
        }

        .signature {
            width: 245px;
            margin: 34px 58px 0 auto;
            text-align: center;
            line-height: 1.2;
        }

        .signature p {
            margin: 0;
        }

        .signature-image {
            width: 165px;
            height: 88px;
            object-fit: contain;
            margin: -2px auto -8px;
            display: block;
        }

        .footer {
            position: absolute;
            left: 0;
            right: 0;
            bottom: 10mm;
            text-align: center;
            font-size: 8pt;
            font-style: italic;
            line-height: 1;
        }

        .footer p {
            margin: 0;
        }

        .footer-line {
            position: relative;
            height: 7px;
            margin: 7px 0;
        }

        .footer-line::before {
            content: "";
            position: absolute;
            top: 2px;
            left: 0;
            right: 0;
            height: 2px;
            background: #EDA60F;
        }

        .footer-line::after {
            content: "";
            position: absolute;
            top: 0;
            left: 50%;
            width: 260px;
            height: 7px;
            margin-left: -130px;
            background: #EDA60F;
        }
    </style>
</head>
<body>
    <div class="page">
        <div class="header">
            @if (!empty($logo))
                <img class="header-logo" src="{{ $logo }}" alt="Logo SMK BOPKRI 2 Yogyakarta">
            @endif
            <p class="header-motto">Develop Your Talents</p>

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

        <div class="title">
            <p>SURAT PERINGATAN {{ $level }}</p>
            <p style="font-weight: normal;">---------------------------------------------</p>
            <p style="font-weight: normal;">Nomor : {{ $nomorSurat }}</p>
        </div>

        <div class="content">
            <p>Yang bertandatangan di bawah ini;</p>

            <table class="identity">
                <tr>
                    <td>Nama</td>
                    <td>:</td>
                    <td>{{ $school['principalName'] }}</td>
                </tr>
                <tr>
                    <td>Jabatan</td>
                    <td>:</td>
                    <td>{{ $school['principalTitle'] }}</td>
                </tr>
                <tr>
                    <td>Satuan Kerja</td>
                    <td>:</td>
                    <td>{{ $school['workUnit'] }}</td>
                </tr>
                <tr>
                    <td>NPSN</td>
                    <td>:</td>
                    <td>{{ $school['npsn'] }}</td>
                </tr>
            </table>

            <p>Memberikan <strong><em>SURAT PERINGATAN {{ $level }}</em></strong> kepada;</p>

            <table class="identity">
                <tr>
                    <td>Nama</td>
                    <td>:</td>
                    <td>{{ $siswa['NAMA_SISWA_TETAP'] ?? '-' }}</td>
                </tr>
                <tr>
                    <td>Nomor induk siswa</td>
                    <td>:</td>
                    <td>{{ $siswa['NISN_SISWA'] ?? '-' }}</td>
                </tr>
                <tr>
                    <td>Kelas</td>
                    <td>:</td>
                    <td>{{ $siswa['kelas']['KODE_KELAS'] ?? '-' }}</td>
                </tr>
                <tr>
                    <td>Konsentrasi keahlian</td>
                    <td>:</td>
                    <td>{{ $siswa['JURUSAN'] ?? '-' }}</td>
                </tr>
            </table>

            <p class="paragraph">karena sikap, perilaku oleh siswa tersebut di atas selama mengikuti pelajaran di sekolah.</p>

            @if ($level === 'III')
                <p class="paragraph">
                    Apabila dalam kurun waktu tertentu (7 hari kerja) siswa tersebut masih melakukan kesalahan yang sama atau kesalahan lain dan berulang-ulang, maka peserta didik <strong><em>mengundurkan diri diketahui orang tua atau dikembalikan kepada orang tua.</em></strong>
                </p>
            @else
                <p class="paragraph">
                    Apabila dalam kurun waktu tertentu (7 hari kerja) siswa tersebut masih melakukan kesalahan yang sama atau kesalahan lain dan berulang-ulang akan diberikan dan diterbitkan <strong><em>SURAT PERINGATAN {{ $nextLevel }}.</em></strong>
                </p>
            @endif

            <p class="paragraph">
                <strong><em>SURAT PERINGATAN</em></strong> ini diberikan untuk dapat dijadikan pedoman dan motivasi perbaikan sikap, perilaku dan kedisiplinan siswa yang bersangkutan.
            </p>
        </div>

        <div class="signature">
            <p>Yogyakarta, {{ $tanggalSurat }}</p>
            <p>{{ $school['principalTitle'] }}</p>
            @if (!empty($signature))
                <img class="signature-image" src="{{ $signature }}" alt="Tanda tangan kepala sekolah">
            @endif
            <p>{{ $school['principalName'] }}</p>
            <p>NIY. {{ $school['principalNiy'] }}</p>
        </div>

        <div class="footer">
            <p>Kasih - Integritas - Pelayanan Yang Tulus</p>
            <div class="footer-line"></div>
            <p>Being Good Being Smarts</p>
        </div>
    </div>
</body>
</html>
