<?php

namespace App\Exports;

use App\Models\Kurikulum\PklSiswa;
use App\Models\Kurikulum\RefTa;
use App\Models\Kurikulum\RefProgramKeahlian;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Auth;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;
use PhpOffice\PhpSpreadsheet\Worksheet\Drawing;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;

class LaporanTerverifikasiPKLExport implements WithEvents
{
    private const HEADER_ROW = 12;
    private const DATA_START_ROW = 13;
    private const HEADER_BG_COLOR = '4472C4';
    private const HEADER_FONT_COLOR = 'FFFFFF';
    private string $subtitle = '';

    public function __construct(private readonly array $filters = [])
    {
    }

    protected function getData(): Collection
    {
        $keyword = trim((string) ($this->filters['keyword'] ?? ''));
        $programId = $this->filters['ID_PROG_KEAHLIAN'] ?? null;
        $nipKaryawan = $this->filters['NIP_KARYAWAN'] ?? null;
        $idSiswa = $this->filters['ID_SISWA_TETAP'] ?? null;
        $kodeTa = $this->filters['KODE_TA'] ?? null;
        $sortNilai = strtolower((string) ($this->filters['sort_nilai'] ?? ''));

        if (!$kodeTa && !empty($this->filters['IS_CURRENT'])) {
            $kodeTa = RefTa::where('IS_CURRENT', 1)
                ->orderByDesc('KODE_TA')
                ->value('KODE_TA');
        }

        $rows = PklSiswa::with([
            'siswa.programKeahlian',
            'karyawan',
            'mitra_pkl',
            'tahunAjaran',
        ])
            ->where('STATUS_PKL_SISWA', 'Laporan Terverifikasi')
            ->when($programId, function ($query) use ($programId) {
                $query->whereHas('siswa.programKeahlian', function ($q) use ($programId) {
                    $q->where('ID_PROG_KEAHLIAN', $programId);
                });
            })
            ->when($kodeTa, function ($query) use ($kodeTa) {
                $query->where('KODE_TA', $kodeTa);
            })
            ->when($nipKaryawan, function ($query) use ($nipKaryawan) {
                $query->where('NIP_KARYAWAN', $nipKaryawan);
            })
            ->when($idSiswa, function ($query) use ($idSiswa) {
                $query->where('ID_SISWA_TETAP', $idSiswa);
            })
            ->when($keyword !== '', function ($query) use ($keyword) {
                $query->where(function ($q) use ($keyword) {
                    $q->where('NIP_KARYAWAN', 'like', "%{$keyword}%")
                        ->orWhereHas('siswa', function ($siswaQuery) use ($keyword) {
                            $siswaQuery->where('NAMA_SISWA_TETAP', 'like', "%{$keyword}%")
                                ->orWhere('NISN_SISWA', 'like', "%{$keyword}%");
                        })
                        ->orWhereHas('karyawan', function ($karyawanQuery) use ($keyword) {
                            $karyawanQuery->where('NAMA_KARYAWAN', 'like', "%{$keyword}%");
                        })
                        ->orWhereHas('mitra_pkl', function ($mitraQuery) use ($keyword) {
                            $mitraQuery->where('NAMA_MITRA_PKL', 'like', "%{$keyword}%")
                                ->orWhere('ALAMAT_MITRA_PKL', 'like', "%{$keyword}%");
                        });
                });
            })
            ->when(in_array($sortNilai, ['asc', 'desc'], true), function ($query) use ($sortNilai) {
                $query->orderBy('NILAI_PKL', $sortNilai);
            }, function ($query) {
                $query->orderBy('ID_PKL_SISWA', 'asc');
            })
            ->get();

        $subtitleParts = [];
        $programName = null;
        if ($programId) {
            $programName = RefProgramKeahlian::where('ID_PROG_KEAHLIAN', $programId)->value('NAMA_PROG_KEAHLIAN');
        }

        if ($programId && $programName) {
            $subtitleParts[] = "Program Keahlian: {$programName}";
        } elseif ($programId) {
            $subtitleParts[] = "Program Keahlian ID: {$programId}";
        } else {
            $subtitleParts[] = "Semua program keahlian";
        }

        if ($kodeTa) {
            $periode = RefTa::where('KODE_TA', $kodeTa)->value('TA');
            if ($periode) {
                $subtitleParts[] = "Periode: {$periode}";
            }
        } else {
            $subtitleParts[] = "Semua periode";
        }

        if ($keyword !== '') {
            $subtitleParts[] = "Kata kunci: {$keyword}";
        }

        $this->subtitle = implode(' | ', $subtitleParts);

        return $rows;
    }

