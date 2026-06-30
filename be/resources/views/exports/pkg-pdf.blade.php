<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>PKG - {{ $pkg->guru->NAMA_KARYAWAN ?? 'Guru' }}</title>
    <style>
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 11px; color: #1A1A1A; line-height: 1.15;
            margin: 0; padding: 20px 30px;
        }

        /* KOP SURAT — Portrait centered */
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
        .doc-title p { margin: 4px 0 0 0; color: #585858; font-size: 10px; }

        .info-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .info-table td { padding: 1px 8px; vertical-align: top; font-size: 11px; }
        .info-label { font-weight: bold; color: #585858; width: 140px; }
        .info-sep { width: 10px; }
        .info-value { color: #1A1A1A; }
        .status-badge {
            display: inline-block; color: #fff;
            padding: 2px 10px; border-radius: 4px; font-size: 9px;
            font-weight: bold;
        }
        .status-menunggu { background: #EDA60F; }
        .status-divalidasi { background: #3B82F6; }
        .status-ditandatangani { background: #22C55E; }
        .status-ditolak { background: #EF4444; }
        .nilai-akhir {
            font-size: 11px; font-weight: bold; color: #1E293B;
        }

        .section-title {
            background: #F8FAFC; color: #475569; padding: 8px 12px;
            font-weight: bold; margin: 20px 0 10px 0; border-radius: 4px;
            font-size: 10px; text-transform: uppercase; border: 1px solid #CBD5E1;
            letter-spacing: 0.5px;
        }
        .data-table { width: 100%; border-collapse: collapse; font-size: 10px; margin-top: 10px; }
        .data-table thead th {
            background-color: #F8FAFC; color: #475569; padding: 7px 6px;
            text-align: center; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px;
            border: 1px solid #CBD5E1; border-bottom: 2px solid #94A3B8;
        }
        .data-table tbody td { border: 1px solid #E2E8F0; padding: 6px; vertical-align: top; }
        .data-table tbody tr:nth-child(even) { background-color: #f8f9fb; }
        .data-table tfoot td {
            padding: 8px 6px; font-weight: bold; font-size: 11px;
            border: 1px solid #E2E8F0; border-top: 2px solid #94A3B8; background-color: #F8FAFC; color: #475569;
        }
        .col-no { width: 25px; text-align: center; }
        .col-bobot { width: 50px; text-align: center; }
        .col-nilai { width: 50px; text-align: center; font-weight: bold; }

        .signature-section { margin-top: 40px; width: 100%; display: table; }
        .sig-block { display: table-cell; width: 50%; text-align: center; vertical-align: top; }
        .sig-title { font-size: 10px; color: #585858; margin-bottom: 8px; }
        .sig-line { border-bottom: 1px solid #1A1A1A; width: 80%; margin: 0 auto 4px auto; }
        .sig-name { font-size: 10px; font-weight: bold; color: #1A1A1A; }
        .sig-nip { font-size: 8px; color: #585858; }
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
    <h2>Penilaian Kinerja Guru (PKG)</h2>
</div>

{{-- INFO HEADER --}}
<table class="info-table">
    <tr>
        <td class="info-label">Nama Guru</td>
        <td class="info-sep">:</td>
        <td class="info-value" style="font-weight: bold;">{{ $pkg->guru->NAMA_KARYAWAN ?? '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">NIP</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $pkg->NIP_KARYAWAN ?? '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Tanggal Penilaian</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $pkg->TGL_TR_PKG ? \Carbon\Carbon::parse($pkg->TGL_TR_PKG)->format('d/m/Y') : '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Evaluator</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $pkg->evaluator->NAMA_KARYAWAN ?? '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Catatan Evaluator</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $pkg->CATATAN_EVALUATOR ?? '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Nilai Akhir PKG</td>
        <td class="info-sep">:</td>
        <td class="info-value">
            <span class="nilai-akhir">
                @if($pkg->NILAI_AKHIR_PKG !== null)
                    {{ \App\Models\DtTrPkg::getLabel($pkg->NILAI_AKHIR_PKG) }} ({{ \App\Models\DtTrPkg::getKeterangan($pkg->NILAI_AKHIR_PKG) }})
                @else
                    -
                @endif
            </span>
        </td>
    </tr>
    <tr>
        <td class="info-label">Status</td>
        <td class="info-sep">:</td>
        <td class="info-value">
            @php
                $statusPkg = $pkg->STATUS_TR_PKG ?? 'Menunggu';
                $statusClass = match($statusPkg) {
                    'Sudah Divalidasi' => 'status-divalidasi',
                    'validated' => 'status-ditandatangani',
                    'Ditolak' => 'status-ditolak',
                    default => 'status-menunggu',
                };
            @endphp
            <span class="status-badge {{ $statusClass }}">{{ $statusPkg }}</span>
        </td>
    </tr>
</table>

{{-- TABEL DETAIL --}}
<div class="section-title">DETAIL PENILAIAN PER KOMPETENSI</div>
<table class="data-table">
    <thead>
    <tr>
        <th class="col-no">No</th>
        <th>Jenis Kompetensi</th>
        <th>Nama Kompetensi</th>
        <th class="col-bobot">Bobot</th>
        <th class="col-nilai">Nilai</th>
    </tr>
    </thead>
    <tbody>
    @forelse($pkg->detailPkg as $index => $detail)
        <tr>
            <td class="col-no">{{ $index + 1 }}</td>
            <td>{{ $detail->kompetensi->JENIS_KOMPETENSI_PKG ?? '-' }}</td>
            <td>{{ $detail->kompetensi->NAMA_KOMPETENSI_PKG ?? '-' }}</td>
            <td class="col-bobot">{{ $detail->kompetensi->BOBOT_KOMPETENSI_PKG ?? '-' }}</td>
            <td class="col-nilai">
                @if($detail->NILAI_KOMPETENSI_PKG !== null)
                    {{ \App\Models\DtTrPkg::getLabel($detail->NILAI_KOMPETENSI_PKG) }}
                    <span style="display: block; font-size: 10px; color: #7d7d7e; font-weight: normal;">
                        ({{ \App\Models\DtTrPkg::getKeterangan($detail->NILAI_KOMPETENSI_PKG) }})
                    </span>
                @else
                    -
                @endif
            </td>
        </tr>
    @empty
        <tr>
            <td colspan="5" style="text-align: center; color: #7D7D7E; padding: 20px;">
                Belum ada data penilaian kompetensi.
            </td>
        </tr>
    @endforelse
    </tbody>
    <tfoot>
    <tr>
        <td colspan="3" style="text-align: right;">Nilai Akhir PKG:</td>
        <td class="col-nilai" style="font-size: 11px; font-weight: bold; color: #1E293B;">
            @if($pkg->NILAI_AKHIR_PKG !== null)
                {{ \App\Models\DtTrPkg::getLabel($pkg->NILAI_AKHIR_PKG) }}
                <span style="display: block; font-size: 10px; color: #7d7d7e; font-weight: normal;">
                    ({{ \App\Models\DtTrPkg::getKeterangan($pkg->NILAI_AKHIR_PKG) }})
                </span>
            @else
                -
            @endif
        </td>
    </tr>
    </tfoot>
</table>

{{-- TANDA TANGAN 2 PIHAK: EVALUATOR & KEPALA SEKOLAH --}}
<div class="signature-section">
    <div class="sig-block">
        <div class="sig-title">Evaluator</div>
        @if(!empty($qrEvaluator))
            <img src="{{ $qrEvaluator }}" alt="QR" class="signature-qr">
        @else
            <div style="height: 109px;"></div>
        @endif
        <div class="sig-name">{{ $pkg->evaluator->NAMA_KARYAWAN ?? '.....................' }}</div>
        <div class="sig-line"></div>
        <div class="sig-nip">NIP. {{ $pkg->NIP_EVALUATOR_PKG ?? '-' }}</div>
    </div>
    <div class="sig-block">
        <div class="sig-title">Kepala Sekolah</div>
        @if(($pkg->STATUS_TR_PKG ?? '') === 'validated' && !empty($qrKepsek))
            <img src="{{ $qrKepsek }}" alt="QR" class="signature-qr">
        @else
            <div style="height: 109px;"></div>
        @endif
        <div class="sig-name">{{ $kepsek->NAMA_KARYAWAN ?? '.....................' }}</div>
        <div class="sig-line"></div>
        <div class="sig-nip">NIP. {{ $kepsek->NIP_KARYAWAN ?? '-' }}</div>
    </div>
</div>

{{-- FOOTER --}}
@include('exports.partials.footer')

</body>
</html>
