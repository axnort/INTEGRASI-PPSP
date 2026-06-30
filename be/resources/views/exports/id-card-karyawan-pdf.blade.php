<!DOCTYPE html>
<html lang="id">

<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <style>
        @font-face {
            font-family: 'Montserrat';
            src: url('{{ public_path("fonts/Montserrat-Regular.ttf") }}') format('truetype');
            font-weight: 400;
        }

        @font-face {
            font-family: 'Montserrat';
            src: url('{{ public_path("fonts/Montserrat-Medium.ttf") }}') format('truetype');
            font-weight: 500;
        }

        @font-face {
            font-family: 'Montserrat';
            src: url('{{ public_path("fonts/Montserrat-SemiBold.ttf") }}') format('truetype');
            font-weight: 600;
        }

        @font-face {
            font-family: 'Montserrat';
            src: url('{{ public_path("fonts/Montserrat-Bold.ttf") }}') format('truetype');
            font-weight: 700;
        }

        @font-face {
            font-family: 'Montserrat';
            src: url('{{ public_path("fonts/Montserrat-ExtraBold.ttf") }}') format('truetype');
            font-weight: 800;
        }

        @page {
            margin: 0;
            size: 1011px 638px;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        html,
        body {
            width: 1011px;
            height: 638px;
            font-family: 'Montserrat', Helvetica, sans-serif;
            color: #000;
        }

        .page {
            width: 1011px;
            height: 638px;
            position: relative;
            overflow: hidden;
            background: #fff;
            page-break-after: always;
        }

        .page:last-child {
            page-break-after: auto;
        }

        /* Front Page Styles */
        .header {
            position: absolute;
            left: 0;
            top: 45px;
            width: 1011px;
            height: 106px;
        }

        .logo-sekolah {
            position: absolute;
            left: 61px;
            top: 0;
            height: 106px;
            width: auto;
        }

        .header-texts {
            position: absolute;
            left: 165px;
            top: 20px;
        }

        .txt-yayasan {
            font-size: 18px;
            font-weight: 500;
            display: block;
            */ margin-bottom: 5px;
        }

        .txt-sekolah {
            font-size: 32px;
            font-weight: 700;
            display: block;
        }

        .yellow-line {
            position: absolute;
            left: 0;
            top: 163px;
            width: 1011px;
            height: 4px;
            background: #eda60f;
        }

        .title-identitas {
            position: absolute;
            left: 70px;
            top: 202px;
            font-size: 32px;
            font-weight: 800;
            color: #265f9c;
            text-transform: uppercase;
        }

        .emp-name {
            position: absolute;
            left: 76px;
            top: 296px;
            font-size: 32px;
            font-weight: 600;
            color: #265f9c;
            width: 572px;
        }

        .info-table {
            position: absolute;
            left: 76px;
            top: 361px;
            font-size: 20px;
            font-weight: 700;
            border-collapse: collapse;
        }

        .info-table td {
            padding-bottom: 9px;
            vertical-align: top;
        }

        .info-label {
            width: 138px;
        }

        .info-colon {
            width: 27px;
        }

        .info-value {
            width: 407px;
            font-weight: 700;
        }

        .issued-text-front,
        .issued-text-back {
            position: absolute;
            left: 76px;
            top: 550px;
            font-size: 16px;
            font-weight: 500;
        }

        .photo-frame {
            position: absolute;
            left: 691px;
            top: 220px;
            width: 249px;
            height: 333px;
            border: 2px solid #000;
            overflow: hidden;
            background: #eee;
        }

        .photo-frame img {
            width: 249px;
            height: 333px;
            display: block;
        }

        /* Back Page Styles */
        .back-content-left {
            position: absolute;
            left: 76px;
            top: 100px;
            width: 500px;
        }

        .back-title {
            font-size: 32px;
            font-weight: 800;
            color: #265f9c;
            margin-bottom: 20px;
        }

        .contact-info {
            font-size: 20px;
            line-height: 1.35;
            font-weight: 500;
            margin-bottom: 20px;
        }

        .address-info {
            font-size: 22px;
            font-weight: 700;
            color: #265f9c;
            line-height: 1.35;
        }

        .qr-frame {
            position: absolute;
            left: 650px;
            top: 152px;
            width: 333px;
            height: 333px;
        }

        .qr-frame img {
            width: 333px;
            height: 333px;
            display: block;
        }
    </style>
</head>

<body>
    <!-- Front Page -->
    <div class="page">
        <div class="header">
            <img src="{{ public_path('images/logogram.png') }}" class="logo-sekolah">
            <div class="header-texts">
                <span class="txt-yayasan">YAYASAN BOPKRI YOGYAKARTA</span>
                <span class="txt-sekolah">SMK BOPKRI 2 YOGYAKARTA</span>
            </div>
        </div>

        <div class="yellow-line"></div>

        <div class="title-identitas">KARTU IDENTITAS</div>
        <div class="emp-name">{{ $karyawan->NAMA_KARYAWAN }}</div>

        <table class="info-table">
            <tr>
                <td class="info-label">NIP</td>
                <td class="info-colon">:</td>
                <td class="info-value">{{ $karyawan->NIP_KARYAWAN }}</td>
            </tr>
            <tr>
                <td class="info-label">Unit</td>
                <td class="info-colon">:</td>
                <td class="info-value">{{ optional($karyawan->unit)->nama_unit ?? '-' }}</td>
            </tr>
            <tr>
                <td class="info-label">E-mail</td>
                <td class="info-colon">:</td>
                <td class="info-value">{{ $karyawan->EMAIL_KARYAWAN ?? '-' }}</td>
            </tr>
            <tr>
                <td class="info-label">Pegawai</td>
                <td class="info-colon">:</td>
                <td class="info-value">{{ $karyawan->STATUS_KEPEGAWAIAN ?? '-' }}</td>
            </tr>
        </table>

        <div class="issued-text-front">Diterbitkan pada
            {{ now()->timezone('Asia/Jakarta')->locale('id')->translatedFormat('d F Y \p\u\k\u\l H.i \W\I\B') }}</div>

        <div class="photo-frame">
            @if($foto)
                <img src="{{ $foto }}">
            @else
                <div style="padding-top:150px;text-align:center;color:#ccc;font-weight:bold;">FOTO</div>
            @endif
        </div>
    </div>

    <!-- Back Page -->
    <div class="page">

        <div class="back-content-left">
            <div class="back-title">PEGAWAI TERVERIFIKASI</div>

            <div class="contact-info">
                Telepon: (0274) 376563<br>
                E-Mail: smkbopkriyogyakarta@gmail.com<br>
                Website: www.smkbopkri2yogya.sch.id
            </div>

            <div class="address-info">
                Jl. Kapten Laut Samadikun No.6,<br>
                Wirogunan, Mergangsan, DI Yogyakarta<br>
                55151
            </div>
        </div>

        <div class="issued-text-back">Diterbitkan pada
            {{ now()->timezone('Asia/Jakarta')->translatedFormat('d F Y \p\u\k\u\l H.i \W\I\B') }}</div>

        <div class="qr-frame">
            <img src="{{ $signatureQr }}" alt="QR Code">
        </div>
    </div>
</body>

</html>