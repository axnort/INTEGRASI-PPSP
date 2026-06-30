<!DOCTYPE html>
<html>
<head>
    <meta http-equiv="Content-Type" content="text/html; charset=utf-8"/>
    <title>Laporan PKG Gabungan - {{ $guru->NAMA_KARYAWAN ?? 'Guru' }}</title>
    <style>
        body {
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 10.5px; color: #1A1A1A; line-height: 1.15;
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
        .doc-title h2 { color: #1A1A1A; font-size: 15px; margin: 0; text-transform: uppercase; letter-spacing: 1px; }
        .doc-title p { margin: 4px 0 0 0; color: #585858; font-size: 10px; }

        .info-table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
        .info-table td { padding: 1px 8px; vertical-align: top; font-size: 10.5px; }
        .info-label { font-weight: bold; color: #585858; width: 150px; }
        .info-sep { width: 10px; }
        .info-value { color: #1A1A1A; }
        .nilai-akhir {
            font-size: 10.5px; font-weight: bold; color: #1E293B;
        }

        .section-title {
            background: #F8FAFC; color: #475569; padding: 8px 12px;
            font-weight: bold; margin: 20px 0 10px 0; border-radius: 4px;
            font-size: 10px; text-transform: uppercase; border: 1px solid #CBD5E1;
            letter-spacing: 0.5px;
        }
        .data-table { width: 100%; border-collapse: collapse; font-size: 9.5px; margin-top: 10px; }
        .data-table thead th {
            background-color: #F8FAFC; color: #475569; padding: 7px 6px;
            text-align: center; font-size: 8.5px; text-transform: uppercase; letter-spacing: 0.5px;
            border: 1px solid #CBD5E1; border-bottom: 2px solid #94A3B8;
        }
        .data-table tbody td { border: 1px solid #E2E8F0; padding: 6px; vertical-align: middle; }
        .data-table tbody tr:nth-child(even) { background-color: #f8f9fb; }
        .data-table tfoot td {
            padding: 8px 6px; font-weight: bold; font-size: 10.5px;
            border: 1px solid #E2E8F0; border-top: 2px solid #94A3B8; background-color: #F8FAFC; color: #475569;
        }
        .col-no { width: 25px; text-align: center; }
        .col-bobot { width: 45px; text-align: center; }
        .col-nilai { width: 60px; text-align: center; font-weight: bold; }

        .signature-section { margin-top: 30px; width: 100%; display: table; }
        .sig-row { display: table-row; }
        .sig-block { display: table-cell; width: 50%; text-align: center; vertical-align: top; padding: 15px 0; }
        .sig-title { font-size: 10px; color: #585858; margin-bottom: 6px; }
        .sig-line { border-bottom: 1px solid #1A1A1A; width: 75%; margin: 0 auto 4px auto; }
        .sig-name { font-size: 10px; font-weight: bold; color: #1A1A1A; }
        .sig-nip { font-size: 8px; color: #585858; }
        .signature-qr {
            width: 80px;
            height: 80px;
            display: block;
            margin: 0 auto 4px;
        }

        .footer {
            margin-top: 25px; padding-top: 8px; border-top: 1px solid #e0e0e0;
            text-align: right; font-style: italic; font-size: 8.5px; color: #7D7D7E;
        }
    </style>
</head>
<body>

{{-- KOP SURAT --}}
@include('exports.partials.kop-surat')

{{-- JUDUL --}}
<div class="doc-title">
    <h2>Laporan Evaluasi PKG Gabungan</h2>
    <p>Hasil Rekapitulasi Penilaian PKG Gabungan</p>
</div>

{{-- INFO HEADER --}}
<table class="info-table">
    <tr>
        <td class="info-label">Nama Guru</td>
        <td class="info-sep">:</td>
        <td class="info-value" style="font-weight: bold;">{{ $guru->NAMA_KARYAWAN ?? '-' }}</td>
        <td class="info-label">NIP</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $guru->NIP_KARYAWAN ?? '-' }}</td>
    </tr>
    <tr>
        <td class="info-label">Tanggal Penilaian</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $tglPenilaian ? \Carbon\Carbon::parse($tglPenilaian)->format('d/m/Y') : '-' }}</td>
    </tr>
    @foreach($evaluatorsData as $data)
    <tr>
        <td class="info-label">{{ $data['label'] }}</td>
        <td class="info-sep">:</td>
        <td class="info-value">{{ $data['record']->evaluator->NAMA_KARYAWAN ?? '-' }} (NIP. {{ $data['record']->NIP_EVALUATOR_PKG ?? '-' }})</td>
        <td class="info-label">Status {{ $data['label'] }}</td>
        <td class="info-sep">:</td>
        <td class="info-value">
            <span style="font-weight: bold; color: #1E293B;">
                {{ explode('#', $data['record']->STATUS_TR_PKG)[0] }}
            </span>
        </td>
    </tr>
    @endforeach
    <tr>
        <td class="info-label">Nilai Rata-rata Akhir</td>
        <td class="info-sep">:</td>
        <td class="info-value">
            <span class="nilai-akhir">
                @if($nilaiAkhir !== null)
                    {{ \App\Models\DtTrPkg::getLabel($nilaiAkhir) }} ({{ \App\Models\DtTrPkg::getKeterangan($nilaiAkhir) }})
                @else
                    -
                @endif
            </span>
        </td>
    </tr>
</table>

{{-- TABEL GABUNGAN DETAIL PENILAIAN --}}
<div class="section-title">REKAPITULASI PENILAIAN PER KOMPETENSI</div>
<table class="data-table">
    <thead>
    <tr>
        <th class="col-no">No</th>
        <th>Jenis Kompetensi</th>
        <th>Nama Kompetensi</th>
        <th class="col-bobot">Bobot</th>
        @foreach($evaluatorsData as $data)
            <th class="col-nilai">Skor {{ $data['label'] }}</th>
        @endforeach
        @if(count($evaluations) > 1)
            <th class="col-nilai">Skor Rata-rata</th>
        @endif
    </tr>
    </thead>
    <tbody>
    @php
        $allDetails = [];
        $competencies = collect();
        
        foreach ($evaluations as $eval) {
            $allDetails[$eval->ID_TR_PKG] = $eval->detailPkg->keyBy('ID_MST_PKG');
            foreach ($eval->detailPkg as $d) {
                if ($d->kompetensi && !$competencies->has($d->ID_MST_PKG)) {
                    $competencies->put($d->ID_MST_PKG, $d->kompetensi);
                }
            }
        }
        $competencies = $competencies->sortBy('ID_MST_PKG');
    @endphp

    @forelse($competencies as $idMst => $comp)
        @php
            $scores = [];
            foreach ($evaluations as $eval) {
                $score = isset($allDetails[$eval->ID_TR_PKG][$idMst]) 
                    ? $allDetails[$eval->ID_TR_PKG][$idMst]->NILAI_KOMPETENSI_PKG 
                    : null;
                $scores[] = $score;
            }
            
            $validScores = array_filter($scores, fn($s) => $s !== null);
            $avgScore = count($validScores) > 0 ? array_sum($validScores) / count($validScores) : null;
        @endphp
        <tr>
            <td class="col-no">{{ $loop->iteration }}</td>
            <td>{{ $comp->JENIS_KOMPETENSI_PKG ?? '-' }}</td>
            <td>{{ $comp->NAMA_KOMPETENSI_PKG ?? '-' }}</td>
            <td class="col-bobot">{{ $comp->BOBOT_KOMPETENSI_PKG ?? '-' }}%</td>
            @foreach($scores as $score)
                <td class="col-nilai">
                    @if($score !== null)
                        {{ \App\Models\DtTrPkg::getLabel($score) }}
                        <span style="display: block; font-size: 10px; color: #7d7d7e; font-weight: normal;">
                            ({{ \App\Models\DtTrPkg::getKeterangan($score) }})
                        </span>
                    @else
                        -
                    @endif
                </td>
            @endforeach
            @if(count($evaluations) > 1)
            <td class="col-nilai" style="color: #1E293B;">
                @if($avgScore !== null)
                    {{ \App\Models\DtTrPkg::getLabel($avgScore) }}
                    <span style="display: block; font-size: 10px; color: #7d7d7e; font-weight: normal;">
                        ({{ \App\Models\DtTrPkg::getKeterangan($avgScore) }})
                    </span>
                @else
                    -
                @endif
            </td>
            @endif
        </tr>
    @empty
        <tr>
            <td colspan="{{ 4 + count($evaluations) + (count($evaluations) > 1 ? 1 : 0) }}" style="text-align: center; color: #7D7D7E; padding: 20px;">
                Belum ada data penilaian kompetensi.
            </td>
        </tr>
    @endforelse
    </tbody>
    <tfoot>
    <tr>
        <td colspan="4" style="text-align: right;">
            {{ count($evaluations) > 1 ? 'Nilai Akhir Rata-rata Gabungan:' : 'Nilai Akhir:' }}
        </td>
        <td colspan="{{ count($evaluations) + (count($evaluations) > 1 ? 1 : 0) }}" class="col-nilai" style="font-size: 10.5px; font-weight: bold; color: #1E293B; text-align: right; padding-right: 15px;">
            @if($nilaiAkhir !== null)
                {{ \App\Models\DtTrPkg::getLabel($nilaiAkhir) }}
                <span style="display: block; font-size: 10px; color: #7d7d7e; font-weight: normal;">
                    ({{ \App\Models\DtTrPkg::getKeterangan($nilaiAkhir) }})
                </span>
            @else
                -
            @endif
        </td>
    </tr>
    </tfoot>
</table>

{{-- TANDA TANGAN --}}
<div class="signature-section">
    @foreach(collect($evaluatorsData)->chunk(2) as $row)
        <div class="sig-row">
            @foreach($row as $data)
                <div class="sig-block" style="width: 50%;">
                    <div class="sig-title">{{ $data['sig_title'] }}</div>
                    @if(!empty($data['qr']))
                        <img src="{{ $data['qr'] }}" alt="QR" class="signature-qr">
                    @else
                        <div style="height: 84px;"></div>
                    @endif
                    <div class="sig-name">{{ $data['record']->evaluator->NAMA_KARYAWAN ?? '.....................' }}</div>
                    <div class="sig-line"></div>
                    <div class="sig-nip">NIP. {{ $data['record']->NIP_EVALUATOR_PKG ?? '-' }}</div>
                </div>
            @endforeach
            @if(count($row) < 2)
                <div class="sig-block" style="width: 50%;"></div>
            @endif
        </div>
    @endforeach

    <div class="sig-row">
        <div class="sig-block" style="width: 50%;">
            <div class="sig-title">Guru yang Dinilai</div>
            @if(!empty($qrGuru))
                <img src="{{ $qrGuru }}" alt="QR" class="signature-qr">
            @else
                <div style="height: 84px;"></div>
            @endif
            <div class="sig-name">{{ $guru->NAMA_KARYAWAN ?? '.....................' }}</div>
            <div class="sig-line"></div>
            <div class="sig-nip">NIP. {{ $guru->NIP_KARYAWAN ?? '-' }}</div>
        </div>
        <div class="sig-block" style="width: 50%;">
            <div class="sig-title">Kepala Sekolah</div>
            @if(!empty($qrKepsek))
                <img src="{{ $qrKepsek }}" alt="QR" class="signature-qr">
            @else
                <div style="height: 84px;"></div>
            @endif
            <div class="sig-name">{{ $kepsek->NAMA_KARYAWAN ?? '.....................' }}</div>
            <div class="sig-line"></div>
            <div class="sig-nip">NIP. {{ $kepsek->NIP_KARYAWAN ?? '-' }}</div>
        </div>
    </div>
</div>

{{-- FOOTER --}}
@include('exports.partials.footer')

</body>
</html>
