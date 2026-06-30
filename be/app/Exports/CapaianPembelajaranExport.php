<?php

namespace App\Exports;

use App\Models\Kurikulum\MstCapaianPembelajaran;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\WithDrawings;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\Drawing;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;

class CapaianPembelajaranExport implements WithEvents, WithDrawings
{
    private const DATA_START_ROW = 10;
    private const HEADER_BG_COLOR = '4472C4';
    private const HEADER_FONT_COLOR = 'FFFFFF';

    public function __construct(
        private readonly ?string $keyword = null,
        private readonly ?string $qrKsPath = null,
        private readonly ?string $kepalaSekolahName = null,
        private readonly ?string $nipKepalaSekolah = null,
        private readonly ?string $qrGuruPath = null,
        private readonly ?string $guruName = null,
        private readonly ?string $nipGuru = null,
        private readonly ?string $tanggalCetak = null
    ) {
    }

    protected function getData(): Collection
    {
        return MstCapaianPembelajaran::query()
            ->where('IS_DELETE', 0)
            ->when(!empty($this->keyword), function ($query) {
                $query->where(function ($nested) {
                    $nested->where('DESKRIPSI_CAP_PEMB', 'like', '%' . $this->keyword . '%')
                        ->orWhere('ELEMEN_CAP_PEMB', 'like', '%' . $this->keyword . '%');
                });
            })
            ->orderBy('ID_CAP_PEMB', 'asc')
            ->get();
    }

