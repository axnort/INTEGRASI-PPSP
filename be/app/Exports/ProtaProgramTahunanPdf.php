<?php

namespace App\Exports;

use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Collection;

class ProtaProgramTahunanPdf
{
    private array $school = [
        'nama' => 'SMK BOPKRI 2 YOGYAKARTA',
        'alamat' => 'Jalan Kapten Laut Samadikun 6, Yogyakarta 55151',
    ];

    public function __construct(
        private readonly Collection $rows,
        private readonly ?string $kepalaSekolahName = null,
        private readonly ?string $nipKepalaSekolah = null,
        private readonly ?string $guruName = null,
        private readonly ?string $nipGuru = null,
        private readonly ?string $qrKsBase64 = null,
        private readonly ?string $qrGuruBase64 = null,
        private readonly ?string $tanggalCetak = null
    ) {
    }

    public function download(string $filename = 'Program_Tahunan.pdf')
    {
        return $this->makePdf()->download($filename);
    }

    private function makePdf()
    {
        $html = $this->buildHtml($this->prepareViewData());

        return Pdf::loadHTML($html)
            ->setPaper('a4', 'portrait')
            ->setOption('defaultFont', 'sans-serif');
    }

    private function prepareViewData(): array
    {
        $firstRow = $this->rows->first();
        $firstGuruMapel = $firstRow?->atp?->guru;
        $firstMapel = $firstGuruMapel?->mapel ?? $firstRow?->mapel;
        $firstKaryawan = $firstGuruMapel?->karyawan;

        $namaGuru = $firstKaryawan?->NAMA_KARYAWAN ?? auth()->user()?->name ?? '-';
        $mapel = $firstMapel?->NAMA_MAPEL ?? '-';
        $fase = $firstMapel?->FASE ?? '-';
        $kelas = $firstMapel?->tingkat?->NAMA_TINGKATAN
            ?? $firstMapel?->tingkat?->NAMA_TINGKAT
            ?? '-';
        $kurikulum = $firstMapel?->kurikulum?->NAMA_KURIKULUM ?? '-';
        $tahunAjaran = $firstRow?->ALOKASI_TA ?? '-';
        $semester = $this->formatSemester($firstRow?->ALOKASI_SEMESTER);

        $tableRows = $this->buildTableRows();
        $totalJp = $this->rows->sum(fn ($r) => (int) ($r->ALOKASI_JP ?? 0));

        return [
            'school' => $this->school,
            'namaGuru' => $this->guruName ?? $namaGuru,
            'mapel' => $mapel,
            'fase' => $fase,
            'kelas' => $kelas,
            'kurikulum' => $kurikulum,
            'tahunAjaran' => $tahunAjaran,
            'semester' => $semester,
            'tableRows' => $tableRows,
            'totalJp' => $totalJp,
            'tanggal' => $this->tanggalCetak ?? now()->translatedFormat('F Y'),
            'kepalaSekolahName' => $this->kepalaSekolahName ?? '-',
            'nipKepalaSekolah' => $this->nipKepalaSekolah ?? '-',
            'nipGuru' => $this->nipGuru ?? '-',
            'qrKsBase64' => $this->qrKsBase64,
            'qrGuruBase64' => $this->qrGuruBase64,
        ];
    }

    private function buildTableRows(): Collection
    {
        $sorted = $this->rows
            ->sortBy(fn ($row) => sprintf(
                '%s|%s|%s|%03d|%06d',
                (string) ($row->ALOKASI_TA ?? ''),
                (string) ($row->ALOKASI_SEMESTER ?? ''),
                (string) ($row->ALOKASI_BULAN ?? ''),
                (int) ($row->ALOKASI_MINGGU ?? 0),
                (int) ($row->ID_PROTA_PROSEM ?? 0),
            ))
            ->values();

        $result = collect();
        $currentGroup = null;

        foreach ($sorted as $row) {
            $groupKey = implode('|', [
                (string) ($row->ALOKASI_TA ?? '-'),
                (string) ($row->ALOKASI_SEMESTER ?? '-'),
            ]);

            if ($groupKey !== $currentGroup) {
                $result->push([
                    'type' => 'section',
                    'label' => $this->buildSectionLabel($row),
                ]);
                $currentGroup = $groupKey;
            }

            $result->push([
                'type' => 'data',
                'noAtp' => (string) ($row->atp?->ID_ATP ?? $row->ID_ATP ?? '-'),
                'atp' => (string) ($row->atp?->DESKRIPSI_ATP ?? '-'),
                'materi' => (string) ($row->POKOK_MATERI ?? '-'),
                'jp' => ((int) ($row->ALOKASI_JP ?? 0)) . ' JP',
                'smt' => $this->formatSemester($row->ALOKASI_SEMESTER) ?? '-',
            ]);
        }

        return $result;
    }

    private function buildSectionLabel(object $row): string
    {
        return collect([
            $row->ALOKASI_TA ? 'Tahun Ajaran ' . $row->ALOKASI_TA : null,
            $this->formatSemester($row->ALOKASI_SEMESTER),
        ])->filter()->implode(' - ') ?: 'Program Tahunan';
    }

    private function formatSemester(?string $semester): ?string
    {
        return match ($semester) {
            'Ganjil' => 'I (Ganjil)',
            'Genap' => 'II (Genap)',
            default => $semester,
        };
    }

