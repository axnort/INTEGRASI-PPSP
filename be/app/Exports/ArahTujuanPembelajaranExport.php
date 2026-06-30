<?php

namespace App\Exports;

use App\Models\Kurikulum\MstArahTujuanPembelajaran;
use Illuminate\Support\Collection;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Worksheet\PageSetup;

class ArahTujuanPembelajaranExport implements WithEvents
{
    private const DATA_START_ROW = 10;
    private const HEADER_BG_COLOR = '4472C4';
    private const HEADER_FONT_COLOR = 'FFFFFF';

    public function __construct(private readonly array $idGuruMapel = [])
    {
    }

    protected function getData(): Collection
    {
        return MstArahTujuanPembelajaran::with('tujuanPembelajaran.capaianPembelajaran')
            ->where('IS_DELETE', 0)
            ->when(!empty($this->idGuruMapel), fn ($query) => $query->whereIn('ID_GURU_MAPEL', $this->idGuruMapel))
            ->orderBy('ID_GURU_MAPEL')
            ->orderBy('ID_ATP')
            ->get();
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
                $info = $this->schoolInfo();

                $sheet->setTitle('Alur Tujuan Pembelajaran');

                $sheet->getColumnDimension('A')->setWidth(18);
                $sheet->getColumnDimension('B')->setWidth(35);
                $sheet->getColumnDimension('C')->setWidth(35);
                $sheet->getColumnDimension('D')->setWidth(45);

                $logoPath = public_path('images/kop.png');
                if (file_exists($logoPath)) {
                    $logo = new \PhpOffice\PhpSpreadsheet\Worksheet\Drawing();
                    $logo->setName('Kop Surat');
                    $logo->setDescription('Kop Surat');
                    $logo->setPath($logoPath);
                    $logo->setWidth(720);
                    $logo->setCoordinates('A1');
                    $logo->setOffsetX(5);
                    $logo->setOffsetY(5);
                    $logo->setWorksheet($sheet);
                }
                $this->writeSchoolHeader($sheet, $info);
                $this->writeTableHeader($sheet);
                $this->writeDataRows($sheet, $data);
                $this->setupPrint($sheet);
            },
        ];
    }

    private function writeSchoolHeader($sheet, array $info): void
    {
        $rows = [
            1 => ['', false, 11, 18],
            2 => ['', false, 11, 18],
            3 => ['', false, 11, 18],
            4 => ['', false, 11, 18],
            5 => ['', false, 11, 18],
            6 => ['', false, 11, 18],
            7 => ['', false, 11, 8],
            8 => ['ALUR TUJUAN PEMBELAJARAN', true, 13, 20],
        ];

        foreach ($rows as $row => [$value, $bold, $size, $height]) {
            $sheet->mergeCells("A{$row}:D{$row}");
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
    }

    private function writeTableHeader($sheet): void
    {
        $headers = [
            'A9' => 'ELEMEN',
            'B9' => 'CAPAIAN PEMBELAJARAN',
            'C9' => 'TUJUAN PEMBELAJARAN',
            'D9' => 'ALUR TUJUAN PEMBELAJARAN',
        ];

        $sheet->getRowDimension(9)->setRowHeight(22);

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

        foreach ($data as $item) {
            $sheet->getRowDimension($row)->setRowHeight(60);

            $elemen = $item->tujuanPembelajaran?->capaianPembelajaran?->ELEMEN_CAP_PEMB ?? '-';
            $capaian = $item->tujuanPembelajaran?->capaianPembelajaran?->DESKRIPSI_CAP_PEMB ?? '-';
            $tujuan = $item->tujuanPembelajaran?->DESKRIPSI_TUJUAN_PEMB ?? '-';
            $alur = $item->DESKRIPSI_ATP ?? '-';

            $this->setCellString($sheet, "A{$row}", $elemen);
            $sheet->getStyle("A{$row}")->applyFromArray([
                'font' => ['name' => 'Arial', 'bold' => true, 'size' => 10],
                'alignment' => $this->dataAlignment(),
                'borders' => $this->allBorders(),
            ]);

            $this->setCellString($sheet, "B{$row}", $capaian);
            $sheet->getStyle("B{$row}")->applyFromArray([
                'font' => ['name' => 'Arial', 'size' => 10],
                'alignment' => $this->dataAlignment(),
                'borders' => $this->allBorders(),
            ]);

            $this->setCellString($sheet, "C{$row}", $tujuan);
            $sheet->getStyle("C{$row}")->applyFromArray([
                'font' => ['name' => 'Arial', 'size' => 10],
                'alignment' => $this->dataAlignment(),
                'borders' => $this->allBorders(),
            ]);

            $this->setCellString($sheet, "D{$row}", $alur);
            $sheet->getStyle("D{$row}")->applyFromArray([
                'font' => ['name' => 'Arial', 'size' => 10],
                'alignment' => $this->dataAlignment(),
                'borders' => $this->allBorders(),
            ]);

            $row++;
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
                'color' => ['argb' => 'FF000000'],
            ],
        ];
    }

    private function dataAlignment(): array
    {
        return [
            'horizontal' => Alignment::HORIZONTAL_LEFT,
            'vertical' => Alignment::VERTICAL_TOP,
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
