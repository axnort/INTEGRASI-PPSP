<?php

namespace App\Exports;

use App\Models\Kurikulum\Karyawan;
use App\Models\Kurikulum\MstKriteriaKetuntasan;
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

class KriteriaKetuntasanExport implements WithEvents, WithDrawings
{
    private const HEADER_ROW = 13;
    private const DATA_START_ROW = 14;

    public function __construct(
        private readonly ?string $keyword = null,
        private readonly ?int $idAtp = null,
        private readonly ?string $intervalNilai = null,
        private readonly array $guruMapelIds = [],
        private readonly ?string $mapelName = null,
        private readonly ?string $guruName = null,
        private readonly ?string $kelasName = null,
        private readonly ?string $faseName = null,
        private readonly ?string $kurikulumName = null,
        private readonly ?string $tahunAjaran = null,
        private readonly ?string $semesterName = null,
        private readonly ?string $qrKsPath = null,
        private readonly ?string $kepalaSekolahName = null,
        private readonly ?string $nipKepalaSekolah = null,
        private readonly ?string $qrGuruPath = null,
        private readonly ?string $nipGuru = null,
        private readonly ?string $tanggalCetak = null
    ) {
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event) {
                $sheet = $event->sheet->getDelegate();
                $rows = $this->getRows();
                $headmaster = $this->resolveHeadmaster();
                $meta = $this->buildMeta();

                $sheet->setTitle('KKTP');
                $sheet->getDefaultRowDimension()->setRowHeight(20);

                $sheet->getColumnDimension('A')->setWidth(8);
                $sheet->getColumnDimension('B')->setWidth(24);
                $sheet->getColumnDimension('C')->setWidth(38);
                $sheet->getColumnDimension('D')->setWidth(38);
                $sheet->getColumnDimension('E')->setWidth(42);
                $sheet->getColumnDimension('F')->setWidth(18);
                $sheet->getColumnDimension('G')->setWidth(44);

                $sheet->mergeCells('B1:G1');
                $sheet->mergeCells('B2:G2');
                $sheet->mergeCells('A7:G7');

                $this->setString($sheet, 'B1', '');
                $this->setString($sheet, 'B2', '');
                $this->setString($sheet, 'A7', 'KRITERIA KETERCAPAIAN TUJUAN PEMBELAJARAN (KKTP)');

                $sheet->getStyle('B1:G1')->applyFromArray([
                    'font' => ['name' => 'Arial', 'bold' => true, 'size' => 14],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getStyle('B2:G2')->applyFromArray([
                    'font' => ['name' => 'Arial', 'size' => 10],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                ]);
                $sheet->getStyle('A7:G7')->applyFromArray([
                    'font' => ['name' => 'Arial', 'bold' => true, 'size' => 12],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                ]);

                $metaRows = [
                    8 => 'Nama Penyusun : ' . $meta['guru'],
                    9 => 'Mata Pelajaran : ' . $meta['mapel'],
                    10 => 'Fase / Kelas : ' . trim($meta['fase'] . ' / ' . $meta['kelas']),
                    11 => 'Kurikulum / TA / Semester : ' . trim($meta['kurikulum'] . ' / ' . $meta['ta'] . ' / ' . $meta['semester']),
                ];
                foreach ($metaRows as $rowNo => $content) {
                    $this->setString($sheet, "A{$rowNo}", $content);
                    $sheet->mergeCells("A{$rowNo}:G{$rowNo}");
                }
                $sheet->getStyle('A8:G11')->applyFromArray([
                    'font' => ['name' => 'Arial', 'size' => 10],
                    'alignment' => [
                        'horizontal' => Alignment::HORIZONTAL_LEFT,
                        'vertical' => Alignment::VERTICAL_CENTER,
                    ],
                ]);

                $headers = [
                    'A' . self::HEADER_ROW => 'NO',
                    'B' . self::HEADER_ROW => 'ELEMEN',
                    'C' . self::HEADER_ROW => 'CAPAIAN PEMBELAJARAN',
                    'D' . self::HEADER_ROW => 'TUJUAN PEMBELAJARAN',
                    'E' . self::HEADER_ROW => 'ALUR TUJUAN PEMBELAJARAN',
                    'F' . self::HEADER_ROW => 'INTERVAL NILAI',
                    'G' . self::HEADER_ROW => 'DESKRIPSI KKTP',
                ];
                foreach ($headers as $cell => $label) {
                    $this->setString($sheet, $cell, $label);
                }
                $sheet->getStyle('A' . self::HEADER_ROW . ':G' . self::HEADER_ROW)->applyFromArray([
                    'font' => ['name' => 'Arial', 'bold' => true, 'size' => 10],
                    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['argb' => 'FFE9F3FF']],
                    'alignment' => [
                        'horizontal' => Alignment::HORIZONTAL_CENTER,
                        'vertical' => Alignment::VERTICAL_CENTER,
                        'wrapText' => true,
                    ],
                    'borders' => $this->allBorders(),
                ]);
                $sheet->getRowDimension(self::HEADER_ROW)->setRowHeight(24);

                $rowNo = self::DATA_START_ROW;
                foreach ($rows as $index => $item) {
                    $this->setString($sheet, "A{$rowNo}", (string) ($index + 1));
                    $this->setString($sheet, "B{$rowNo}", (string) ($item->atp?->tujuanPembelajaran?->capaianPembelajaran?->ELEMEN_CAP_PEMB ?? '-'));
                    $this->setString($sheet, "C{$rowNo}", (string) ($item->atp?->tujuanPembelajaran?->capaianPembelajaran?->DESKRIPSI_CAP_PEMB ?? '-'));
                    $this->setString($sheet, "D{$rowNo}", (string) ($item->atp?->tujuanPembelajaran?->DESKRIPSI_TUJUAN_PEMB ?? '-'));
                    $this->setString($sheet, "E{$rowNo}", (string) ($item->atp?->DESKRIPSI_ATP ?? '-'));
                    $this->setString($sheet, "F{$rowNo}", (string) ($item->INTERVAL_NILAI ?? '-'));
                    $this->setString($sheet, "G{$rowNo}", (string) ($item->DESKRIPSI_INTERVAL ?? '-'));

                    $sheet->getStyle("A{$rowNo}:G{$rowNo}")->applyFromArray([
                        'font' => ['name' => 'Arial', 'size' => 10],
                        'alignment' => ['vertical' => Alignment::VERTICAL_TOP, 'wrapText' => true],
                        'borders' => $this->allBorders(),
                    ]);
                    $sheet->getStyle("A{$rowNo}:B{$rowNo}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_CENTER);
                    $sheet->getStyle("C{$rowNo}:G{$rowNo}")->getAlignment()->setHorizontal(Alignment::HORIZONTAL_LEFT);
                    $sheet->getRowDimension($rowNo)->setRowHeight(48);
                    $rowNo++;
                }

                if ($rows->isEmpty()) {
                    $this->setString($sheet, 'A' . self::DATA_START_ROW, 'Tidak ada data KKTP');
                    $sheet->mergeCells('A' . self::DATA_START_ROW . ':G' . self::DATA_START_ROW);
                    $sheet->getStyle('A' . self::DATA_START_ROW . ':G' . self::DATA_START_ROW)->applyFromArray([
                        'font' => ['name' => 'Arial', 'italic' => true, 'size' => 10],
                        'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                        'borders' => $this->allBorders(),
                    ]);
                    $rowNo = self::DATA_START_ROW + 1;
                }

                $signRow = $rowNo + 2;
                
                // Left Signature (Kepala Sekolah)
                $this->setString($sheet, "B{$signRow}", 'Mengetahui,');
                $this->setString($sheet, "B" . ($signRow + 1), 'Kepala Sekolah');
                
                // Right Signature (Guru)
                $this->setString($sheet, "F{$signRow}", 'Yogyakarta, ' . ($this->tanggalCetak ?? now()->translatedFormat('d F Y')));
                $this->setString($sheet, "F" . ($signRow + 1), 'Guru Mata Pelajaran');

                $sheet->getRowDimension($signRow + 2)->setRowHeight(80);

                $this->setString($sheet, "B" . ($signRow + 3), $this->kepalaSekolahName ?? $headmaster['name']);
                $this->setString($sheet, "F" . ($signRow + 3), $this->guruName ?? $meta['guru']);
                $sheet->getStyle("B" . ($signRow + 3) . ":G" . ($signRow + 3))->getFont()->setBold(true);

                $this->setString($sheet, "B" . ($signRow + 4), 'NIP. ' . ($this->nipKepalaSekolah ?? $headmaster['niy']));
                $this->setString($sheet, "F" . ($signRow + 4), 'NIP. ' . ($this->nipGuru ?? '-'));

                for ($i = 0; $i <= 4; $i++) {
                    $sheet->mergeCells("B" . ($signRow + $i) . ":C" . ($signRow + $i));
                    $sheet->mergeCells("F" . ($signRow + $i) . ":G" . ($signRow + $i));
                }

                $sheet->getStyle("B{$signRow}:G" . ($signRow + 4))->applyFromArray([
                    'font' => ['name' => 'Arial', 'size' => 10],
                    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
                ]);

                // QR Codes
                if ($this->qrKsPath && file_exists($this->qrKsPath)) {
                    $qrKs = new \PhpOffice\PhpSpreadsheet\Worksheet\Drawing();
                    $qrKs->setName('QR KS');
                    $qrKs->setPath($this->qrKsPath);
                    $qrKs->setHeight(80);
                    $qrKs->setCoordinates("B" . ($signRow + 2));
                    $qrKs->setOffsetX(177); // Centered in B+C (Width 62 units ~ 434px)
                    $qrKs->setOffsetY(5);
                    $qrKs->setWorksheet($sheet);
                }

                if ($this->qrGuruPath && file_exists($this->qrGuruPath)) {
                    $qrGuru = new \PhpOffice\PhpSpreadsheet\Worksheet\Drawing();
                    $qrGuru->setName('QR Guru');
                    $qrGuru->setPath($this->qrGuruPath);
                    $qrGuru->setHeight(80);
                    $qrGuru->setCoordinates("F" . ($signRow + 2));
                    $qrGuru->setOffsetX(177); // Centered in F+G (Width 62 units ~ 434px)
                    $qrGuru->setOffsetY(5);
                    $qrGuru->setWorksheet($sheet);
                }

                $lastBorderRow = max($rowNo - 1, self::DATA_START_ROW);
                $sheet->getStyle('A' . self::HEADER_ROW . ':G' . $lastBorderRow)->applyFromArray([
                    'borders' => $this->allBorders(),
                ]);

                $sheet->getPageSetup()
                    ->setOrientation(PageSetup::ORIENTATION_LANDSCAPE)
                    ->setPaperSize(PageSetup::PAPERSIZE_A4)
                    ->setFitToPage(true)
                    ->setFitToWidth(1)
                    ->setFitToHeight(0);
                $sheet->getPageSetup()->setRowsToRepeatAtTopByStartAndEnd(1, self::HEADER_ROW);
                $sheet->getPageMargins()
                    ->setTop(0.5)
                    ->setBottom(0.5)
                    ->setLeft(0.4)
                    ->setRight(0.4);
            },
        ];
    }

