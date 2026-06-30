<?php

namespace App\Exports;

use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Drawing;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;

class RekapNilaiAkademikKelasExport implements WithEvents
{
    private const DATA_START_ROW = 12;

    public function __construct(
        private array $rekap,
        private array $mapelColumns
    ) {}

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
                $info = $this->schoolInfo();

                $sheet->setTitle('Rekap Nilai');

                // Determine last column letter
                $totalCols = 5 + count($this->mapelColumns) + 1;
                $lastColLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($totalCols);

                // Set column dimensions
                $sheet->getColumnDimension('A')->setWidth(8); // No
                $sheet->getColumnDimension('B')->setWidth(25); // Nama Siswa
                $sheet->getColumnDimension('C')->setWidth(12); // Kelas
                $sheet->getColumnDimension('D')->setWidth(15); // Kode TA
                $sheet->getColumnDimension('E')->setWidth(15); // Semester

                // Auto size mapel columns and average column
                for ($col = 6; $col <= $totalCols; $col++) {
                    $colLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($col);
                    $sheet->getColumnDimension($colLetter)->setAutoSize(true);
                }

                // 1. Write logo
                $logoPath = public_path('images/logo.png');
                if (file_exists($logoPath)) {
                    $logo = new Drawing();
                    $logo->setName('Logo SMK');
                    $logo->setDescription('Logo SMK');
                    $logo->setPath($logoPath);
                    $logo->setHeight(85);
                    $logo->setCoordinates('A1');
                    $logo->setOffsetX(40);
                    $logo->setOffsetY(5);
                    $logo->setWorksheet($sheet);
                }

                // 2. Write School Header
                $rows = [
                    1 => [$info['yayasan'], false, 11, 15],
                    2 => [$info['jenis'], false, 11, 14],
                    3 => [$info['nama'], true, 16, 20],
                    4 => [$info['kompetensi'], false, 10, 14],
                    5 => [$info['akreditasi'], false, 10, 14],
                    6 => [$info['alamat'], false, 9, 13],
                    7 => [str_repeat('=', 180), false, 7, 6],
                    8 => ['REKAPITULASI NILAI AKADEMIK KELAS', true, 13, 20],
                ];

                foreach ($rows as $row => [$value, $bold, $size, $height]) {
                    $sheet->mergeCells("A{$row}:{$lastColLetter}{$row}");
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

                // 3. Write Subtitle metadata
                $first = $this->rekap[0] ?? [];
                $kelasVal = $first['kelas'] ?? '-';
                $taVal = $first['kode_ta'] ?? '-';
                $semesterVal = $first['semester'] ?? '-';
                $subtitle = "Kelas: {$kelasVal}  |  Tahun Ajaran: {$taVal}  |  Semester: {$semesterVal}";

                $sheet->mergeCells("A9:{$lastColLetter}9");
                $this->setCellString($sheet, "A9", $subtitle);
                $sheet->getRowDimension(9)->setRowHeight(18);
                $sheet->getStyle("A9")->applyFromArray([
                    'font' => ['name' => 'Arial', 'bold' => true, 'size' => 11],
                    'alignment' => [
                        'horizontal' => Alignment::HORIZONTAL_CENTER,
                        'vertical' => Alignment::VERTICAL_CENTER,
                    ],
                ]);

                // 4. Write Table Headers (Row 11)
                $headers = [
                    'A11' => 'No',
                    'B11' => 'Nama Siswa',
                    'C11' => 'Kelas',
                    'D11' => 'Kode TA',
                    'E11' => 'Semester',
                ];

                // Write mapel headings
                $colIdx = 6;
                foreach ($this->mapelColumns as $mapel) {
                    $colLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIdx);
                    $headers[$colLetter . '11'] = $mapel['NAMA_MAPEL'];
                    $colIdx++;
                }

                // Write average heading
                $avgColLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIdx);
                $headers[$avgColLetter . '11'] = 'Rata-rata Semester';

                $sheet->getRowDimension(11)->setRowHeight(25);
                foreach ($headers as $cell => $label) {
                    $this->setCellString($sheet, $cell, $label);
                    $sheet->getStyle($cell)->applyFromArray([
                        'font' => [
                            'bold' => true,
                            'color' => ['argb' => 'FFFFFFFF'],
                            'name' => 'Arial',
                            'size' => 10,
                        ],
                        'fill' => [
                            'fillType' => Fill::FILL_SOLID,
                            'startColor' => ['argb' => 'FF4472C4'], // Nice corporate blue
                        ],
                        'alignment' => [
                            'horizontal' => Alignment::HORIZONTAL_CENTER,
                            'vertical' => Alignment::VERTICAL_CENTER,
                            'wrapText' => true,
                        ],
                    ]);
                }

                // 5. Write Data Rows
                $rowNum = self::DATA_START_ROW;
                foreach ($this->rekap as $index => $row) {
                    $detailMapel = collect($row['detail_mapel'])->keyBy('KODE_MAPEL');

                    $sheet->getRowDimension($rowNum)->setRowHeight(20);
                    $this->setCellString($sheet, "A{$rowNum}", $index + 1);
                    $this->setCellString($sheet, "B{$rowNum}", $row['nama_siswa']);
                    $this->setCellString($sheet, "C{$rowNum}", $row['kelas']);
                    $this->setCellString($sheet, "D{$rowNum}", $row['kode_ta']);
                    $this->setCellString($sheet, "E{$rowNum}", $row['semester']);

                    // Mapel scores
                    $colIdx = 6;
                    foreach ($this->mapelColumns as $mapel) {
                        $colLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIdx);
                        $detail = $detailMapel->get($mapel['KODE_MAPEL']);
                        $val = isset($detail['NILAI_AKHIR_MAPEL']) ? (float) $detail['NILAI_AKHIR_MAPEL'] : '';
                        $sheet->setCellValueExplicit($colLetter . $rowNum, $val, DataType::TYPE_NUMERIC);
                        $colIdx++;
                    }

                    // Average
                    $avgColLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($colIdx);
                    $avgVal = isset($row['rata_rata_semester']) ? (float) $row['rata_rata_semester'] : '';
                    $sheet->setCellValueExplicit($avgColLetter . $rowNum, $avgVal, DataType::TYPE_NUMERIC);

                    // Alignments
                    $sheet->getStyle("A{$rowNum}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                    $sheet->getStyle("C{$rowNum}:E{$rowNum}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                    for ($c = 6; $c <= $totalCols; $c++) {
                        $cLetter = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($c);
                        $sheet->getStyle("{$cLetter}{$rowNum}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                    }

                    $rowNum++;
                }

                // 6. Apply Borders and Font style to all data cells
                $totalRows = $rowNum - 1;
                $sheet->getStyle("A11:{$lastColLetter}{$totalRows}")->applyFromArray([
                    'borders' => [
                        'allBorders' => [
                            'borderStyle' => Border::BORDER_THIN,
                            'color' => ['argb' => 'FF000000'],
                        ],
                    ],
                    'font' => [
                        'name' => 'Arial',
                        'size' => 10,
                    ],
                ]);

                // setup print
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

                $sheet->getPageSetup()->setRowsToRepeatAtTopByStartAndEnd(1, 11);
            },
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
