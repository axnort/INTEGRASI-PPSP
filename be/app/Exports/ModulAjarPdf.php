<?php

namespace App\Exports;

use App\Models\Kurikulum\Karyawan;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Http;

class ModulAjarPdf
{
    private array $school = [
        'nama' => 'SMK BOPKRI 2 YOGYAKARTA',
        'alamat' => 'Jalan Kapten Laut Samadikun 6, Yogyakarta 55151',
        'logo_path' => '/images/logo.png',
    ];

    public function __construct(private readonly Collection $rows)
    {
    }

    public function download(string $filename = 'MODUL_AJAR.pdf')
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
        $first = $this->rows->first();
        $firstKktp = $first?->kktp;
        $firstAtp = $firstKktp?->atp;
        $firstGuruMapel = $firstAtp?->guru;
        $firstMapel = $firstGuruMapel?->mapel;
        $firstKaryawan = $firstGuruMapel?->karyawan;

        $kepsek = Karyawan::where('JABATAN_FUNGSIONAL', 'Kepsek')
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->first();

        if (!$kepsek) {
            $kepsek = Karyawan::where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
                ->where(function ($query) {
                    $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                })
                ->first();
        }

        $guruName = $firstKaryawan?->NAMA_KARYAWAN ?? auth()->user()?->NAMA_KARYAWAN ?? '-';


