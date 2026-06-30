<!doctype html>
<html lang="id">
<head>
    <meta charset="utf-8">
    <title>Rapor Siswa</title>
    <style>
        @page {
            margin: 18mm 14mm;
        }

        body {
            color: #111827;
            font-family: DejaVu Sans, sans-serif;
            font-size: 11px;
            line-height: 1.45;
        }

        h1 {
            font-size: 16px;
            margin: 0 0 14px;
            text-align: center;
            text-transform: uppercase;
        }

        .kop-image {
            display: block;
            width: 100%;
            height: auto;
            margin: 0 auto 14px;
        }

        h2 {
            font-size: 12px;
            margin: 16px 0 6px;
            text-transform: uppercase;
        }

        table {
            border-collapse: collapse;
            width: 100%;
        }

        .info td {
            padding: 2px 0;
            vertical-align: top;
        }

        .bordered th,
        .bordered td {
            border: 1px solid #111827;
            padding: 5px 6px;
            vertical-align: top;
        }

        .bordered th {
            background: #e5e7eb;
            font-weight: 700;
            text-align: center;
        }

        .center {
            text-align: center;
        }

        .signature td {
            padding-top: 8px;
            text-align: center;
            vertical-align: top;
            width: 33.333%;
        }

        .signature-space {
            height: 84px;
            vertical-align: middle;
        }

        .signature-qr {
            height: 80px;
            width: 80px;
        }

        .signature-name {
            font-weight: 700;
            text-decoration: underline;
        }

        .no-border td {
            border: none;
        }
    </style>
</head>
<body>
@php
    $kopPath = public_path('images/kop.png');
    $alamat = collect([
        $siswa->ALAMAT_JALAN_SISWA ?? null,
        !empty($siswa->RT_SISWA) ? 'RT ' . $siswa->RT_SISWA : null,
        !empty($siswa->RW_SISWA) ? 'RW ' . $siswa->RW_SISWA : null,
        $siswa->KELURAHAN_SISWA ?? null,
        $siswa->KECAMATAN_SISWA ?? null,
        $siswa->KOTA_KAB_SISWA ?? null,
    ])->filter()->implode(', ');

    $namaSiswa = $siswa->NAMA_SISWA_TETAP ?? $siswa->NAMA_SISWA ?? '-';
    $nisn = $siswa->NISN_SISWA ?? '-';
    $kelasLabel = $kelas->KODE_KELAS ?? $kelas->NAMA_KELAS ?? '-';
    $fase = $kelas->FASE ?? '-';
    $tahunLabel = $tahunAjaran->TA ?? $tahunAjaran->KODE_TA ?? '-';
    $semesterLabel = (string) $semester === '1' ? '1 (Ganjil)' : '2 (Genap)';
    $prestasi = collect($draftWaliKelas['prestasi'] ?? []);
    $karakter = $draftWaliKelas['karakter'] ?? [];
    $kehadiran = $draftWaliKelas['kehadiran'] ?? [];
    $kelompokNilai = collect($raporSiswa)->groupBy(function ($rapor) {
        $kelompok = strtolower((string) ($rapor->mapel->KELOMPOK_MAPEL ?? $rapor->mapel->JENIS_MAPEL ?? ''));
        return str_contains($kelompok, 'umum') ? 'Umum' : 'Kejuruan';
    });
@endphp

@if (file_exists($kopPath))
    <img src="{{ $kopPath }}" alt="Kop Surat" class="kop-image">
@endif

<h1>Laporan Hasil Belajar Siswa</h1>

<table class="info">
    <tr>
        <td style="width: 15%;">Nama Siswa</td>
        <td style="width: 2%;">:</td>
        <td style="width: 33%;">{{ $namaSiswa }}</td>
        <td style="width: 15%;">Kelas</td>
        <td style="width: 2%;">:</td>
        <td style="width: 33%;">{{ $kelasLabel }}</td>
    </tr>
    <tr>
        <td>NISN</td>
        <td>:</td>
        <td>{{ $nisn }}</td>
        <td>Fase</td>
        <td>:</td>
        <td>{{ $fase }}</td>
    </tr>
    <tr>
        <td>Nama Sekolah</td>
        <td>:</td>
        <td>SMK BOPKRI 2 Yogyakarta</td>
        <td>Tahun Ajaran</td>
        <td>:</td>
        <td>{{ $tahunLabel }}</td>
    </tr>
    <tr>
        <td>Alamat</td>
        <td>:</td>
        <td>{{ $alamat ?: '-' }}</td>
        <td>Semester</td>
        <td>:</td>
        <td>{{ $semesterLabel }}</td>
    </tr>
</table>