    private function buildHtml(array $data): string
    {
        $rowsHtml = '';

        foreach ($data['tableRows'] as $row) {
            if (($row['type'] ?? '') === 'section') {
                $label = e($row['label'] ?? '-');
                $rowsHtml .= "<tr><td colspan='5' class='section'>{$label}</td></tr>";
                continue;
            }

            $noAtp = e($row['noAtp'] ?? '-');
            $atp = e($row['atp'] ?? '-');
            $materi = e($row['materi'] ?? '-');
            $jp = e($row['jp'] ?? '-');
            $smt = e($row['smt'] ?? '-');
            $rowsHtml .= "<tr><td>{$noAtp}</td><td>{$atp}</td><td>{$materi}</td><td>{$jp}</td><td>{$smt}</td></tr>";
        }

        $mapel = e($data['mapel'] ?? '-');
        $fase = e($data['fase'] ?? '-');
        $kelas = e($data['kelas'] ?? '-');
        $guru = e($data['namaGuru'] ?? '-');
        $ta = e($data['tahunAjaran'] ?? '-');
        $semester = e($data['semester'] ?? '-');
        $kurikulum = e($data['kurikulum'] ?? '-');
        $tanggal = e($data['tanggal'] ?? '-');
        $totalJp = e((string) ($data['totalJp'] ?? 0));

        $kepalaSekolahName = e($data['kepalaSekolahName'] ?? '-');
        $nipKepalaSekolah = e($data['nipKepalaSekolah'] ?? '-');
        $nipGuru = e($data['nipGuru'] ?? '-');
        
        $qrKsImg = $data['qrKsBase64'] ? "<img src='data:image/png;base64,{$data['qrKsBase64']}' width='80' height='80'>" : "";
        $qrGuruImg = $data['qrGuruBase64'] ? "<img src='data:image/png;base64,{$data['qrGuruBase64']}' width='80' height='80'>" : "";
        
        $kopPath = public_path('images/kop.png');
        $kopImg = file_exists($kopPath) ? "<img src='data:image/png;base64," . base64_encode(file_get_contents($kopPath)) . "' class='kop-image'>" : "";

        return "
<!doctype html>
<html>
<head>
<meta charset='utf-8'>
<style>
body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #111; }
h1, h2, p { margin: 0; }
.header { text-align: center; margin-bottom: 10px; }
.kop-image { width: 100%; height: auto; display:block; margin:0 auto 8px; }
.meta { margin-bottom: 10px; }
.meta table { width: 100%; border-collapse: collapse; }
.meta td { padding: 2px 4px; vertical-align: top; }
table.report { width: 100%; border-collapse: collapse; }
table.report th, table.report td { border: 1px solid #000; padding: 6px; vertical-align: top; }
table.report th { background: #dbeafe; text-align: center; }
.section { background: #e5e7eb; font-weight: bold; }
.footer { margin-top: 20px; width: 100%; }
.footer-table { width: 100%; border: none; text-align: center; }
.footer-table td { border: none; padding: 2px; }
</style>
</head>
<body>
<div class='header'>
  {$kopImg}
  <h3>PROGRAM TAHUNAN</h3>
</div>
<div class='meta'>
<table>
<tr><td width='18%'>Guru</td><td width='2%'>:</td><td>{$guru}</td></tr>
<tr><td>Mata Pelajaran</td><td>:</td><td>{$mapel}</td></tr>
<tr><td>Fase</td><td>:</td><td>{$fase}</td></tr>
<tr><td>Kelas</td><td>:</td><td>{$kelas}</td></tr>
<tr><td>Kurikulum</td><td>:</td><td>{$kurikulum}</td></tr>
<tr><td>Tahun Ajaran</td><td>:</td><td>{$ta}</td></tr>
<tr><td>Semester</td><td>:</td><td>{$semester}</td></tr>
</table>
</div>
<table class='report'>
<thead>
<tr>
<th width='12%'>No ATP</th>
<th width='33%'>Alur Tujuan Pembelajaran</th>
<th width='33%'>Pokok Materi</th>
<th width='12%'>Alokasi Waktu</th>
<th width='10%'>Semester</th>
</tr>
</thead>
<tbody>
{$rowsHtml}
<tr>
<td colspan='3' style='text-align:right; font-weight:bold;'>Total JP</td>
<td colspan='2' style='font-weight:bold;'>{$totalJp} JP</td>
</tr>
</tbody>
</table>
<div class='footer'>
  <table class='footer-table'>
    <tr>
      <td width='50%'>Mengetahui,</td>
      <td width='50%'>Yogyakarta, {$tanggal}</td>
    </tr>
    <tr>
      <td>Kepala Sekolah</td>
      <td>Guru Mata Pelajaran</td>
    </tr>
    <tr>
      <td style='height: 90px; vertical-align: middle;'>{$qrKsImg}</td>
      <td style='height: 90px; vertical-align: middle;'>{$qrGuruImg}</td>
    </tr>
    <tr>
      <td style='font-weight: bold;'>{$kepalaSekolahName}</td>
      <td style='font-weight: bold;'>{$guru}</td>
    </tr>
    <tr>
      <td>NIP. {$nipKepalaSekolah}</td>
      <td>NIP. {$nipGuru}</td>
    </tr>
  </table>
</div>
</body>
</html>
        ";
    }
}