        return [
            'school' => $this->school,
            'namaGuru' => $guruName,
            'mapel' => $firstMapel?->NAMA_MAPEL ?? '-',
            'elemen' => $firstAtp?->tujuanPembelajaran?->capaianPembelajaran?->ELEMEN_CAP_PEMB ?? '-',
            'fase' => $firstMapel?->FASE ?? '-',
            'kelas' => $firstMapel?->tingkat?->NAMA_TINGKATAN ?? $firstMapel?->tingkat?->NAMA_TINGKAT ?? '-',
            'semester' => $this->formatSemesterMapel(optional($firstMapel?->tahunAjaran)->SEMESTER),
            'kurikulum' => $firstMapel?->kurikulum?->NAMA_KURIKULUM ?? '-',
            'moduleRows' => $this->rows->values(),
        ];
    }

    private function formatSemesterMapel(?string $semester): string
    {
        if (!$semester) {
            return '-';
        }

        return match (strtolower(trim($semester))) {
            'ganjil', '1', 'i' => 'I (Ganjil)',
            'genap', '2', 'ii' => 'II (Genap)',
            default => (string) $semester,
        };
    }

    private function buildHtml(array $data): string
    {
        $kopAbsPath = public_path('images/kop.png');
        $kopHtml = file_exists($kopAbsPath)
            ? "<img src='" . e($kopAbsPath) . "' alt='Kop Surat' class='kop-image' />"
            : '';

        $moduleBlocks = '';
        foreach ($data['moduleRows'] as $index => $row) {
            $kktp = $row->kktp;
            $atp = $kktp?->atp;
            $tp = $atp?->tujuanPembelajaran;
            $cp = $tp?->capaianPembelajaran;

            $moduleBlocks .= "
            <div class='module-card'>
                <div class='module-title'>Modul " . e((string) ($index + 1)) . " - " . e((string) ($row->JUDUL_MODUL ?? '-')) . "</div>
                <table class='meta-sub'>
                    <tr><td class='label'>ATP</td><td class='colon'>:</td><td>" . e((string) ($atp?->DESKRIPSI_ATP ?? '-')) . "</td></tr>
                    <tr><td class='label'>Tujuan Pembelajaran</td><td class='colon'>:</td><td>" . e((string) ($tp?->DESKRIPSI_TUJUAN_PEMB ?? '-')) . "</td></tr>
                    <tr><td class='label'>Capaian Pembelajaran</td><td class='colon'>:</td><td>" . e((string) ($cp?->DESKRIPSI_CAP_PEMB ?? '-')) . "</td></tr>
                    <tr><td class='label'>KKTP</td><td class='colon'>:</td><td>" . e((string) ($kktp?->INTERVAL_NILAI ?? '-')) . " - " . e((string) ($kktp?->DESKRIPSI_INTERVAL ?? '-')) . "</td></tr>
                </table>
                <table class='content'>
                    <tr><th>Komponen</th><th>Isi</th></tr>
                    <tr><td class='k'>Kegiatan Awal</td><td>" . nl2br(e((string) ($row->KEGIATAN_AWAL ?? '-'))) . "</td></tr>
                    <tr><td class='k'>Kegiatan Inti</td><td>" . nl2br(e((string) ($row->KEGIATAN_INTI ?? '-'))) . "</td></tr>
                    <tr><td class='k'>Kegiatan Penutup</td><td>" . nl2br(e((string) ($row->KEGIATAN_PENUTUP ?? '-'))) . "</td></tr>
                    <tr><td class='k'>Lampiran</td><td>" . nl2br(e((string) ($row->LAMPIRAN_MODUL ?? '-'))) . "</td></tr>
                </table>
            </div>";
        }

        $schoolNama = e($data['school']['nama'] ?? '-');
        $schoolAlamat = e($data['school']['alamat'] ?? '-');
        $guru = e($data['namaGuru'] ?? '-');
        $mapel = e($data['mapel'] ?? '-');
        $elemen = e($data['elemen'] ?? '-');
        $fase = e($data['fase'] ?? '-');
        $kelas = e($data['kelas'] ?? '-');
        $semester = e($data['semester'] ?? '-');
        $kurikulum = e($data['kurikulum'] ?? '-');
        $tanggal = e($data['tanggal'] ?? '-');
        $kepsek = e($data['namaKepsek'] ?? '-');
        $niy = e($data['niyKepsek'] ?? '-');

        $qrKepsekImg = !empty($data['qrKepsekBase64'])
            ? "<img src='data:image/png;base64,{$data['qrKepsekBase64']}' width='80' height='80'>"
            : '';
        $qrGuruImg = !empty($data['qrGuruBase64'])
            ? "<img src='data:image/png;base64,{$data['qrGuruBase64']}' width='80' height='80'>"
            : '';

        return "
<!doctype html>
<html>
<head>
<meta charset='utf-8'>
<style>
body { font-family: DejaVu Sans, sans-serif; font-size: 10px; color: #111; }
.header-wrap { text-align: center; margin-bottom: 8px; }
.kop-image { width: 100%; height: auto; display:block; margin:0 auto 8px; }
h1,h2,h3,p { margin: 0; }
.title-box {
  background: #b6dde8;
  border: 1px solid #000;
  text-align: center;
  padding: 6px 8px;
  margin-top: 8px;
  margin-bottom: 8px;
}
.title-box h3 { font-size: 16px; }
.title-box p { font-size: 14px; font-weight: bold; }
.meta { border: 1px solid #000; padding: 6px 8px; margin-bottom: 10px; }
.meta table, .meta-sub { width: 100%; border-collapse: collapse; }
.meta td, .meta-sub td { padding: 2px 4px; vertical-align: top; }
.meta .label, .meta-sub .label { width: 26%; }
.meta .colon, .meta-sub .colon { width: 3%; text-align: center; }
.module-card { margin-bottom: 10px; page-break-inside: avoid; }
.module-title {
  background: #dbeafe;
  border: 1px solid #000;
  border-bottom: 0;
  padding: 5px 6px;
  font-weight: bold;
}
.meta-sub { border: 1px solid #000; border-bottom: 0; }
table.content { width: 100%; border-collapse: collapse; }
table.content th, table.content td { border: 1px solid #000; padding: 5px; vertical-align: top; }
table.content th { background: #f1f5f9; text-align: left; }
table.content .k { width: 28%; font-weight: bold; }
.sign-wrap { margin-top: 10px; width: 100%; }
.sign-right { width: 45%; margin-left: auto; text-align: center; }
</style>
</head>
<body>
<div class='header-wrap'>
  {$kopHtml}
</div>

<div class='title-box'>
  <h3>MODUL AJAR</h3>
  <p>KURIKULUM MERDEKA</p>
</div>

<div class='meta'>
  <table>
    <tr><td class='label'>Nama Sekolah</td><td class='colon'>:</td><td>{$schoolNama}</td></tr>
    <tr><td class='label'>Nama Penyusun</td><td class='colon'>:</td><td>{$guru}</td></tr>
    <tr><td class='label'>Mata Pelajaran</td><td class='colon'>:</td><td>{$mapel}</td></tr>
    <tr><td class='label'>Elemen</td><td class='colon'>:</td><td>{$elemen}</td></tr>
    <tr><td class='label'>Fase / Kelas / Semester</td><td class='colon'>:</td><td>{$fase} / {$kelas} / {$semester}</td></tr>
    <tr><td class='label'>Kurikulum</td><td class='colon'>:</td><td>{$kurikulum}</td></tr>
  </table>
</div>

{$moduleBlocks}


        ";
    }
}
