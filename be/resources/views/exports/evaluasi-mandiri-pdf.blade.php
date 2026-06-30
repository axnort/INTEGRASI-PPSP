<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>Evaluasi Mandiri - {{ $evaluasi->karyawan->NAMA_KARYAWAN ?? 'Karyawan' }}</title>
    <style>
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 11px; color: #1A1A1A; line-height: 1.15;
            margin: 0; padding: 20px 30px;
        }

        /* KOP SURAT — override untuk Portrait agar centered */
        .kop-surat { display: table; width: 100%; padding-bottom: 8px; }
        .kop-col-left, .kop-col-dummy { display: table-cell; width: 85px; vertical-align: middle; text-align: center; }
        .kop-col-right { display: table-cell; vertical-align: middle; text-align: center; padding: 0 10px; }
        .kop-logo-main { width: 65px; height: auto; }
        .kop-yayasan { font-size: 9.5px; color: #585858; letter-spacing: 0.5px; }
        .kop-sekolah { font-size: 15px; font-weight: bold; color: #1A1A1A; letter-spacing: 0.5px; }
        .kop-alamat { font-size: 8.5px; color: #585858; margin-top: 2px; }
        .kop-contact { font-size: 8px; color: #585858; margin-top: 4px; }
        .kop-contact-item { display: inline; }
        .kop-contact-sep { margin: 0 4px; color: #bbb; }
        .kop-icon { height: 9px; width: auto; vertical-align: -4px; margin-right: 2px; }
        .kop-divider { border: none; border-top: 1px solid #1A1A1A; margin: 6px 0 16px 0; }

        .doc-title { text-align: center; margin: 5px 0; }
        .doc-title h2 { color: #1A1A1A; font-size: 16px; margin: 0; text-transform: uppercase; letter-spacing: 1px; }

        .info-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .info-table td { padding: 1px 8px; vertical-align: top; font-size: 11px; }
        .info-label { font-weight: bold; color: #585858; width: 160px; }
        .info-sep { width: 10px; }
        .info-value { color: #1A1A1A; }
        .status-circle {
            display: inline-block; width: 10px; height: 10px; border-radius: 50%; margin-left: 6px; vertical-align: middle;
        }
        .status-menunggu { background: #EDA60F; }
        .status-divalidasi { background: #3B82F6; }
        .status-ditandatangani { background: #22C55E; }
        .status-ditolak { background: #EF4444; }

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
        .data-table tbody tr:nth-child(even) { background-color: #f8f9fb; }
        .col-no { width: 25px; text-align: center; }
        .col-nilai { width: 35px; text-align: center; font-weight: bold; }

        .signature-section { margin-top: 40px; width: 100%; display: table; }
        .sig-block { display: table-cell; width: 33%; text-align: center; vertical-align: top; }
        .sig-title { font-size: 10px; color: #585858; margin-bottom: 8px; }
        .sig-line { border-bottom: 1px solid #1A1A1A; width: 70%; margin: 0 auto 4px auto; }
        .sig-name { font-size: 11px; font-weight: bold; color: #1A1A1A; }
        .sig-nip { font-size: 9px; color: #585858; }
        .signature-qr {
            width: 105px;
            height: 105px;
            display: block;
            margin: 0 auto 4px;
        }

        .footer {
            margin-top: 30px; padding-top: 8px; border-top: 1px solid #e0e0e0;
            text-align: right; font-style: italic; font-size: 9px; color: #7D7D7E;
        }
    </style>
</head>
<body>

{{-- KOP SURAT --}}
@include('exports.partials.kop-surat')

{{-- JUDUL --}}
<div class="doc-title">
    <h2>Evaluasi Kinerja Mandiri</h2>
    <!-- <p>Minggu Ke-{{ $evaluasi->MINGGU_KE ?? '-' }}</p> -->
</div>

{{-- INFO HEADER --}}
<table class="info-table">
    <tr>
        <td class="info-label">Nama Karyawan</td>
        <td class="info-sep">:</td>
        <td class="info-value" style="font-weight: bold;">{{ $evaluasi->karyawan->NAMA_KARYAWAN ?? '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Jabatan</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $evaluasi->karyawan->JABATAN_FUNGSIONAL ?? '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">NIP</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $evaluasi->NIP_KARYAWAN ?? '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Tanggal Evaluasi</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $evaluasi->TGL_EVALUASI_MANDIRI ? \Carbon\Carbon::parse($evaluasi->TGL_EVALUASI_MANDIRI)->format('d/m/Y') : '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Status</td>
        <td class="info-sep">:</td>
        <td class="info-value">
            @php
                $statusEval = $evaluasi->STATUS_EVAL_MANDIRI ?? 'Menunggu';
                $statusClass = match($statusEval) {
                    'Sudah Divalidasi' => 'status-divalidasi',
                    'Sudah Ditandatangani' => 'status-ditandatangani',
                    'Ditolak' => 'status-ditolak',
                    default => 'status-menunggu',
                };
            @endphp
            <span style="vertical-align: middle; font-weight: bold;">{{ $statusEval }}</span>
        </td>
    </tr>
</table>

{{-- TABEL DETAIL --}}
<table class="data-table">
    <thead>
    <tr>
        <th class="col-no" rowspan="2">No</th>
        <th rowspan="2">Kompetensi</th>
        <th class="col-nilai" colspan="2" style="border-bottom: 1px solid #CBD5E1;">NILAI</th>
        <th rowspan="2">Catatan Khusus</th>
        <th rowspan="2">Rekomendasi</th>
        <th rowspan="2">Tindak Lanjut</th>
        <th rowspan="2">Ket</th>
    </tr>
    <tr>
        <th class="col-nilai" style="width: 30px;">%</th>
        <th class="col-nilai" style="width: 70px;">KET</th>
    </tr>
    </thead>
    <tbody>
    @forelse($evaluasi->detailEvaluasi as $index => $detail)
        @php
            $ketNilai = '-';
            if ($detail->NILAI_EVALUASI_MANDIRI !== null && $detail->NILAI_EVALUASI_MANDIRI !== '') {
                $val = (float) $detail->NILAI_EVALUASI_MANDIRI;
                if ($val >= 87.5) $ketNilai = 'Baik Sekali';
                elseif ($val >= 62.5) $ketNilai = 'Baik';
                elseif ($val >= 37.5) $ketNilai = 'Cukup';
                else $ketNilai = 'Kurang';
            }
        @endphp
        <tr>
            <td class="col-no">{{ $index + 1 }}</td>
            <td>{{ $detail->kompetensi->NAMA_KOMPETENSI_EVALUASI ?? '-' }}</td>
            <td class="col-nilai">{{ $detail->NILAI_EVALUASI_MANDIRI ?? '-' }}</td>
            <td class="col-nilai">{{ $ketNilai }}</td>
            <td>{{ $detail->CATATAN_KHUSUS_EVALUASI ?? '-' }}</td>
            <td>{{ $detail->REKOMENDASI_EVALUASI ?? '-' }}</td>
            <td>{{ $detail->TINDAKLANJUT_EVALUASI ?? '-' }}</td>
            <td>{{ $detail->KETERANGAN_EVALUASI ?? '-' }}</td>
        </tr>
    @empty
        <tr>
            <td colspan="8" style="text-align: center; color: #7D7D7E; padding: 20px;">
                Belum ada data evaluasi mandiri.
            </td>
        </tr>
    @endforelse
    </tbody>
</table>

{{-- TANDA TANGAN --}}
{{-- TANDA TANGAN --}}
<table style="width: 100%; margin-top: 40px; font-size: 11px;">
    <tr>
        <!-- Kiri: Kepala Sekolah -->
        <td style="width: 50%; vertical-align: top; text-align: left; padding-left: 10%;">
            Mengetahui,<br>
            Kepala Sekolah<br>
            @if(($evaluasi->STATUS_EVAL_MANDIRI ?? '') === 'Sudah Ditandatangani' && !empty($qrKepsek))
                <img src="{{ $qrKepsek }}" alt="QR" style="width: 100px; height: 100px; margin: 2px 0 0 -9px;">
            @else
                <div style="height: 108px;"></div>
            @endif
            <br>
            <span style="font-weight: bold;">{{ $kepsek->NAMA_KARYAWAN ?? '........................' }}</span><br>
            NIP. {{ $kepsek->NIP_KARYAWAN ?? '-' }}
        </td>

        <!-- Kanan: Guru / Karyawan -->
        <td style="width: 50%; vertical-align: top; text-align: left; padding-left: 30%;">
            Yogyakarta, {{ \Carbon\Carbon::now()->locale('id')->translatedFormat('d F Y') }}<br>
            Guru<br>
            @if(!empty($qrKaryawan))
                <img src="{{ $qrKaryawan }}" alt="QR" style="width: 100px; height: 100px; margin: 2px 0 0 -9px;">
            @else
                <div style="height: 108px;"></div>
            @endif
            <br>
            <span style="font-weight: bold;">{{ $evaluasi->karyawan->NAMA_KARYAWAN ?? '........................' }}</span><br>
            NIP. {{ $evaluasi->NIP_KARYAWAN ?? '-' }}
        </td>
    </tr>
</table>

{{-- 
<div class="signature-section">
    <div class="sig-block">
        <div class="sig-title">Validator</div>
        @if(($evaluasi->STATUS_EVAL_MANDIRI ?? 'Menunggu') !== 'Menunggu' && !empty($qrValidator))
            <img src="{{ $qrValidator }}" alt="QR" class="signature-qr">
        @else
            <div style="height: 109px;"></div>
        @endif
        <div class="sig-name">{{ $evaluasi->validator->NAMA_KARYAWAN ?? '........................' }}</div>
        <div class="sig-line"></div>
        <div class="sig-nip">NIP. {{ $evaluasi->NIP_VALIDATOR_EVALUASI_MANDIRI ?? '-' }}</div>
    </div>
</div> 
--}}

{{-- FOOTER --}}
@include('exports.partials.footer')

</body>
</html>
