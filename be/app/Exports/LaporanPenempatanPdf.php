<?php

namespace App\Exports;

use App\Models\Kurikulum\Karyawan as MstKaryawan;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;

class LaporanPenempatanPdf
{
    private array $school = [
        'nama' => 'SMK BOPKRI 2 YOGYAKARTA',
        'alamat' => 'Jalan Kapten Laut Samadikun 6, Yogyakarta 55151',
        'logo_path' => '/images/logo.png',
    ];

    public function __construct(private readonly Collection $rows)
    {
    }

    public function download(string $filename = 'laporan-penempatan-pkl.pdf')
    {
        return $this->makePdf()->download($filename);
    }

    private function makePdf()
    {
        $html = $this->buildHtml($this->prepareViewData());

        return Pdf::loadHTML($html)
            ->setPaper('a4', 'landscape')
            ->setOption('defaultFont', 'sans-serif')
            ->setOption('isHtml5ParserEnabled', true)
            ->setOption('isRemoteEnabled', true);
    }

    private function prepareViewData(): array
    {
        $user = Auth::user();
        $karyawan = null;
        if (isset($user->NIP_KARYAWAN)) {
            $karyawan = MstKaryawan::where('NIP_KARYAWAN', $user->NIP_KARYAWAN)->first();
        }

        $koordinatorName = $karyawan->NAMA_KARYAWAN ?? $user->nama ?? $user->name ?? 'Koordinator PKL';
        $nipKoordinator = $karyawan->NIP_KARYAWAN ?? $user->NIP_KARYAWAN ?? '-';

        $waktuCetak = now('Asia/Jakarta')->locale('id')->translatedFormat('d F Y H:i:s');
        $tanggalCetak = now('Asia/Jakarta')->locale('id')->translatedFormat('d F Y');
        $qrCodeContent = "Ditandatangani secara digital oleh:\nNama: {$koordinatorName}\nNIP: {$nipKoordinator}\nWaktu Cetak: {$waktuCetak}";

        $qrCodeBase64 = null;
        try {
            $qr = new \Endroid\QrCode\QrCode($qrCodeContent);
            $writer = new \Endroid\QrCode\Writer\PngWriter();
            $res = $writer->write($qr);
            $qrCodeBase64 = base64_encode($res->getString());
        } catch (\Exception $e) {}

        return [
            'school' => $this->school,
            'rows' => $this->rows,
            'tanggalCetak' => $tanggalCetak,
            'qrCodeBase64' => $qrCodeBase64,
            'koordinatorName' => $koordinatorName,
            'nipKoordinator' => $nipKoordinator,
        ];
    }

    private function buildHtml(array $data): string
    {
        $kopAbsPath = public_path('images/kop.png');
        $kopHtml = file_exists($kopAbsPath)
            ? "<img src='" . e($kopAbsPath) . "' alt='Kop Surat' class='kop-image' />"
            : '';
        $tanggalCetak = e($data['tanggalCetak'] ?? '-');
        $koordinatorName = e($data['koordinatorName'] ?? '-');
        $nipKoordinator = e($data['nipKoordinator'] ?? '-');
        $qrCodeBase64 = $data['qrCodeBase64'];

        $rowsHtml = '';
        if ($data['rows']->isEmpty()) {
            $rowsHtml = "<tr><td colspan='7' class='center empty'>Data penempatan PKL aktif tidak tersedia.</td></tr>";
        } else {
            foreach ($data['rows'] as $index => $row) {
                $nama = e($row->siswa->NAMA_SISWA_TETAP ?? '-');
                $nisn = e($row->siswa->NISN_SISWA ?? '-');
                $mitra = e($row->mitra_pkl->NAMA_MITRA_PKL ?? '-');
                $alamatMitra = e($row->mitra_pkl->ALAMAT_MITRA_PKL ?? '-');
                $guru = e($row->karyawan->NAMA_KARYAWAN ?? '-');
                $maps = !empty($row->LINK_GAMBAR_MAP) ? e($row->LINK_GAMBAR_MAP) : '-';

                $no = $index + 1;
                $rowsHtml .= "
                <tr>
                    <td class='center'>{$no}</td>
                    <td>{$nama}</td>
                    <td class='center'>{$nisn}</td>
                    <td>{$mitra}</td>
                    <td>{$alamatMitra}</td>
                    <td>{$guru}</td>
                    <td class='maps'>{$maps}</td>
                </tr>";
            }
        }

        return "
<!doctype html>
<html>
<head>
<meta charset='utf-8'>
<style>
body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #111; }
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
table.content { width: 100%; border-collapse: collapse; margin-top: 15px; }
table.content th, table.content td { border: 1px solid #000; padding: 6px 7px; vertical-align: top; line-height: 1.35; word-wrap: break-word; }
table.content th { background: #1f4e78; color: #ffffff; text-align: center; font-weight: 700; text-transform: uppercase; font-size: 10px; }
.center { text-align: center; }
.maps { color: #1d4ed8; word-break: break-all; font-size: 10px; }
.empty { padding: 12px; font-style: italic; color: #4b5563; }
.sign-wrap { margin-top: 30px; text-align: right; padding-right: 30px; }
</style>
</head>
<body>
<div class='header-wrap'>
  {$kopHtml}
</div>

<div class='title-box'>
  <h3>LAPORAN PENEMPATAN PKL</h3>
  <p>Dicetak pada {$tanggalCetak}</p>
</div>

<table class='content'>
    <thead>
        <tr>
            <th style='width: 4%;'>No</th>
            <th style='width: 18%;'>Nama Siswa</th>
            <th style='width: 10%;'>NISN</th>
            <th style='width: 18%;'>Perusahaan</th>
            <th style='width: 22%;'>Alamat Perusahaan</th>
            <th style='width: 14%;'>Guru Pembimbing</th>
            <th style='width: 14%;'>Link Maps</th>
        </tr>
    </thead>
    <tbody>
        {$rowsHtml}
    </tbody>
</table>

<div class='sign-wrap'>
    <p style='margin-bottom: 5px;'>Yogyakarta, {$tanggalCetak}</p>
    <p style='margin-top: 0; margin-bottom: 10px;'>Koordinator PKL,</p>
    <div>
        <img src='data:image/png;base64,{$qrCodeBase64}' alt='QR Code TTD Digital' width='80' height='80'>
    </div>
    <p style='margin-top: 10px; font-weight: bold; margin-bottom: 2px;'>{$koordinatorName}</p>
    <p style='margin-top: 0;'>NIP. {$nipKoordinator}</p>
</div>

</body>
</html>
        ";
    }
}
