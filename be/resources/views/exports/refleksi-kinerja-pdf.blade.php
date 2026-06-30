<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>Refleksi Kinerja - {{ $karyawan->NAMA_KARYAWAN }}</title>
    <style>
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 12px;
            color: #1e293b;
            margin: 0;
            padding: 0;
        }
        .doc-title { text-align: center; margin-bottom: 4px; }
        .doc-title h1 { font-size: 22px; font-weight: bold; color: #1e293b; margin: 0; }
        .doc-subtitle { text-align: center; font-size: 12px; color: #64748b; margin: 2px 0; }
        .doc-meta { text-align: center; font-size: 10px; color: #94a3b8; margin: 2px 0 16px 0; }
        .divider { border: none; border-top: 1px solid #e2e8f0; margin: 0 0 16px 0; }

        .info-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .info-cell {
            width: 48%; background: #f8fafc;
            border: 1px solid #e2e8f0; padding: 14px 18px;
        }
        .info-gap { width: 4%; }
        .card-label {
            font-size: 10px; color: #64748b; font-weight: 700;
            text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 6px;
        }
        .card-value { font-size: 20px; font-weight: bold; }
        .color-sangat-baik { color: #16a34a; }
        .color-baik        { color: #2563eb; }
        .color-cukup       { color: #d97706; }
        .color-kurang      { color: #dc2626; }

        .section-heading { font-size: 16px; font-weight: bold; color: #1e293b; margin-bottom: 12px; }
        .chart-box { border: 1px solid #e2e8f0; padding: 12px; background: #ffffff; text-align: center; }

        .page2-meta { font-size: 10px; color: #94a3b8; margin-bottom: 4px; }
        .page2-title { font-size: 20px; font-weight: bold; color: #1e293b; margin: 0 0 16px 0; }

        .saran-wrap { border: 1px solid #e2e8f0; margin-bottom: 12px; background: #ffffff; page-break-inside: avoid; }
        .saran-inner { width: 100%; border-collapse: collapse; }
        .saran-icon-col { width: 32px; vertical-align: top; padding: 14px 0 14px 16px; }
        .saran-text-col { vertical-align: top; padding: 14px 16px; font-size: 12px; color: #334155; line-height: 1.65; }
        .diamond { display: inline-block; width: 10px; height: 10px; background: #2563eb; }

        .page2-footer { margin-top: 32px; font-size: 9px; color: #94a3b8; text-align: center; }
    </style>
</head>
<body>

@php
    $skor     = $hasilAnalisis['skor_komposit'];
    $kategori = $hasilAnalisis['kategori'];

    $warnaCls = match(strtolower($kategori)) {
        'sangat baik' => 'color-sangat-baik',
        'baik'        => 'color-baik',
        'cukup'       => 'color-cukup',
        default       => 'color-kurang',
    };
@endphp

{{-- ═══════ HALAMAN 1: Skor + Grafik ═══════ --}}
@if($cetakGrafik)
<div style="padding: 48px 52px; {{ $cetakSaran ? 'page-break-after: always;' : '' }}">

    <div class="doc-title"><h1>Laporan Refleksi Kinerja</h1></div>
    <div class="doc-subtitle">Periode: {{ $labelPeriode }}</div>
    <div class="doc-meta">
        {{ $karyawan->NAMA_KARYAWAN }} &nbsp;&middot;&nbsp; NIP {{ $karyawan->NIP_KARYAWAN }}
        &nbsp;&middot;&nbsp; {{ $karyawan->JABATAN_FUNGSIONAL ?? '-' }}
    </div>
    <hr class="divider">

    <table class="info-table">
        <tr>
            <td class="info-cell">
                <div class="card-label">Kategori Rapor</div>
                <div class="card-value {{ $warnaCls }}">{{ $kategori }}</div>
            </td>
            <td class="info-gap"></td>
            <td class="info-cell">
                <div class="card-label">Skor Komposit</div>
                <div class="card-value" style="color:#1e293b;">{{ number_format($skor, 2) }} / 100</div>
            </td>
        </tr>
    </table>

    <div class="section-heading">Grafik Kinerja</div>
    <div class="chart-box">
        @if($chartImage)
            <img src="data:image/png;base64,{{ $chartImage }}" width="380" height="380" alt="Radar Chart" />
        @else
            <p style="color:#94a3b8; padding: 40px 0;">Grafik tidak tersedia</p>
        @endif
    </div>

</div>
@endif

{{-- ═══════ HALAMAN 2: Saran AI ═══════ --}}
@if($cetakSaran)
<div style="padding: 48px 52px;">

    <div class="page2-meta">
        {{ \Carbon\Carbon::now()->isoFormat('D/M/YY, HH:mm') }}
        &nbsp;&nbsp;&nbsp;&nbsp;
        Dashboard - SIMS
    </div>
    <hr class="divider">

    <div class="page2-title">Saran Perbaikan AI</div>

    @foreach($saran as $teks)
        <div class="saran-wrap">
            <table class="saran-inner">
                <tr>
                    <td class="saran-icon-col">
                        <div class="diamond"></div>
                    </td>
                    <td class="saran-text-col">{{ $teks }}</td>
                </tr>
            </table>
        </div>
    @endforeach

    <div class="page2-footer">
        Dicetak otomatis via Sistem Informasi SDM SMK BOPKRI 2 Yogyakarta
        &nbsp;&middot;&nbsp;
        {{ \Carbon\Carbon::now()->isoFormat('D MMMM YYYY, HH:mm') }} WIB
    </div>

</div>
@endif

</body>
</html>
