<?php

namespace App\Exports;

use App\Models\Kurikulum\Karyawan;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Collection;

class ProsemProgramSemesterPdf
{
    private array $school = [
        'nama' => 'SMK BOPKRI 2 YOGYAKARTA',
        'alamat' => 'Jalan Kapten Laut Samadikun 6, Yogyakarta 55151',
        'logo_path' => '/images/logo.png',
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

    public function download(string $filename = 'Program_Semester.pdf')
    {
        return $this->makePdf()->download($filename);
    }

    private function makePdf()
    {
        $html = $this->buildHtml($this->prepareViewData());

        return Pdf::loadHTML($html)
            ->setPaper('a4', 'landscape')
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
        $tahunAjaran = $firstRow?->prota?->ALOKASI_TA ?? '-';
        $semester = $this->formatSemester($firstRow?->ALOKASI_SEMESTER);

        $kepsek = Karyawan::where('JABATAN_FUNGSIONAL', 'Kepsek')
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->first();

        $namaKepsek = $kepsek?->NAMA_LENGKAP_GELAR ?: ($kepsek?->NAMA_KARYAWAN ?? '-');
        $niyKepsek = $kepsek?->NIK_KARYAWAN ?: ($kepsek?->NIP_KARYAWAN ?? '-');

        $bulans = $this->resolveMonths($firstRow?->ALOKASI_SEMESTER);
        $tableRows = $this->buildTableRows($bulans);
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
            'bulans' => $bulans,
            'tanggal' => $this->tanggalCetak ?? now()->translatedFormat('F Y'),
            'kepalaSekolahName' => $this->kepalaSekolahName ?? ($kepsek?->NAMA_LENGKAP_GELAR ?: ($kepsek?->NAMA_KARYAWAN ?? '-')),
            'nipKepalaSekolah' => $this->nipKepalaSekolah ?? ($kepsek?->NIK_KARYAWAN ?: ($kepsek?->NIP_KARYAWAN ?? '-')),
            'nipGuru' => $this->nipGuru ?? '-',
            'qrKsBase64' => $this->qrKsBase64,
            'qrGuruBase64' => $this->qrGuruBase64,
        ];
    }

    private function buildTableRows(array $months): Collection
    {
        $sorted = $this->rows
            ->sortBy(fn ($row) => sprintf(
                '%s|%s|%s|%03d|%06d',
                (string) ($row->prota?->ALOKASI_TA ?? ''),
                (string) ($row->ALOKASI_SEMESTER ?? ''),
                (string) ($row->ALOKASI_BULAN ?? ''),
                (int) ($row->ALOKASI_MINGGU ?? 0),
                (int) ($row->ID_PROTA_PROSEM ?? 0),
            ))
            ->values();

        return $sorted->map(function ($row) use ($months) {
            $jadwal = is_array($row->jadwal_prosem) ? $row->jadwal_prosem : [];
            $cellMap = [];

            foreach ($jadwal as $item) {
                $bulan = $this->normalizeMonth((string) ($item['ALOKASI_BULAN'] ?? ''));
                $minggu = (int) ($item['ALOKASI_MINGGU'] ?? 0);
                if ($bulan && $minggu >= 1 && $minggu <= 5) {
                    $cellMap["{$bulan}-{$minggu}"] = true;
                }
            }

            if (empty($cellMap) && $row->ALOKASI_BULAN && $row->ALOKASI_MINGGU) {
                $fallbackMonth = $this->normalizeMonth((string) $row->ALOKASI_BULAN);
                $fallbackWeek = (int) $row->ALOKASI_MINGGU;
                if ($fallbackMonth && $fallbackWeek >= 1 && $fallbackWeek <= 5) {
                    $cellMap["{$fallbackMonth}-{$fallbackWeek}"] = true;
                }
            }

            return [
                'noAtp' => (string) ($row->atp?->ID_ATP ?? $row->ID_ATP ?? '-'),
                'atp' => (string) ($row->atp?->DESKRIPSI_ATP ?? '-'),
                'materi' => (string) ($row->prota?->POKOK_MATERI ?? '-'),
                'jp' => ((int) ($row->prota?->ALOKASI_JP ?? 0)),
                'cells' => collect($months)->flatMap(function ($month) use ($cellMap) {
                    return collect(range(1, 5))->map(fn ($week) => !empty($cellMap["{$month}-{$week}"]) ? 'filled' : '');
                })->values()->all(),
            ];
        });
    }

    private function resolveMonths(?string $semester): array
    {
        return match ($semester) {
            'Genap' => ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni'],
            default => ['Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
        };
    }

    private function normalizeMonth(string $month): string
    {
        return ucfirst(strtolower(trim($month)));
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
        $bulanTh = '';
        $mingguTh = '';

        foreach ($data['bulans'] as $month) {
            $bulanTh .= "<th colspan='5'>" . e($month) . "</th>";
            for ($week = 1; $week <= 5; $week++) {
                $mingguTh .= "<th>" . $week . "</th>";
            }
        }

        $totalMingguSpan = count($data['bulans']) * 5;

        $rowsHtml = '';
        foreach ($data['tableRows'] as $row) {
            $rowsHtml .= '<tr>';
            $rowsHtml .= '<td>' . e($row['noAtp']) . '</td>';
            $rowsHtml .= '<td class="left">' . e($row['atp']) . '</td>';
            $rowsHtml .= '<td class="left">' . e($row['materi']) . '</td>';
            $rowsHtml .= '<td>' . e($row['jp']) . '</td>';
            foreach ($row['cells'] as $cell) {
                $class = $cell === 'filled' ? 'check filled' : 'check';
                $rowsHtml .= "<td class='{$class}'></td>";
            }
            $rowsHtml .= '</tr>';
        }

        $guru = e($data['namaGuru'] ?? '-');
        $mapel = e($data['mapel'] ?? '-');
        $fase = e($data['fase'] ?? '-');
        $kelas = e($data['kelas'] ?? '-');
        $kurikulum = e($data['kurikulum'] ?? '-');
        $ta = e($data['tahunAjaran'] ?? '-');
        $semester = e($data['semester'] ?? '-');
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
table.report th, table.report td { border: 1px solid #000; padding: 4px; vertical-align: top; text-align: center; }
table.report td.left { text-align: left; }
table.report th { background: #dbeafe; }
.section { background: #e5e7eb; font-weight: bold; text-align: left !important; }
.check { font-family: sans-serif; font-weight: bold; }
.filled { background-color: #fff4b1; }
.footer { margin-top: 20px; width: 100%; }
.footer-table { width: 100%; border: none; text-align: center; }
.footer-table td { border: none; padding: 2px; }
</style>
</head>
<body>
<div class='header'>
  {$kopImg}
  <h3>PROGRAM SEMESTER</h3>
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
<th rowspan='2' width='8%'>No ATP</th>
<th rowspan='2' width='25%'>Alur Tujuan Pembelajaran</th>
<th rowspan='2' width='25%'>Pokok Materi</th>
<th rowspan='2' width='8%'>Waktu<br>(JP)</th>
{$bulanTh}
</tr>
<tr>
{$mingguTh}
</tr>
</thead>
<tbody>
{$rowsHtml}
<tr>
<td colspan='3' class='left' style='text-align:right; font-weight:bold;'>Total JP</td>
<td style='font-weight:bold;'>{$totalJp}</td>
<td colspan='{$totalMingguSpan}'></td>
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
