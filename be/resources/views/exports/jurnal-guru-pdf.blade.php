<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>Jurnal Harian Guru - {{ $jurnal->guru->NAMA_KARYAWAN ?? 'Guru' }}</title>
    <style>
        /* Foundation: Design System SMK BODA */
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 11px;
            color: #1A1A1A;
            line-height: 1.15;
            margin: 0;
            padding: 20px 30px;
        }

        /* ============================================
           KOP SURAT — 3-column layout
           Edit file ini untuk update tampilan kop di SELURUH template.
        ============================================ */
        .kop-surat {
            display: table;
            width: 100%;
            padding-bottom: 8px;
        }
        .kop-col-left, .kop-col-dummy {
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

        /* === JUDUL DOKUMEN === */
        .doc-title {
            text-align: center;
            margin: 5px 0;
        }
        .doc-title h2 {
            color: #1A1A1A;
            font-size: 16px;
            margin: 0;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .doc-title p {
            margin: 4px 0 0 0;
            color: #585858;
            font-size: 10px;
        }

        /* === INFO HEADER === */
        .info-table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 10px;
        }
        .info-table td {
            padding: 1px 8px;
            vertical-align: top;
            font-size: 11px;
        }
        .info-label {
            font-weight: bold;
            color: #585858;
            width: 140px;
        }
        .info-sep { width: 10px; }
        .info-value { color: #1A1A1A; }

        .status-circle {
            display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-left: 6px; vertical-align: middle;
        }
        .status-menunggu { background: #EDA60F; }
        .status-divalidasi { background: #3B82F6; }
        .status-ditandatangani { background: #22C55E; }
        .status-ditolak { background: #EF4444; }

        /* === TABEL DETAIL JURNAL === */
        .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
            margin-top: 20px;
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
        .col-no { width: 25px; text-align: center; }
        .col-tgl { width: 90px; text-align: center; }
        .col-waktu { width: 55px; text-align: center; }

        /* === TANDA TANGAN === */
        .signature-section {
            margin-top: 40px;
            width: 100%;
            display: table;
        }
        .sig-block {
            display: table-cell;
            width: 33%;
            text-align: center;
            vertical-align: top;
        }
        .sig-title {
            font-size: 10px;
            color: #585858;
            margin-bottom: 8px;
        }
        .sig-line {
            border-bottom: 1px solid #1A1A1A;
            width: 70%;
            margin: 0 auto 4px auto;
        }
        .sig-name {
            font-size: 11px;
            font-weight: bold;
            color: #1A1A1A;
        }
        .sig-nip {
            font-size: 9px;
            color: #585858;
        }
        .signature-qr {
            width: 105px;
            height: 105px;
            display: block;
            margin: 0 auto 4px;
        }

        /* === FOOTER === */
        .footer {
            margin-top: 30px;
            padding-top: 8px;
            border-top: 1px solid #e0e0e0;
            text-align: right;
            font-style: italic;
            font-size: 9px;
            color: #7D7D7E;
        }
    </style>
</head>
<body>

{{-- KOP SURAT (shared partial — ubah file ini untuk update semua template) --}}
@include('exports.partials.kop-surat')

{{-- JUDUL DOKUMEN --}}
<div class="doc-title">
    <h2>Jurnal Harian Guru</h2>
    <p>Minggu Ke-{{ $jurnal->MINGGU_KE ?? '-' }}</p>
</div>

{{-- INFORMASI HEADER --}}
<table class="info-table">
    <tr>
        <td class="info-label">Nama Guru</td>
        <td class="info-sep">:</td>
        <td class="info-value" style="font-weight: bold;">{{ $jurnal->guru->NAMA_KARYAWAN ?? '-' }}</td>
        <td class="info-label">Status</td>
        <td class="info-sep">:</td>
        <td class="info-value">
            @php
                $statusGuru = explode('#', $jurnal->STATUS_JURNAL_MENGAJAR ?? 'Menunggu')[0];
                $statusClass = match($statusGuru) {
                    'Sudah Divalidasi' => 'status-divalidasi',
                    'Sudah Ditandatangani' => 'status-ditandatangani',
                    'Ditolak' => 'status-ditolak',
                    default => 'status-menunggu',
                };
            @endphp
            <span style="vertical-align: middle; font-weight: bold;">{{ $statusGuru }}</span>
        </td>
    </tr>
    <tr>
        <td class="info-label">NIP</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $jurnal->NIP_KARYAWAN ?? '-' }}</td>
        <td class="info-label">Tgl Penyerahan</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $jurnal->TGL_PENYERAHAN ? \Carbon\Carbon::parse($jurnal->TGL_PENYERAHAN)->format('d/m/Y') : '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Ketugasan</td>
        <td class="info-sep">:</td>
        <td class="info-value" colspan="4">{{ $jurnal->KETUGASAN_GURU ?? '-' }}</td>
    </tr>
</table>

{{-- TABEL DETAIL JURNAL HARIAN --}}
<table class="data-table">
    <thead>
    <tr>
        <th class="col-no">NO.</th>
        <th class="col-tgl">HARI/TANGGAL</th>
        <th>MAPEL</th>
        <th class="col-waktu">WAKTU</th>
        <th>KEGIATAN</th>
        <th>KELAS</th>
        <th>MATERI</th>
        <th>INDIKATOR KEBERHASILAN</th>
        <th>TARGET</th>
        <th>KENDALA</th>
        <th>SOLUSI</th>
        <th>KETERANGAN</th>
    </tr>
    </thead>
    <tbody>
    @forelse($jurnal->detailJurnal as $index => $detail)
        <tr>
            <td class="col-no">{{ $index + 1 }}</td>
            <td class="col-tgl">{{ $detail->DT_TGL_JURNAL_GURU ? \Carbon\Carbon::parse($detail->DT_TGL_JURNAL_GURU)->locale('id')->translatedFormat('l, d F Y') : '-' }}</td>
            <td>{{ $detail->lessonPlan->mapel->NAMA_MAPEL ?? '-' }}</td>
            <td class="col-waktu">
                {{ $detail->DT_WAKTU_MULAI_GURU ? substr($detail->DT_WAKTU_MULAI_GURU, 0, 5) : '-' }}
                -
                {{ $detail->DT_WAKTU_SELESAI_GURU ? substr($detail->DT_WAKTU_SELESAI_GURU, 0, 5) : '-' }}
            </td>
            <td>{{ $detail->DT_KEGIATAN_GURU ?? '-' }}</td>
            <td>{{ $detail->lessonPlan->kelas->KODE_KELAS ?? '-' }}</td>
            <td>{{ $detail->lessonPlan->MATERI_PELAJARAN ?? '-' }}</td>
            <td>{{ $detail->DT_INDIKATOR_GURU ?? '-' }}</td>
            <td>{{ $detail->DT_TARGET_GURU ?? '-' }}</td>
            <td>{{ $detail->DT_KENDALA_GURU ?? '-' }}</td>
            <td>{{ $detail->DT_SOLUSI_GURU ?? '-' }}</td>
            <td>{{ $detail->DT_KET_GURU ?? '-' }}</td>
        </tr>
    @empty
        <tr>
            <td colspan="12" style="text-align: center; color: #7D7D7E; padding: 20px;">
                Belum ada data jurnal harian.
            </td>
        </tr>
    @endforelse
    </tbody>
</table>

{{-- TANDA TANGAN --}}
<table style="width: 100%; margin-top: 40px; font-size: 11px;">
    <tr>
        <!-- Kiri: Kepala Sekolah -->
        <td style="width: 50%; vertical-align: top; text-align: left; padding-left: 10%;">
            Mengetahui,<br>
            Kepala Sekolah<br>
            @if(explode('#', $jurnal->STATUS_JURNAL_MENGAJAR ?? '')[0] === 'Sudah Ditandatangani' && !empty($qrKepsek))
                <img src="{{ $qrKepsek }}" alt="QR" style="width: 100px; height: 100px; margin: 2px 0 0 -9px;">
            @else
                <div style="height: 108px;"></div>
            @endif
            <br>
            <span style="font-weight: bold;">{{ $kepsek->NAMA_KARYAWAN ?? '........................' }}</span><br>
            NIP. {{ $kepsek->NIP_KARYAWAN ?? '-' }}
        </td>

        <!-- Kanan: Guru -->
        <td style="width: 50%; vertical-align: top; text-align: left; padding-left: 30%;">
            Yogyakarta, {{ \Carbon\Carbon::now()->locale('id')->translatedFormat('d F Y') }}<br>
            Guru<br>
            @if(!empty($qrGuru))
                <img src="{{ $qrGuru }}" alt="QR" style="width: 100px; height: 100px; margin: 2px 0 0 -9px;">
            @else
                <div style="height: 108px;"></div>
            @endif
            <br>
            <span style="font-weight: bold;">{{ $jurnal->guru->NAMA_KARYAWAN ?? '........................' }}</span><br>
            NIP. {{ $jurnal->NIP_KARYAWAN ?? '-' }}
        </td>
    </tr>
</table>

{{-- 
<div class="signature-section">
    <div class="sig-block">
        <div class="sig-title">Validator / Waka Kurikulum</div>
        @if(explode('#', $jurnal->STATUS_JURNAL_MENGAJAR ?? 'Menunggu')[0] !== 'Menunggu' && !empty($qrValidator))
            <img src="{{ $qrValidator }}" alt="QR" class="signature-qr">
        @else
            <div style="height: 109px;"></div>
        @endif
        <div class="sig-name">{{ $jurnal->validator->NAMA_KARYAWAN ?? '........................' }}</div>
        <div class="sig-line"></div>
        <div class="sig-nip">NIP. {{ $jurnal->NIP_VALIDATOR_PENGAJARAN ?? '-' }}</div>
    </div>
</div> 
--}}

{{-- FOOTER --}}
@include('exports.partials.footer')

</body>
</html>
