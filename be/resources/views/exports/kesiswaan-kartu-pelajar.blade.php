<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Kartu Pelajar</title>
    <style>
        @page { margin: 0; size: A4 portrait; }
        * { box-sizing: border-box; }
        body {
            margin: 0;
            color: #1a1a1a;
            font-family: "Times New Roman", serif;
            background: #fff;
        }
        .card {
            position: absolute;
            left: 62mm;
            width: 86mm;
            height: 54mm;
            overflow: hidden;
            border: .25mm solid #d7dee8;
            background: #f6f7f9;
        }
        .front { top: 36mm; }
        .back { top: 118mm; }
        .header {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: 18.2mm;
            color: #fff;
            text-align: center;
            background: #265f9c;
        }
        .color-background {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            z-index: 0;
        }
        .header-content {
            position: relative;
            z-index: 1;
        }
        .header-line {
            position: absolute;
            left: 2.8mm;
            top: 12.6mm;
            width: 80.4mm;
            height: .18mm;
            background: #fff;
            z-index: 2;
        }
        .logo {
            position: absolute;
            left: 2.8mm;
            top: 2mm;
            width: 8.5mm;
            height: 8.5mm;
            object-fit: contain;
        }
        .foundation {
            position: absolute;
            top: 2.15mm;
            left: 0;
            width: 100%;
            font-size: 4.6pt;
            line-height: 1;
        }
        .school-name {
            position: absolute;
            top: 4.75mm;
            left: 0;
            width: 100%;
            font-weight: bold;
            font-size: 5.9pt;
            line-height: 1;
        }
        .school-address {
            position: absolute;
            top: 7.6mm;
            left: 0;
            width: 100%;
            font-style: italic;
            font-size: 4.2pt;
            line-height: 1;
        }
        .contacts {
            position: absolute;
            top: 10.3mm;
            left: 0;
            width: 100%;
            font-size: 4.1pt;
            line-height: 1;
            white-space: nowrap;
        }
        .contacts img {
            width: 1.35mm;
            height: 1.35mm;
            vertical-align: -0.1mm;
        }
        .student-name {
            position: absolute;
            top: 13.90mm;
            left: 11mm;
            right: 11mm;
            color: #fff;
            text-align: center;
            font-size: 9.2pt;
            line-height: 1;
            white-space: nowrap;
            overflow: hidden;
        }
        .photo {
            position: absolute;
            left: 4mm;
            top: 19.5mm;
            width: 15.6mm;
            height: 22.1mm;
            object-fit: cover;
        }
        .photo-placeholder {
            position: absolute;
            left: 4mm;
            top: 19.5mm;
            width: 15.6mm;
            height: 22.1mm;
            color: #fff;
            font: bold 18pt Arial, sans-serif;
            line-height: 22.1mm;
            text-align: center;
            background: #265f9c;
        }
        .barcode {
            position: absolute;
            left: 4mm;
            top: 42.2mm;
            width: 15.6mm;
            height: 5mm;
        }
        .student-info {
            position: absolute;
            left: 21.2mm;
            top: 20.1mm;
            width: 61mm;
            border-collapse: collapse;
            font-size: 4.2pt;
            line-height: 1;
        }
        .student-info td { padding: 0 0 1.05mm; vertical-align: top; }
        .student-info .label { width: 14mm; font-weight: bold; font-size: 4.5pt; }
        .student-info .colon { width: .8mm; }
        .student-info td:last-child { width: 46mm; }
        .signature {
            position: absolute;
            left: 57.5mm;
            top: 34mm;
            width: 20.5mm;
            height: 10.5mm;
            object-fit: contain;
        }
        .signature-label {
            position: absolute;
            left: 57mm;
            top: 33.4mm;
            width: 28mm;
            text-align: center;
            font-weight: bold;
            font-size: 3.5pt;
            line-height: 1.5;
        }
        .principal {
            position: absolute;
            left: 59mm;
            top: 44.2mm;
            width: 24mm;
            padding-top: .4mm;
            border-top: .15mm solid #585858;
            text-align: center;
            font-size: 3.3pt;
            font-weight: bold;
            line-height: 1;
        }
        .principal span {
            display: block;
            margin-top: .25mm;
            font-size: 2.7pt;
            font-weight: normal;
            line-height: 1;
        }
        .footer {
            position: absolute;
            left: 0;
            bottom: 0;
            width: 100%;
            height: 4.6mm;
            padding: 1.45mm 0 0 4.2mm;
            font-size: 4.5pt;
            font-style: italic;
            background: #27608a;
            z-index: 3;
        }
        .footer-text {
            position: relative;
            z-index: 4;
        }
        .back-header {
            position: relative;
            height: 6mm;
            padding-top: 4.35mm;
            color: #fff;
            text-align: center;
            font-weight: bold;
            font-size: 5.7pt;
            line-height: 1;
            background: #265f9c;
        }
        .back-header-text {
            position: relative;
            z-index: 1;
        }
        .back-content {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            padding: 0;
            font-size: 3.7pt;
            line-height: 1;
        }
        .back-content strong { font-size: 4.3pt; }
        .library-hours-title {
            position: absolute;
            left: 4.5mm;
            top: 13.2mm;
        }
        .library-hours {
            position: absolute;
            left: 4.5mm;
            top: 15.45mm;
        }
        .back-divider-top,
        .back-divider-bottom {
            position: absolute;
            left: 4mm;
            right: 4mm;
            height: .16mm;
            background: #214f82;
        }
        .back-divider-top { top: 18.85mm; }
        .back-divider-bottom { top: 41.35mm; }
        .rules-title {
            position: absolute;
            left: 4.5mm;
            top: 21mm;
        }
        .rules {
            position: absolute;
            left: 4.8mm;
            top: 23.8mm;
            margin: 0;
            padding-left: 2.4mm;
            font-size: 3.45pt;
            line-height: 2.55mm;
        }
        .quote {
            position: absolute;
            left: 4mm;
            right: 4mm;
            top: 43.50mm;
            color: #214f82;
            text-align: center;
            font-size: 4.1pt;
            line-height: 1;
            font-style: italic;
        }
    </style>
