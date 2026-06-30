<?php

namespace App\Exports;

use App\Models\Kurikulum\Karyawan as MstKaryawan;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Collection;
use Picqer\Barcode\BarcodeGeneratorSVG;

class RekapLessonPlanPdf
{
    private array $school = [
        'nama' => 'SMK BOPKRI 2 YOGYAKARTA',
        'alamat' => 'Jalan Kapten Laut Samadikun 6, Yogyakarta 55151',
        'logo_path' => '/images/logo.png',
    ];

    public function __construct(private readonly Collection $rows)
    {
    }

    public function download(string $filename = 'rekap-lesson-plan.pdf')
    {
        if (ob_get_level() > 0) {
            ob_end_clean();
        }

        return $this->makePdf()->download($filename);
    }

    private function makePdf()
    {
        $html = $this->buildHtml($this->prepareViewData());

        return Pdf::loadHTML($html)
            ->setPaper('a4', 'landscape')
            ->setOption('defaultFont', 'sans-serif')
            ->setOption('isRemoteEnabled', true)
            ->setOption('isHtml5ParserEnabled', true);
    }

    private function prepareViewData(): array
    {
        $kepsek = MstKaryawan::where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
            ->orderBy('NAMA_KARYAWAN')
            ->first();

        $namaKepsek = $kepsek?->NAMA_LENGKAP_GELAR ?: ($kepsek?->NAMA_KARYAWAN ?? 'Kepala Sekolah');
        $nipKepsek = $kepsek?->NIP_KARYAWAN ?? '-';
        
        $tanggal = now('Asia/Jakarta')->locale('id')->translatedFormat('d F Y');

        $waktuCetak = now('Asia/Jakarta')->format('d-m-Y H:i:s');
        $qrCodeKsContent = "Ditandatangani secara digital oleh:\nNama: {$namaKepsek}\nNIP: {$nipKepsek}\nJabatan: Kepala Sekolah\nWaktu Cetak: {$waktuCetak}";

        $qrKepsekBase64 = null;
        try {
            $qr = new \Endroid\QrCode\QrCode($qrCodeKsContent);
            $writer = new \Endroid\QrCode\Writer\PngWriter();
            $res = $writer->write($qr);
            $qrKepsekBase64 = base64_encode($res->getString());
        } catch (\Exception $e) {}

        return [
            'school' => $this->school,
            'rows' => $this->rows->values(),
            'namaKepsek' => $namaKepsek,
            'nipKepsek' => $nipKepsek,
            'tanggal' => $tanggal,
            'qrKepsekBase64' => $qrKepsekBase64,
        ];
    }

    private function buildHtml(array $data): string
    {
        $kopAbsPath = public_path('images/kop.png');
        $kopBase64 = '';
        if (file_exists($kopAbsPath)) {
            $kopData = file_get_contents($kopAbsPath);
            $kopType = pathinfo($kopAbsPath, PATHINFO_EXTENSION);
            $kopBase64 = 'data:image/' . $kopType . ';base64,' . base64_encode($kopData);
        }

        $kopHtml = $kopBase64 !== ''
            ? "<img src='" . $kopBase64 . "' alt='Kop Surat' class='kop-image' />"
            : '';
        $tanggal = e($data['tanggal'] ?? '-');
        $kepsek = e($data['namaKepsek'] ?? '-');
        $nip = e($data['nipKepsek'] ?? '-');

        $qrKepsekImg = !empty($data['qrKepsekBase64'])
            ? "<img src='data:image/png;base64,{$data['qrKepsekBase64']}' width='80' height='80'>"
            : '';

        $tableRows = '';
        foreach ($data['rows'] as $index => $row) {
            $materi = e($row->MATERI_PELAJARAN ?? '-');
            $mapel = e($row->mapel?->NAMA_MAPEL ?? $row->mapel?->KODE_MAPEL ?? '-');
            $kelas = e($row->kelas?->KODE_KELAS ?? $row->kelas?->ID_KELAS ?? '-');
            $tglMulai = e($row->TGL_MULAI_LESSON_PLAN ?? '-');
            $tglSelesai = e($row->TGL_SELESAI_LESSON_PLAN ?? '-');
            $atp = e($row->atp?->DESKRIPSI_ATP ?? $row->atp?->ID_ATP ?? '-');
            $status = e($row->STATUS_LESSON_PLAN ?? '-');

            $tableRows .= "
                <tr>
                    <td class='center'>" . ($index + 1) . "</td>
                    <td>{$materi}</td>
                    <td>{$mapel}</td>
                    <td class='center'>{$kelas}</td>
                    <td class='center'>{$tglMulai}</td>
                    <td class='center'>{$tglSelesai}</td>
                    <td>{$atp}</td>
                    <td class='center'>{$status}</td>
                </tr>";
        }

        if (empty($data['rows']->toArray())) {
            $tableRows = "
                <tr>
                    <td colspan='8' class='center empty'>Data rekap lesson plan tidak tersedia.</td>
                </tr>";
        }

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
table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
th, td { border: 1px solid #000; padding: 6px 7px; vertical-align: top; line-height: 1.35; word-wrap: break-word; }
th { background: #f1f5f9; font-weight: bold; text-align: center; }
.center { text-align: center; }
.empty { padding: 12px; color: #4b5563; }
.sign-wrap { margin-top: 10px; width: 100%; }
.sign-right { width: 45%; margin-left: auto; text-align: center; }
</style>
</head>
<body>
<div class='header-wrap'>
  {$kopHtml}
</div>

<div class='title-box'>
  <h3>REKAP LESSON PLAN</h3>
</div>

<table>
    <thead>
        <tr>
            <th style='width: 4%;'>No</th>
            <th style='width: 18%;'>Materi Pembelajaran</th>
            <th style='width: 16%;'>Mata Pelajaran</th>
            <th style='width: 10%;'>Kelas</th>
            <th style='width: 12%;'>Tanggal Mulai</th>
            <th style='width: 12%;'>Tanggal Selesai</th>
            <th style='width: 18%;'>ATP</th>
            <th style='width: 10%;'>Status</th>
        </tr>
    </thead>
    <tbody>
        {$tableRows}
    </tbody>
</table>

<div class='sign-wrap'>
  <div class='sign-right'>
    <p>Yogyakarta, {$tanggal}</p>
    <p>Kepala Sekolah,</p>
    <div style='height: 90px; text-align: center; line-height: 90px;'>{$qrKepsekImg}</div>
    <p><strong><u>{$kepsek}</u></strong></p>
    <p>NIP. {$nip}</p>
  </div>
</div>

</body>
</html>
        ";
    }
}
