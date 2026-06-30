<!DOCTYPE html>
<html>

<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8" />
    <title>Profil Karyawan - {{ $karyawan->NAMA_KARYAWAN }}</title>
    <style>
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 11px;
            color: #1A1A1A;
            line-height: 1.15;
            margin: 0;
            padding: 20px 30px;
        }

        /* === KOP SURAT === */
        .kop-surat {
            display: table;
            width: 100%;
            padding-bottom: 8px;
        }

        .kop-col-left,
        .kop-col-dummy {
            display: table-cell;
            width: 85px;
            vertical-align: middle;
            text-align: center;
        }

        .kop-col-right {
            display: table-cell;
            vertical-align: middle;
            text-align: center;
            padding: 0 10px;
        }

        .kop-logo-main {
            width: 65px;
            height: auto;
        }

        .kop-yayasan {
            font-size: 9.5px;
            color: #585858;
            letter-spacing: 0.5px;
        }

        .kop-sekolah {
            font-size: 15px;
            font-weight: bold;
            color: #1A1A1A;
            letter-spacing: 0.5px;
        }

        .kop-alamat {
            font-size: 8.5px;
            color: #585858;
            margin-top: 2px;
        }

        .kop-contact {
            font-size: 8px;
            color: #585858;
            margin-top: 4px;
        }

        .kop-contact-item {
            display: inline;
        }

        .kop-contact-sep {
            margin: 0 4px;
            color: #bbb;
        }

        .kop-icon {
            height: 9px;
            width: auto;
            vertical-align: -4px;
            margin-right: 2px;
        }

        .kop-divider {
            border: none;
            border-top: 1px solid #1A1A1A;
            margin: 6px 0 16px 0;
        }

        /* --- LAYOUT PROFIL --- */
        .doc-title {
            text-align: center;
            margin: 10px 0 20px 0;
        }

        .doc-title h2 {
            color: #1A1A1A;
            font-size: 16px;
            margin: 0;
            text-transform: uppercase;
            letter-spacing: 1px;
        }

        .photo-section {
            float: right;
            width: 110px;
            height: 140px;
            border: 1px solid #CBD5E1;
            border-radius: 6px;
            overflow: hidden;
            text-align: center;
            background-color: #F8FAFC;
        }

        .photo-section img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .no-photo {
            padding-top: 55px;
            color: #94A3B8;
            font-size: 9px;
        }

        .info-table {
            width: 75%;
            border-collapse: collapse;
            margin-bottom: 10px;
        }

        .info-table td {
            padding: 3px 0;
            vertical-align: top;
            font-size: 11px;
        }

        .info-label {
            font-weight: bold;
            color: #585858;
            width: 130px;
        }

        .info-sep {
            width: 15px;
            text-align: center;
            color: #585858;
        }

        .info-value {
            color: #1A1A1A;
        }

        .section-title {
            background: #F8FAFC;
            color: #475569;
            padding: 8px 12px;
            font-weight: bold;
            margin: 20px 0 10px 0;
            border-radius: 4px;
            font-size: 10px;
            text-transform: uppercase;
            border: 1px solid #CBD5E1;
            letter-spacing: 0.5px;
        }

        /* --- DATA TABLE JABATAN --- */
        .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
            margin-top: 10px;
        }

        .data-table thead th {
            background-color: #F8FAFC;
            color: #475569;
            padding: 7px 6px;
            text-align: center;
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border: 1px solid #CBD5E1;
            border-bottom: 2px solid #94A3B8;
        }

        .data-table tbody td {
            border: 1px solid #E2E8F0;
            padding: 6px;
            vertical-align: top;
        }

        .data-table tbody tr:nth-child(even) {
            background-color: #f8f9fb;
        }

        .clear {
            clear: both;
        }

        .footer {
            margin-top: 40px;
            padding-top: 8px;
            border-top: 1px solid #e0e0e0;
            text-align: right;
            font-style: italic;
            font-size: 9px;
            color: #7D7D7E;
        }

        /* TANDA TANGAN */
        .signature-section {
            margin-top: 40px;
            width: 100%;
            display: table;
        }

        .sig-block {
            display: table-cell;
            text-align: right;
            vertical-align: top;
        }

        .sig-title {
            font-size: 11px;
            color: #1A1A1A;
            margin-bottom: 8px;
            text-align: center;
        }

        .sig-name {
            font-size: 11px;
            font-weight: bold;
            color: #1A1A1A;
            text-align: center;
        }

        .sig-nip {
            font-size: 10px;
            color: #585858;
            text-align: center;
        }

        .signature-qr {
            width: 100px;
            height: 100px;
            display: block;
            margin: 0 auto 4px;
        }

        .status-active {
            background: #22C55E;
            color: white;
            padding: 3px 8px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: bold;
            display: inline-block;
        }
    </style>
</head>