</head>
<body>
@php
    $initials = collect(preg_split('/\s+/', trim($siswa->NAMA_SISWA_TETAP ?? 'Siswa')))
        ->filter()
        ->take(2)
        ->map(fn ($word) => mb_strtoupper(mb_substr($word, 0, 1)))
        ->implode('');
    $alamat = collect([
        $siswa->ALAMAT_JALAN_SISWA,
        $siswa->KELURAHAN_SISWA,
        $siswa->KECAMATAN_SISWA,
        $siswa->KOTA_KAB_SISWA,
    ])->filter()->implode(', ') ?: '-';
    $tanggalLahir = $siswa->TGL_LAHIR_SISWA
        ? $siswa->TGL_LAHIR_SISWA->locale('id')->translatedFormat('d F Y')
        : '-';
    $tempatTanggalLahir = collect([$siswa->TEMPAT_LAHIR_SISWA, $tanggalLahir])
        ->filter(fn ($value) => $value && $value !== '-')
        ->implode(', ') ?: '-';
    $kelasJurusan = collect([$kelas, $jurusan])->filter()->implode(' / ') ?: '-';
@endphp

<section class="card front">
    <div class="header">
        <img class="color-background" src="{{ $headerBackgroundDataUri }}" alt="">
        <div class="header-content">
            <img class="logo" src="{{ $logoDataUri }}" alt="">
            <div class="foundation">YAYASAN BOPKRI YOGYAKARTA</div>
            <div class="school-name">SEKOLAH MENENGAH KEJURUAN BOPKRI 2 YOGYAKARTA</div>
            <div class="school-address">Jl. Kapten Laut Samadikun No.6 Wirogunan, Mergangsan, Yogyakarta 55151</div>
            <div class="contacts">
                <img src="{{ $telephoneDataUri }}" alt=""> (0274) 376563 &nbsp;|&nbsp;
                <img src="{{ $mailDataUri }}" alt=""> bopkri2smk@gmail.com &nbsp;|&nbsp;
                <img src="{{ $webDataUri }}" alt=""> smkbopkri2.sch.id
            </div>
        </div>
        <div class="header-line"></div>
    </div>
    <div class="student-name">{{ $siswa->NAMA_SISWA_TETAP ?: '-' }}</div>

    @if ($photoDataUri)
        <img class="photo" src="{{ $photoDataUri }}" alt="">
    @else
        <div class="photo-placeholder">{{ $initials ?: 'S' }}</div>
    @endif
    <img class="barcode" src="{{ $barcodeDataUri }}" alt="">

    <table class="student-info">
        <tr><td class="label">NISN/NIS</td><td class="colon">:</td><td>{{ $siswa->NISN_SISWA ?: '-' }}</td></tr>
        <tr><td class="label">Kelas/Jurusan</td><td class="colon">:</td><td>{{ $kelasJurusan }}</td></tr>
        <tr><td class="label">Tempat Tgl. Lahir</td><td class="colon">:</td><td>{{ $tempatTanggalLahir }}</td></tr>
        <tr><td class="label">Alamat</td><td class="colon">:</td><td>{{ $alamat }}</td></tr>
        <tr><td class="label">Agama</td><td class="colon">:</td><td>{{ $agama ?: '-' }}</td></tr>
    </table>

    <div class="signature-label">Mengetahui<br>Kepala Sekolah</div>
    <img class="signature" src="{{ $signatureDataUri }}" alt="">
    <div class="principal">Veronica, M.Pd.<span>NIY. 015 920 570</span></div>
    <div class="footer">
        <img class="color-background" src="{{ $footerBackgroundDataUri }}" alt="">
        <span class="footer-text">*Berlaku selama menjadi siswa</span>
    </div>
</section>

<section class="card back">
    <div class="back-header">
        <img class="color-background" src="{{ $backHeaderBackgroundDataUri }}" alt="">
        <span class="back-header-text">PERPUSTAKAAN SMK BOPKRI 2 YOGYAKARTA</span>
    </div>
    <div class="back-content">
        <strong class="library-hours-title">Jam Layanan:</strong>
        <span class="library-hours">Senin - Jumat: 07.00 - 15.00 WIB</span>
        <div class="back-divider-top"></div>
        <strong class="rules-title">Peraturan Perpustakaan:</strong>
        <ol class="rules">
            <li>Kartu wajib dibawa saat meminjam buku.</li>
            <li>Maksimal peminjaman 3 buku.</li>
            <li>Lama peminjaman 7 hari kerja.</li>
            <li>Denda keterlambatan: Rp -</li>
            <li>Kartu tidak boleh dipindahtangankan.</li>
            <li>Buku rusak/hilang wajib mengganti.</li>
        </ol>
        <div class="back-divider-bottom"></div>
        <div class="quote">"Membaca adalah jendela dunia"</div>
    </div>
    <div class="footer">
        <img class="color-background" src="{{ $footerBackgroundDataUri }}" alt="">
        <span class="footer-text">*Berlaku selama menjadi siswa</span>
    </div>
</section>
</body>
</html>