    protected function schoolInfo(): array
    {
        return [
            'yayasan'     => 'YAYASAN BOPKRI YOGYAKARTA',
            'jenis'       => 'SEKOLAH MENENGAH KEJURUAN',
            'nama'        => 'SMK BOPKRI 2 YOGYAKARTA',
            'kompetensi'  => 'KOMPETENSI KEAHLIAN : TATA BOGA ; TATA BUSANA ; PERHOTELAN',
            'akreditasi'  => 'TERAKREDITASI "A"',
            'alamat'      => 'Jalan Kapten Laut Samadikun 6 – ☎(0274)376563 – Email : bopkri2smk@gmail.com–Yogyakarta 55151',
        ];
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
                $data  = $this->getData();
                $sheet->setTitle('Capaian Pembelajaran');

                $sheet->getColumnDimension('A')->setWidth(8);
                $sheet->getColumnDimension('B')->setWidth(35);
                $sheet->getColumnDimension('C')->setWidth(80);

                $this->writeSchoolHeader($sheet);
                $this->writeTableHeader($sheet);
                $this->writeDataRows($sheet, $data);
                
                $highestRow = $sheet->getHighestRow();
                $this->writeSignature($sheet, $highestRow + 2);

                $this->setupPrint($sheet);
            },
        ];
    }

    public function drawings(): array
    {
        $kopPath = public_path('images/kop.png');
        if (!file_exists($kopPath)) {
            return [];
        }

        $drawing = new Drawing();
        $drawing->setName('Kop Surat');
        $drawing->setDescription('Kop Surat');
        $drawing->setPath($kopPath);
        $drawing->setCoordinates('A1');
        $drawing->setOffsetX(5);
        $drawing->setOffsetY(5);
        $drawing->setHeight(105);

        return [$drawing];
    }
    
    private function writeSignature($sheet, int $startRow): void
    {
        // Texts
        $sheet->setCellValue("B{$startRow}", "Mengetahui,");
        $sheet->setCellValue("C{$startRow}", "Yogyakarta, " . ($this->tanggalCetak ?? ''));
        
        $row2 = $startRow + 1;
        $sheet->setCellValue("B{$row2}", "Kepala Sekolah");
        $sheet->setCellValue("C{$row2}", "Guru Mata Pelajaran");

        $rowQr = $startRow + 2;
        $sheet->getRowDimension($rowQr)->setRowHeight(80);

        $rowName = $startRow + 3;
        $sheet->setCellValue("B{$rowName}", $this->kepalaSekolahName ?? '');
        $sheet->setCellValue("C{$rowName}", $this->guruName ?? '');
        $sheet->getStyle("B{$rowName}:C{$rowName}")->getFont()->setBold(true);

        $rowNip = $startRow + 4;
        $sheet->setCellValue("B{$rowNip}", "NIP. " . ($this->nipKepalaSekolah ?? ''));
        $sheet->setCellValue("C{$rowNip}", "NIP. " . ($this->nipGuru ?? ''));

        // Styles
        $sheet->getStyle("B{$startRow}:C{$rowNip}")->applyFromArray([
            'alignment' => [
                'horizontal' => Alignment::HORIZONTAL_CENTER,
                'vertical' => Alignment::VERTICAL_CENTER,
                'wrapText' => false,
            ],
            'borders' => [
                'allBorders' => [
                    'borderStyle' => Border::BORDER_NONE,
                ],
            ],
        ]);

        // QR Codes
        if ($this->qrKsPath && file_exists($this->qrKsPath)) {
            $qrKs = new \PhpOffice\PhpSpreadsheet\Worksheet\Drawing();
            $qrKs->setName('QR KS');
            $qrKs->setPath($this->qrKsPath);
            $qrKs->setHeight(80);
            $qrKs->setCoordinates("B" . ($rowQr));
            $qrKs->setOffsetX(90); // Adjusted for better centering in Col B (Width 35)
            $qrKs->setOffsetY(5);
            $qrKs->setWorksheet($sheet);
        }

        if ($this->qrGuruPath && file_exists($this->qrGuruPath)) {
            $qrGuru = new \PhpOffice\PhpSpreadsheet\Worksheet\Drawing();
            $qrGuru->setName('QR Guru');
            $qrGuru->setPath($this->qrGuruPath);
            $qrGuru->setHeight(80);
            $qrGuru->setCoordinates("C" . ($rowQr));
            $qrGuru->setOffsetX(280); // Adjusted for better centering in Col C (Width 80)
            $qrGuru->setOffsetY(5);
            $qrGuru->setWorksheet($sheet);
        }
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
            7 => ['', false, 11, 8],
            8 => ['CAPAIAN PEMBELAJARAN', true, 13, 20],
        ];

        foreach ($rows as $row => [$value, $bold, $size, $height]) {
            $sheet->mergeCells("A{$row}:C{$row}");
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

    private function writeTableHeader($sheet): void
    {
        $headers = [
            'A9' => 'NO',
            'B9' => 'ELEMEN',
            'C9' => 'CAPAIAN PEMBELAJARAN',
        ];

        $sheet->getRowDimension(9)->setRowHeight(22);

        foreach ($headers as $cell => $label) {
            $this->setCellString($sheet, $cell, $label);
            $sheet->getStyle($cell)->applyFromArray([
                'font' => [
                    'name'  => 'Arial',
                    'bold'  => true,
                    'size'  => 10,
                    'color' => ['argb' => 'FF' . self::HEADER_FONT_COLOR],
                ],
                'fill' => [
                    'fillType'   => Fill::FILL_SOLID,
                    'startColor' => ['argb' => 'FF' . self::HEADER_BG_COLOR],
                ],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical'   => Alignment::VERTICAL_CENTER,
                    'wrapText'   => true,
                ],
                'borders' => $this->allBorders(),
            ]);
        }
    }

    private function writeDataRows($sheet, Collection $data): void
    {
        $row    = self::DATA_START_ROW;
        $number = 1;

        foreach ($data as $item) {
            $sheet->getRowDimension($row)->setRowHeight(60);

            $elemen  = $item->ELEMEN_CAP_PEMB      ?? '-';
            $capaian = $item->DESKRIPSI_CAP_PEMB    ?? '-';

            // Kolom A — Nomor urut
            $this->setCellString($sheet, "A{$row}", (string) $number);
            $sheet->getStyle("A{$row}")->applyFromArray([
                'font'      => ['name' => 'Arial', 'bold' => false, 'size' => 10],
                'alignment' => [
                    'horizontal' => Alignment::HORIZONTAL_CENTER,
                    'vertical'   => Alignment::VERTICAL_TOP,
                    'wrapText'   => true,
                ],
                'borders'   => $this->allBorders(),
            ]);

            // Kolom B — Elemen
            $this->setCellString($sheet, "B{$row}", $elemen);
            $sheet->getStyle("B{$row}")->applyFromArray([
                'font'      => ['name' => 'Arial', 'bold' => true, 'size' => 10],
                'alignment' => $this->dataAlignment(),
                'borders'   => $this->allBorders(),
            ]);

            // Kolom C — Capaian Pembelajaran
            $this->setCellString($sheet, "C{$row}", $capaian);
            $sheet->getStyle("C{$row}")->applyFromArray([
                'font'      => ['name' => 'Arial', 'size' => 10],
                'alignment' => $this->dataAlignment(),
                'borders'   => $this->allBorders(),
            ]);

            $row++;
            $number++;
        }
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

        $sheet->getPageSetup()->setRowsToRepeatAtTopByStartAndEnd(1, 9);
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

    private function dataAlignment(): array
    {
        return [
            'horizontal' => Alignment::HORIZONTAL_LEFT,
            'vertical'   => Alignment::VERTICAL_TOP,
            'wrapText'   => true,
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