<body>

    {{-- KOP SURAT --}}
    @include('exports.partials.kop-surat')

    {{-- JUDUL DOKUMEN --}}
    <div class="doc-title">
        <h2>Biodata Karyawan</h2>
    </div>

    {{-- FOTO --}}
    <div class="photo-section">
        @if(isset($foto) && $foto)
            <img src="{{ $foto }}" alt="Foto">
        @else
            <div class="no-photo">FOTO 3X4</div>
        @endif
    </div>

    {{-- DATA PERSONAL --}}
    <table class="info-table">
        <tr>
            <td class="info-label">NIP</td>
            <td class="info-sep">:</td>
            <td class="info-value" style="font-weight: bold;">{{ $karyawan->NIP_KARYAWAN }}</td>
        </tr>
        <tr>
            <td class="info-label">Nama Lengkap</td>
            <td class="info-sep">:</td>
            <td class="info-value" style="font-size: 12px; font-weight: bold;">
                {{ $karyawan->NAMA_LENGKAP_GELAR ?? $karyawan->NAMA_KARYAWAN }}
            </td>
        </tr>
        <tr>
            <td class="info-label">NIK (No. KTP)</td>
            <td class="info-sep">:</td>
            <td class="info-value">{{ $karyawan->NIK_KARYAWAN ?? '-' }}</td>
        </tr>
        <tr>
            <td class="info-label">Tempat, Tgl Lahir</td>
            <td class="info-sep">:</td>
            <td class="info-value">{{ $karyawan->TEMPAT_LAHIR_KARYAWAN ?? '-' }},
                {{ $karyawan->TGL_LAHIR_KARYAWAN ? \Carbon\Carbon::parse($karyawan->TGL_LAHIR_KARYAWAN)->locale('id')->translatedFormat('d F Y') : '-' }}
            </td>
        </tr>
        <tr>
            <td class="info-label">Jenis Kelamin</td>
            <td class="info-sep">:</td>
            <td class="info-value">{{ $karyawan->GENDER_KARYAWAN == 'L' ? 'Laki-laki' : 'Perempuan' }}</td>
        </tr>
        <tr>
            <td class="info-label">Pendidikan Terakhir</td>
            <td class="info-sep">:</td>
            <td class="info-value">{{ $karyawan->PEND_TERAKHIR_KARYAWAN ?? '-' }}
                {{ $karyawan->PRODI_KARYAWAN ? '(' . $karyawan->PRODI_KARYAWAN . ')' : '' }}
            </td>
        </tr>
    </table>

    <div class="clear"></div>

    {{-- DATA KEPEGAWAIAN --}}
    <div class="section-title">Informasi Kepegawaian</div>
    <table class="info-table" style="width: 100%;">
        <tr>
            <td class="info-label">Status Pegawai</td>
            <td class="info-sep">:</td>
            <td class="info-value"><span class="info-value">{{ ($karyawan->STATUS_KEPEGAWAIAN ?? 'Aktif') }}</span></td>
        </tr>
        <tr>
            <td class="info-label">Golongan</td>
            <td class="info-sep">:</td>
            <td class="info-value">{{ $karyawan->GOLONGAN_KARYAWAN ?? '-' }}</td>
        </tr>
        <tr>
            <td class="info-label">Jabatan Fungsional</td>
            <td class="info-sep">:</td>
            <td class="info-value">{{ $karyawan->JABATAN_FUNGSIONAL ?? '-' }}</td>
        </tr>
        <tr>
            <td class="info-label">Tanggal Masuk</td>
            <td class="info-sep">:</td>
            <td class="info-value">
                {{ $karyawan->TANGGAL_MASUK ? \Carbon\Carbon::parse($karyawan->TANGGAL_MASUK)->format('d/m/Y') : '-' }}
            </td>
        </tr>
    </table>

    {{-- DATA JABATAN STRUKTURAL --}}
    <div class="section-title">Riwayat Jabatan Struktural</div>
    <table class="data-table">
        <thead>
            <tr>
                <th style="width: 30px; text-align: center;">No</th>
                <th style="text-align: left;">Nama Jabatan</th>
                <th style="text-align: center;">Nomor SK</th>
                <th style="text-align: center;">Periode</th>
            </tr>
        </thead>
        <tbody>
            @forelse($karyawan->jabatanStr as $index => $jabatan)
                <tr>
                    <td style="text-align: center;">{{ $index + 1 }}</td>
                    <td style="font-weight: bold;">{{ $jabatan->DESKRIPSI_JABATAN }}</td>
                    <td style="text-align: center;">{{ $jabatan->pivot->NO_SK_JABATAN ?? '-' }}</td>
                    <td style="text-align: center;">
                        {{ \Carbon\Carbon::parse($jabatan->pivot->TGL_MULAI_JABATAN)->format('d/m/Y') }}
                        s/d
                        {{ $jabatan->pivot->TGL_SELESAI_JABATAN ? \Carbon\Carbon::parse($jabatan->pivot->TGL_SELESAI_JABATAN)->format('d/m/Y') : 'Sekarang' }}
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="4" style="text-align: center; color: #888; padding: 15px;">Tidak ada riwayat jabatan
                        struktural tercatat.</td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <table style="width: 100%; margin-top: 40px; font-size: 11px;">
        <tr>
            <td style="width: 50%;"></td>
            <td style="width: 50%; vertical-align: top; text-align: left; padding-left: 30%;">
                Yogyakarta, {{ \Carbon\Carbon::now()->locale('id')->translatedFormat('d F Y') }}<br>
                Karyawan<br>
                @if(!empty($signatureQr))
                    <img src="{{ $signatureQr }}" alt="QR Tanda Tangan"
                        style="width: 100px; height: 100px; margin: 2px 0 0 -9px;">
                @else
                    <div style="height: 108px;"></div>
                @endif
                <br>
                <span style="font-weight: bold;">{{ $karyawan->NAMA_KARYAWAN }}</span><br>
                NIP. {{ $karyawan->NIP_KARYAWAN }}
            </td>
        </tr>
    </table>

    {{-- FOOTER --}}
    @include('exports.partials.footer')

</body>

</html>