@foreach (['Umum', 'Kejuruan'] as $groupName)
    <h2>{{ $loop->iteration === 1 ? 'A' : 'B' }}. {{ $groupName }}</h2>
    <table class="bordered">
        <thead>
            <tr>
                <th style="width: 7%;">No.</th>
                <th style="width: 33%;">Mata Pelajaran</th>
                <th style="width: 13%;">Nilai Akhir</th>
                <th>Capaian Kompetensi</th>
            </tr>
        </thead>
        <tbody>
        @forelse (($kelompokNilai[$groupName] ?? collect()) as $rapor)
            <tr>
                <td class="center">{{ $loop->iteration }}</td>
                <td>{{ $rapor->mapel->NAMA_MAPEL ?? $rapor->KODE_MAPEL ?? '-' }}</td>
                <td class="center">{{ $rapor->NILAI_AKHIR_MAPEL ?? '-' }}</td>
                <td>{{ $rapor->CAPAIAN_KOMPETENSI ?? 'Capaian belum tersedia' }}</td>
            </tr>
        @empty
            <tr>
                <td class="center">1</td>
                <td>-</td>
                <td class="center">-</td>
                <td>-</td>
            </tr>
        @endforelse
        </tbody>
    </table>
@endforeach

<h2>C. Deskripsi Karakter yang Dibangun</h2>
<table class="bordered">
    <thead>
        <tr>
            <th style="width: 28%;">Aspek Karakter</th>
            <th>Deskripsi Karakter yang Dibangun</th>
        </tr>
    </thead>
    <tbody>
    @foreach ($karakter as $aspek => $deskripsi)
        <tr>
            <td>{{ $aspek }}</td>
            <td>{{ $deskripsi ?: '-' }}</td>
        </tr>
    @endforeach
        <tr>
            <td>Catatan Perkembangan Karakter</td>
            <td>{{ $draftWaliKelas['catatan_perkembangan_karakter'] ?? '-' }}</td>
        </tr>
    </tbody>
</table>

<h2>D. Prestasi Juara</h2>
<table class="bordered">
    <thead>
        <tr>
            <th style="width: 7%;">No.</th>
            <th style="width: 33%;">Perolehan Juara</th>
            <th>Keterangan Perlombaan</th>
        </tr>
    </thead>
    <tbody>
    @forelse ($prestasi as $item)
        <tr>
            <td class="center">{{ $loop->iteration }}</td>
            <td>{{ $item['perolehan'] ?? '-' }}</td>
            <td>{{ $item['keterangan'] ?? '-' }}</td>
        </tr>
    @empty
        <tr>
            <td class="center">1</td>
            <td>-</td>
            <td>-</td>
        </tr>
    @endforelse
    </tbody>
</table>

<h2>E. Kehadiran</h2>
<table class="bordered">
    <tr>
        <th>Sakit</th>
        <th>Izin</th>
        <th>Tanpa Keterangan</th>
    </tr>
    <tr>
        <td class="center">{{ (int) ($kehadiran['sakit'] ?? 0) }} hari</td>
        <td class="center">{{ (int) ($kehadiran['izin'] ?? 0) }} hari</td>
        <td class="center">{{ (int) ($kehadiran['tanpa_keterangan'] ?? 0) }} hari</td>
    </tr>
</table>

<h2>F. Kenaikan Kelas</h2>
<table class="no-border">
    <tr>
        <td class="center" style="font-size: 13px; font-weight: 700;">{{ $draftWaliKelas['kenaikan_kelas'] ?? '-' }}</td>
    </tr>
</table>

<table class="signature" style="margin-top: 28px;">
    <tr>
        <td>Orang Tua / Wali</td>
        <td>Mengetahui<br>Kepala Sekolah</td>
        <td>Yogyakarta, {{ $tanggalCetak ?? Carbon::now('Asia/Jakarta')->translatedFormat('d F Y') }}<br>Wali Kelas</td>
    </tr>
    <tr>
        <td class="signature-space"></td>
        <td class="signature-space">
            @if(!empty($qrKepalaSekolahBase64))
                <img src="data:image/png;base64,{{ $qrKepalaSekolahBase64 }}" alt="QR Kepala Sekolah" class="signature-qr">
            @endif
        </td>
        <td class="signature-space">
            @if(!empty($qrWaliKelasBase64))
                <img src="data:image/png;base64,{{ $qrWaliKelasBase64 }}" alt="QR Wali Kelas" class="signature-qr">
            @endif
        </td>
    </tr>
    <tr>
        <td>________________</td>
        <td>
            <div class="signature-name">{{ $kepalaSekolahName ?? 'Kepala Sekolah' }}</div>
            <div>NIP. {{ $nipKepalaSekolah ?? '-' }}</div>
        </td>
        <td>
            <div class="signature-name">{{ $waliKelasName ?? 'Wali Kelas' }}</div>
            <div>NIP. {{ $nipWaliKelas ?? '-' }}</div>
        </td>
    </tr>
</table>
</body>
</html>