    public function drawings()
    {
        $logoPath = public_path('images/kop.png');
        if (!file_exists($logoPath)) {
            return [];
        }

        $drawing = new Drawing();
        $drawing->setName('Kop Surat');
        $drawing->setDescription('Kop Surat');
        $drawing->setPath($logoPath);
        $drawing->setHeight(105);
        $drawing->setCoordinates('A1');
        $drawing->setOffsetX(5);
        $drawing->setOffsetY(5);

        return [$drawing];
    }

    private function getRows(): Collection
    {
        return MstKriteriaKetuntasan::with(['atp.tujuanPembelajaran.capaianPembelajaran', 'atp.guru.mapel.tingkat', 'atp.guru.mapel.kurikulum', 'atp.guru.karyawan', 'moduls'])
            ->where('IS_DELETE', 0)
            ->when(!empty($this->guruMapelIds), function ($builder) {
                $builder->whereHas('atp', function ($atpQuery) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $this->guruMapelIds);
                });
            })
            ->when(!empty($this->idAtp), fn ($builder) => $builder->where('ID_ATP', $this->idAtp))
            ->when(!empty($this->intervalNilai), fn ($builder) => $builder->where('INTERVAL_NILAI', 'like', '%' . $this->intervalNilai . '%'))
            ->when(!empty($this->keyword), function ($builder) {
                $builder->where(function ($nested) {
                    $nested->where('INTERVAL_NILAI', 'like', '%' . $this->keyword . '%')
                        ->orWhere('DESKRIPSI_INTERVAL', 'like', '%' . $this->keyword . '%')
                        ->orWhereHas('atp.guru.mapel', function ($mapelQuery) {
                            $mapelQuery->where('KODE_MAPEL', 'like', '%' . $this->keyword . '%')
                                ->orWhere('NAMA_MAPEL', 'like', '%' . $this->keyword . '%');
                        });
                });
            })
            ->orderBy('ID_ATP', 'asc')
            ->orderBy('INTERVAL_NILAI', 'asc')
            ->orderBy('ID_KKTP', 'asc')
            ->get();
    }

    private function resolveHeadmaster(): array
    {
        $kepsek = Karyawan::where('JABATAN_FUNGSIONAL', 'Kepsek')
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->first();

        return [
            'name' => $kepsek?->NAMA_LENGKAP_GELAR ?: ($kepsek?->NAMA_KARYAWAN ?? '-'),
            'niy' => $kepsek?->NIK_KARYAWAN ?: ($kepsek?->NIP_KARYAWAN ?? '-'),
        ];
    }

    private function buildMeta(): array
    {
        return [
            'mapel' => $this->mapelName ?: '-',
            'guru' => $this->guruName ?: '-',
            'kelas' => $this->kelasName ?: '-',
            'fase' => $this->faseName ?: '-',
            'kurikulum' => $this->kurikulumName ?: '-',
            'ta' => $this->tahunAjaran ?: '-',
            'semester' => $this->semesterName ?: '-',
        ];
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

    private function setString($sheet, string $cell, mixed $value): void
    {
        $sheet->setCellValueExplicit($cell, $this->sanitizeExcelString($value), DataType::TYPE_STRING);
    }

    private function sanitizeExcelString(mixed $value): string
    {
        $string = (string) ($value ?? '');
        return preg_replace('/[^\x09\x0A\x0D\x20-\x{D7FF}\x{E000}-\x{FFFD}]/u', '', $string) ?? '';
    }
}