    protected function schoolInfo(): array
    {
        return [
            'yayasan' => 'YAYASAN BOPKRI YOGYAKARTA',
            'jenis' => 'SEKOLAH MENENGAH KEJURUAN',
            'nama' => 'SMK BOPKRI 2 YOGYAKARTA',
            'kompetensi' => 'KOMPETENSI KEAHLIAN : TATA BOGA ; TATA BUSANA ; PERHOTELAN',
            'akreditasi' => 'TERAKREDITASI "A"',
            'alamat' => 'Jalan Kapten Laut Samadikun 6 – ☎(0274)376563 – Email : bopkri2smk@gmail.com–Yogyakarta 55151',
        ];
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
                $data = $this->getData();
                $sheet->setTitle('Laporan Terverifikasi');

                $sheet->getColumnDimension('A')->setWidth(5);
                $sheet->getColumnDimension('B')->setWidth(25);
                $sheet->getColumnDimension('C')->setWidth(15);
                $sheet->getColumnDimension('D')->setWidth(15);
                $sheet->getColumnDimension('E')->setWidth(25);
                $sheet->getColumnDimension('F')->setWidth(25);
                $sheet->getColumnDimension('G')->setWidth(30);
                $sheet->getColumnDimension('H')->setWidth(25);
                $sheet->getColumnDimension('I')->setWidth(20);
                $sheet->getColumnDimension('J')->setWidth(10);
                $sheet->getColumnDimension('K')->setWidth(35);

                $this->writeSchoolHeader($sheet);
                $this->writeTableHeader($sheet);
                $this->writeDataRows($sheet, $data);
                $this->writeFooter($sheet, $data);
                $this->setupPrint($sheet);
            },
        ];
    }

    private function writeSchoolHeader($sheet): void
    {
        $rows = [
            1 => ['', false, 11, 18],
            2 => ['', false, 11, 18],
            3 => ['', false, 11, 18],
            4 => ['', false, 11, 18],
            5 => ['', false, 11, 18],
            6 => ['', false, 11, 18],
            7 => ['', false, 11, 18],
            8 => ['LAPORAN PKL TERVERIFIKASI', true, 13, 20],
            9 => [$this->subtitle, false, 11, 15],
            10 => ['', false, 11, 12],
            11 => ['', false, 11, 8],
        ];

        foreach ($rows as $row => [$value, $bold, $size, $height]) {
            $sheet->mergeCells("A{$row}:K{$row}");
            $this->setCellString($sheet, "A{$row}", $value);
            $sheet->getRowDimension($row)->setRowHeight($height);
            $sheet->getStyle("A{$row}")->applyFromArray([
                'font' => ['name' => 'Arial', 'bold' => $bold, 'size' => $size],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical' => Alignment::VERTICAL_CENTER,
                ],
            ]);
        }

        $logoPath = public_path('images/kop.png');
        if (file_exists($logoPath)) {
            $drawing = new Drawing();
            $drawing->setName('Kop Surat');
            $drawing->setDescription('Kop Surat');
            $drawing->setPath($logoPath);
            $drawing->setHeight(105);
            $drawing->setCoordinates('A1');
            $drawing->setOffsetX(5);
            $drawing->setOffsetY(5);
            $drawing->setWorksheet($sheet);
        }
    }

    private function writeTableHeader($sheet): void
    {
        $headers = [
            'A' . self::HEADER_ROW => 'NO',
            'B' . self::HEADER_ROW => 'NAMA SISWA',
            'C' . self::HEADER_ROW => 'NISN',
            'D' . self::HEADER_ROW => 'PERIODE',
            'E' . self::HEADER_ROW => 'PROGRAM KEAHLIAN',
            'F' . self::HEADER_ROW => 'PERUSAHAAN',
            'G' . self::HEADER_ROW => 'ALAMAT PERUSAHAAN',
            'H' . self::HEADER_ROW => 'GURU PEMBIMBING',
            'I' . self::HEADER_ROW => 'NIP PEMBIMBING',
            'J' . self::HEADER_ROW => 'NILAI',
            'K' . self::HEADER_ROW => 'LINK LAPORAN',
        ];

        $sheet->getRowDimension(self::HEADER_ROW)->setRowHeight(22);

        foreach ($headers as $cell => $label) {
            $this->setCellString($sheet, $cell, $label);
            $sheet->getStyle($cell)->applyFromArray([
                'font' => [
                    'name' => 'Arial',
                    'bold' => true,
                    'size' => 10,
                    'color' => ['argb' => 'FF' . self::HEADER_FONT_COLOR],
                ],
                'fill' => [
                    'fillType' => Fill::FILL_SOLID,
                    'startColor' => ['argb' => 'FF' . self::HEADER_BG_COLOR],
                ],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical' => Alignment::VERTICAL_CENTER,
                    'wrapText' => true,
                ],
                'borders' => $this->allBorders(),
            ]);
        }
    }

    private function writeDataRows($sheet, Collection $data): void
    {
        $row = self::DATA_START_ROW;
        $no = 1;

        foreach ($data as $item) {
            $sheet->getRowDimension($row)->setRowHeight(30);

            $this->setCellString($sheet, "A{$row}", $no);
            $this->setCellString($sheet, "B{$row}", $item->siswa?->NAMA_SISWA_TETAP ?? '-');
            $this->setCellString($sheet, "C{$row}", $item->siswa?->NISN_SISWA ?? '-');
            $this->setCellString($sheet, "D{$row}", $item->tahunAjaran?->TA ?? '-');
            $this->setCellString($sheet, "E{$row}", $item->siswa?->programKeahlian?->NAMA_PROG_KEAHLIAN ?? '-');
            $this->setCellString($sheet, "F{$row}", $item->mitra_pkl?->NAMA_MITRA_PKL ?? '-');
            $this->setCellString($sheet, "G{$row}", $item->mitra_pkl?->ALAMAT_MITRA_PKL ?? '-');
            $this->setCellString($sheet, "H{$row}", $item->karyawan?->NAMA_KARYAWAN ?? '-');
            $this->setCellString($sheet, "I{$row}", $item->NIP_KARYAWAN ?? '-');
            $this->setCellString($sheet, "J{$row}", $item->NILAI_PKL ?? '0');
            $this->setCellString($sheet, "K{$row}", $item->LINK_LAPORAN_PKL ?? '-');

            $sheet->getStyle("A{$row}:K{$row}")->applyFromArray([
                'font' => ['name' => 'Arial', 'size' => 10],
                'alignment' => $this->dataAlignment(),
                'borders' => $this->allBorders(),
            ]);

            $sheet->getStyle("A{$row}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getStyle("C{$row}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getStyle("D{$row}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
            $sheet->getStyle("J{$row}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);

            $row++;
            $no++;
        }
    }

    private function writeFooter($sheet, Collection $data): void
    {
        $row = self::DATA_START_ROW + $data->count() + 2;

        $user = Auth::user();
        $karyawan = null;
        if (isset($user->NIP_KARYAWAN)) {
            $karyawan = \App\Models\Kurikulum\Karyawan::where('NIP_KARYAWAN', $user->NIP_KARYAWAN)->first();
        }

        $koordinatorName = $karyawan->NAMA_KARYAWAN ?? $user->nama ?? $user->name ?? 'Koordinator PKL';
        $nipKoordinator = $karyawan->NIP_KARYAWAN ?? $user->NIP_KARYAWAN ?? '-';
        $waktuCetak = now('Asia/Jakarta')->locale('id')->translatedFormat('d F Y H:i:s');
        $tanggalCetak = now('Asia/Jakarta')->locale('id')->translatedFormat('d F Y');

        $qrCodeContent = "Ditandatangani secara digital oleh:\nNama: {$koordinatorName}\nNIP: {$nipKoordinator}\nWaktu Cetak: {$waktuCetak}";

        $tempPath = sys_get_temp_dir() . '/ttd_qr_' . uniqid() . '.png';

        try {
            $qr = new \Endroid\QrCode\QrCode($qrCodeContent);
            $writer = new \Endroid\QrCode\Writer\PngWriter();
            $res = $writer->write($qr);
            $res->saveToFile($tempPath);
        } catch (\Exception $e) {
            // Silently continue if QR fails
        }

        $sheet->mergeCells("J{$row}:K{$row}");
        $this->setCellString($sheet, "J{$row}", "Yogyakarta, {$tanggalCetak}");
        $sheet->getStyle("J{$row}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $row++;

        $sheet->mergeCells("J{$row}:K{$row}");
        $this->setCellString($sheet, "J{$row}", "Koordinator PKL,");
        $sheet->getStyle("J{$row}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
        $row++;

        if (file_exists($tempPath)) {
            $drawing = new Drawing();
            $drawing->setName('QR TTD');
            $drawing->setDescription('Digital Signature');
            $drawing->setPath($tempPath);
            $drawing->setCoordinates("J{$row}");
            $drawing->setOffsetX(45);
            $drawing->setOffsetY(5);
            $drawing->setHeight(80);
            $drawing->setWorksheet($sheet);
        }

        $row += 5; // Skip rows for the QR image
        $sheet->mergeCells("J{$row}:K{$row}");
        $this->setCellString($sheet, "J{$row}", $koordinatorName);
        $sheet->getStyle("J{$row}")->applyFromArray([
            'font' => ['bold' => true],
            'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
        ]);
        $row++;

        $sheet->mergeCells("J{$row}:K{$row}");
        $this->setCellString($sheet, "J{$row}", "NIP. {$nipKoordinator}");
        $sheet->getStyle("J{$row}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);

        // Delete temporary file on destruction if possible, or leave it to OS since it's sys_get_temp_dir
    }

    private function setupPrint($sheet): void
    {
        $sheet->getPageSetup()
            ->setOrientation(PageSetup::ORIENTATION_LANDSCAPE)
            ->setPaperSize(PageSetup::PAPERSIZE_A4)
            ->setFitToPage(true)
            ->setFitToWidth(1)
            ->setFitToHeight(0);

        $sheet->getPageMargins()
            ->setTop(0.75)
            ->setBottom(0.75)
            ->setLeft(0.5)
            ->setRight(0.5);

        $sheet->getPageSetup()->setRowsToRepeatAtTopByStartAndEnd(1, self::HEADER_ROW);
    }

    private function allBorders(): array
    {
        return [
            'allBorders' => [
                'borderStyle' => Border::BORDER_THIN,
                'color' => ['argb' => 'FF000000'],
            ],
        ];
    }

    private function dataAlignment(): array
    {
        return [
            'horizontal' => Alignment::HORIZONTAL_LEFT,
            'vertical' => Alignment::VERTICAL_CENTER,
            'wrapText' => true,
        ];
    }

    private function setCellString($sheet, string $cell, mixed $value): void
    {
        $sheet->setCellValueExplicit(
            $cell,
            $this->sanitizeExcelString($value),
            DataType::TYPE_STRING
        );
    }

    private function sanitizeExcelString(mixed $value): string
    {
        $string = (string) ($value ?? '');
        return preg_replace('/[^\x09\x0A\x0D\x20-\x{D7FF}\x{E000}-\x{FFFD}]/u', '', $string) ?? '';
    }
}
