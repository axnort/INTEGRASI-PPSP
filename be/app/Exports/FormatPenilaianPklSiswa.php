<?php

namespace App\Exports;

use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;

class FormatPenilaianPklSiswa implements WithEvents
{
    private const HEADER_BG_COLOR = '4472C4';
    private const HEADER_FONT_COLOR = 'FFFFFF';

    public function __construct(private readonly array $payload = [])
    {
        // Contoh payload: ['nama' => '...', 'nis' => '...', 'mitra' => '...']
    }

    protected function schoolInfo(): array
    {
        return [
            'yayasan'    => 'YAYASAN BOPKRI YOGYAKARTA',
            'jenis'      => 'SEKOLAH MENENGAH KEJURUAN',
            'nama'       => 'SMK BOPKRI 2 YOGYAKARTA',
            'kompetensi' => 'KOMPETENSI KEAHLIAN : TATA BOGA ; TATA BUSANA ; PERHOTELAN',
            'akreditasi' => 'TERAKREDITASI "A"',
            'alamat'     => 'Jalan Kapten Laut Samadikun 6 – ☎(0274)376563 – Email : bopkri2smk@gmail.com–Yogyakarta 55151',
        ];
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
                $info = $this->schoolInfo();

                $sheet->setTitle('Form Penilaian PKL');

                // Konfigurasi Lebar Kolom
                $sheet->getColumnDimension('A')->setWidth(6);   // No
                $sheet->getColumnDimension('B')->setWidth(45);  // Komponen Penilaian
                $sheet->getColumnDimension('C')->setWidth(15);  // Skor
                $sheet->getColumnDimension('D')->setWidth(30);  // Keterangan
                // 1. Menulis Header Sekolah (Baris 1-8)
                $this->writeSchoolHeader($sheet, $info);

                // 2. Menulis Identitas Siswa (Baris 10-12)
                $this->writeStudentInfo($sheet);

                // 3. Menulis Tabel Penilaian
                $this->writeTableAssessment($sheet);

                // 4. Menulis Footer (Tanda Tangan)
                $this->writeFooter($sheet);

                $this->setupPrint($sheet);
            },
        ];
    }

    private function writeSchoolHeader($sheet, array $info): void
    {
        $rows = [
            1 => [$info['yayasan'], false, 11, 15],
            2 => [$info['jenis'], false, 11, 14],
            3 => [$info['nama'], true, 16, 20],
            4 => [$info['kompetensi'], false, 10, 14],
            5 => [$info['akreditasi'], false, 10, 14],
            6 => [$info['alamat'], false, 9, 13],
            7 => [str_repeat('=', 110), false, 7, 6],
            8 => ['FORM PENILAIAN PRAKTIK KERJA LAPANGAN', true, 13, 20],
        ];

        foreach ($rows as $row => [$value, $bold, $size, $height]) {
            $sheet->mergeCells("A{$row}:D{$row}");
            $this->setCellString($sheet, "A{$row}", $value);
            $sheet->getRowDimension($row)->setRowHeight($height);
            $sheet->getStyle("A{$row}")->applyFromArray([
                'font' => ['name' => 'Arial', 'bold' => $bold, 'size' => $size],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical'   => Alignment::VERTICAL_CENTER,
                ],
            ]);
        }
    }

    private function writeStudentInfo($sheet): void
    {
        $startRow = 10;
        $fields = [
            'Nama Siswa'      => $this->payload['nama'] ?? '',
            'NIS / NISN'      => $this->payload['nis'] ?? '',
            'Tempat PKL'      => $this->payload['mitra'] ?? '',
        ];

        foreach ($fields as $label => $value) {
            $sheet->setCellValue("A{$startRow}", $label);
            $sheet->setCellValue("B{$startRow}", ": " . $value);
            $sheet->getStyle("A{$startRow}")->getFont()->setBold(true);
            $startRow++;
        }
    }

    private function writeTableAssessment($sheet): void
    {
        $headerRow = 14;
        
        // Header Tabel
        $headers = ['A' => 'NO', 'B' => 'KOMPONEN PENILAIAN', 'C' => 'SKOR (0-100)', 'D' => 'KETERANGAN'];
        foreach ($headers as $col => $text) {
            $cell = "{$col}{$headerRow}";
            $sheet->setCellValue($cell, $text);
            $sheet->getStyle($cell)->applyFromArray([
                'font' => ['bold' => true, 'color' => ['argb' => self::HEADER_FONT_COLOR]],
                'fill' => [
                    'fillType'   => Fill::FILL_SOLID,
                    'startColor' => ['argb' => 'FF' . self::HEADER_BG_COLOR],
                ],
                'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER],
                'borders'   => $this->allBorders(),
            ]);
        }

        // Isi Tabel
        $currentRow = $headerRow + 1;
        $data = [
            ['group' => 'I. ASPEK SIKAP (SOFT SKILLS)'],
            ['no' => '1', 'item' => 'Kedisiplinan & Ketepatan Waktu'],
            ['no' => '2', 'item' => 'Tanggung Jawab terhadap Tugas'],
            ['no' => '3', 'item' => 'Sikap, Etika & Inisiatif'],
            ['no' => '4', 'item' => 'Kerja sama & Komunikasi'],
            ['group' => 'II. ASPEK KEMAMPUAN TEKNIS (HARD SKILLS)'],
            ['no' => '1', 'item' => 'Kualitas Hasil Pekerjaan'],
            ['no' => '2', 'item' => 'Penguasaan Alat Kerja / Software'],
            ['no' => '3', 'item' => 'Kemampuan Problem Solving'],
        ];

        foreach ($data as $val) {
            if (isset($val['group'])) {
                $sheet->mergeCells("A{$currentRow}:D{$currentRow}");
                $sheet->setCellValue("A{$currentRow}", $val['group']);
                $sheet->getStyle("A{$currentRow}")->getFont()->setBold(true);
                $sheet->getStyle("A{$currentRow}")->getFill()->setFillType(Fill::FILL_SOLID)->getStartColor()->setARGB('FFF2F2F2');
            } elseif (isset($val['total'])) {
                $sheet->mergeCells("A{$currentRow}:B{$currentRow}");
                $sheet->setCellValue("A{$currentRow}", $val['total']);
                $sheet->getStyle("A{$currentRow}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_RIGHT);
                $sheet->getStyle("A{$currentRow}")->getFont()->setBold(true);
                // Rumus rata-rata otomatis (C15 sampai baris sebelum ini)
                $sheet->setCellValue("C{$currentRow}", "=AVERAGE(C15:C" . ($currentRow - 1) . ")");
            } else {
                $sheet->setCellValue("A{$currentRow}", $val['no']);
                $sheet->setCellValue("B{$currentRow}", $val['item']);
            }

            $sheet->getStyle("A{$currentRow}:D{$currentRow}")->applyFromArray(['borders' => $this->allBorders()]);
            $sheet->getRowDimension($currentRow)->setRowHeight(25);
            $currentRow++;
        }

        // Catatan
        $currentRow++;
        $sheet->setCellValue("A{$currentRow}", "Catatan Pembimbing:");
        $sheet->mergeCells("A" . ($currentRow + 1) . ":D" . ($currentRow + 4));
        $sheet->getStyle("A" . ($currentRow + 1) . ":D" . ($currentRow + 4))->applyFromArray(['borders' => $this->allBorders()]);
    }

    private function writeFooter($sheet): void
    {
        $lastRow = $sheet->getHighestRow() + 2;
        $sheet->setCellValue("D{$lastRow}", "Yogyakarta, ....................");
        $sheet->setCellValue("D" . ($lastRow + 1), "Pembimbing Lapangan,");
        $sheet->setCellValue("D" . ($lastRow + 5), "______________________");
        $sheet->getStyle("D{$lastRow}:D" . ($lastRow + 5))->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
    }

    private function setupPrint($sheet): void
    {
        $sheet->getPageSetup()
            ->setOrientation(PageSetup::ORIENTATION_PORTRAIT)
            ->setPaperSize(PageSetup::PAPERSIZE_A4)
            ->setFitToPage(true)
            ->setFitToWidth(1)
            ->setFitToHeight(0);
    }

    private function allBorders(): array
    {
        return [
            'allBorders' => [
                'borderStyle' => Border::BORDER_THIN,
                'color'       => ['argb' => 'FF000000'],
            ],
        ];
    }

    private function setCellString($sheet, string $cell, mixed $value): void
    {
        $sheet->setCellValueExplicit($cell, (string)$value, DataType::TYPE_STRING);
    }
}