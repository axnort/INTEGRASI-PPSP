<?php

namespace App\Exports;

use App\Models\Kurikulum\MstKurikulum;
use App\Models\Kurikulum\MstTingkat;
use Illuminate\Contracts\View\View;
use Maatwebsite\Excel\Concerns\FromView;
use Maatwebsite\Excel\Concerns\WithEvents;
use Maatwebsite\Excel\Events\AfterSheet;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Worksheet\Drawing;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\File;

class KurikulumExport implements FromView, WithEvents
{
    public function __construct(
        private ?int $idKurikulum = null,
        private ?string $statusKurikulum = null,
        private ?string $qrCodePath = null,
        private ?string $kepalaSekolahName = null,
        private ?string $nipKepalaSekolah = null,
        private ?string $tanggalCetak = null
    ) {}

    public function view(): View
    {
        $levels = MstTingkat::query()
            ->whereIn('ID_TINGKAT', [1, 2, 3])
            ->orderBy('ID_TINGKAT')
            ->get();

        $query = MstKurikulum::with([
            'mapel.tingkat',
            'mapel.programKeahlian',
            'mapel.konsentrasiKeahlian',
        ])->withCount([
            'mapel as jumlah_mapel',
            'programKeahlian as jumlah_program_keahlian',
        ])->where('IS_DELETE', 0);

        if ($this->idKurikulum) {
            $query->where('ID_KURIKULUM', $this->idKurikulum);
        }

        if (!empty($this->statusKurikulum)) {
            $query->where('STATUS_KURIKULUM', $this->statusKurikulum);
        }

        $rows = $query
            ->orderBy('STATUS_KURIKULUM', 'asc')
            ->orderBy('ID_KURIKULUM', 'desc')
            ->get();

        $detailMode = $this->idKurikulum !== null;
        $detail = null;

        if ($detailMode) {
            $kurikulum = $rows->first();

            $mapelRows = $kurikulum?->mapel
                ?->sortBy(function ($mapel) {
                    return sprintf(
                        '%03d|%s|%s|%s',
                        (int) ($mapel->ID_TINGKAT ?? 999),
                        $this->normalizeCategory($mapel->KATEGORI_KEJURUAN),
                        (string) ($mapel->NAMA_MAPEL ?? ''),
                        (string) (optional($mapel->tahunAjaran)->SEMESTER ?? '')
                    );
                }) ?? collect();

            $sections = $mapelRows
                ->groupBy(function ($mapel) {
                    $program = optional($mapel->programKeahlian)->NAMA_PROG_KEAHLIAN ?? '-';
                    $konsentrasi = optional($mapel->konsentrasiKeahlian)->NAMA_KONSENTRASI_KEAHLIAN ?? '-';

                    return $program . '||' . $konsentrasi;
                })
                ->map(function ($items) use ($levels) {
                    $first = $items->first();

                    $categories = $items
                        ->groupBy(fn($item) => $this->normalizeCategory($item->KATEGORI_KEJURUAN))
                        ->sortBy(fn($_items, $categoryName) => $this->categorySortOrder($categoryName))
                        ->map(function ($categoryItems, $categoryName) use ($levels) {
                            $groupedRows = $categoryItems
                                ->groupBy(function ($mapel) {
                                    return implode('||', [
                                        (int) ($mapel->ID_TINGKAT ?? 0),
                                        trim((string) ($mapel->NAMA_MAPEL ?? '')),
                                    ]);
                                })
                                ->map(function ($subjectItems) use ($levels) {
                                    $firstSubject = $subjectItems->first();
                                    $cells = [];

                                    foreach ($levels as $level) {
                                        $cells[$level->ID_TINGKAT] = [
                                            1 => '',
                                            2 => '',
                                        ];
                                    }

                                    foreach ($subjectItems as $mapel) {
                                        $tingkatId = (int) ($mapel->ID_TINGKAT ?? 0);
                                        $semester = $this->semesterIndex(optional($mapel->tahunAjaran)->SEMESTER);

                                        if (!isset($cells[$tingkatId]) || !isset($cells[$tingkatId][$semester])) {
                                            continue;
                                        }

                                        $currentValue = (float) ($cells[$tingkatId][$semester] ?: 0);
                                        $cells[$tingkatId][$semester] = $currentValue + (float) $mapel->JP;
                                    }

                                    return [
                                        'id_tingkat' => (int) ($firstSubject->ID_TINGKAT ?? 0),
                                        'nama_mapel' => $firstSubject->NAMA_MAPEL ?? '-',
                                        'cells' => $cells,
                                    ];
                                })
                                ->sortBy(function ($row) {
                                    return sprintf(
                                        '%03d|%s',
                                        (int) ($row['id_tingkat'] ?? 0),
                                        (string) ($row['nama_mapel'] ?? '')
                                    );
                                })
                                ->values();

                            $rows = $groupedRows
                                ->values()
                                ->map(function ($row, $index) {
                                    $row['no'] = $index + 1;
                                    return $row;
                                });

                            $totals = [];

                            foreach ($levels as $level) {
                                $totals[$level->ID_TINGKAT] = [
                                    1 => 0,
                                    2 => 0,
                                ];
                            }

                            foreach ($rows as $row) {
                                foreach ($levels as $level) {
                                    $levelId = $level->ID_TINGKAT;
                                    $totals[$levelId][1] += (float) ($row['cells'][$levelId][1] ?? 0);
                                    $totals[$levelId][2] += (float) ($row['cells'][$levelId][2] ?? 0);
                                }
                            }

                            return [
                                'code' => $this->categoryCode($categoryName),
                                'name' => $this->categoryLabel($categoryName),
                                'subtotal_label' => match ($categoryName) {
                                    'Umum' => 'Jumlah A',
                                    'Kejuruan' => 'Jumlah B',
                                    default => 'Jumlah',
                                },
                                'rows' => $rows,
                                'totals' => $totals,
                            ];
                        })
                        ->values();

                    $grandTotals = [];

                    foreach ($levels as $level) {
                        $grandTotals[$level->ID_TINGKAT] = [
                            1 => 0,
                            2 => 0,
                        ];

                        foreach ($categories as $category) {
                            $grandTotals[$level->ID_TINGKAT][1] += (float) ($category['totals'][$level->ID_TINGKAT][1] ?? 0);
                            $grandTotals[$level->ID_TINGKAT][2] += (float) ($category['totals'][$level->ID_TINGKAT][2] ?? 0);
                        }
                    }

                    return [
                        'program' => optional($first->programKeahlian)->NAMA_PROG_KEAHLIAN ?? '-',
                        'konsentrasi' => optional($first->konsentrasiKeahlian)->NAMA_KONSENTRASI_KEAHLIAN ?? '-',
                        'levels' => $levels,
                        'categories' => $categories,
                        'grand_totals' => $grandTotals,
                    ];
                })
                ->values();

            $detail = [
                'kurikulum' => $kurikulum,
                'levels' => $levels,
                'sections' => $sections,
            ];
        }


        return view('exports.kurikulum.kurikulum', [
            'rows' => $rows,
            'detailMode' => $detailMode,
            'detail' => $detail,
            'statusFilter' => $this->statusKurikulum,
            'generatedAt' => now(),
            'kepalaSekolahName' => $this->kepalaSekolahName,
            'nipKepalaSekolah' => $this->nipKepalaSekolah,
            'tanggalCetak' => $this->tanggalCetak,
        ]);
    }

    private function normalizeCategory(?string $category): string
    {
        return match (strtolower(trim((string) $category))) {
            'umum' => 'Umum',
            'kejuruan', 'penjurusan' => 'Kejuruan',
            default => trim((string) $category) !== '' ? trim((string) $category) : 'Lainnya',
        };
    }

    private function categoryCode(string $category): string
    {
        return match ($category) {
            'Umum' => 'A',
            'Kejuruan' => 'B',
            default => strtoupper(substr($category, 0, 1)),
        };
    }

    private function categoryLabel(string $category): string
    {
        return match ($category) {
            'Umum' => 'UMUM',
            'Kejuruan' => 'KEJURUAN',
            default => strtoupper($category),
        };
    }

    private function categorySortOrder(string $category): int
    {
        return match ($category) {
            'Umum' => 1,
            'Kejuruan' => 2,
            default => 99,
        };
    }

    private function semesterIndex(?string $semester): int
    {
        return str_contains(strtolower((string) $semester), 'genap') ? 2 : 1;
    }

    public function registerEvents(): array
    {
        return [
            AfterSheet::class => function (AfterSheet $event): void {
                $sheet = $event->sheet->getDelegate();
                $highestRow = $sheet->getHighestRow();
                $highestColumn = $sheet->getHighestColumn();

                $sheet->getDefaultRowDimension()->setRowHeight(18);
                $sheet->getDefaultColumnDimension()->setWidth(12);

                $sheet->getColumnDimension('A')->setWidth(5);
                $sheet->getColumnDimension('B')->setWidth(36);

                foreach (range('C', $highestColumn) as $column) {
                    $sheet->getColumnDimension($column)->setWidth(6);
                }

                $sheet->getStyle("A1:{$highestColumn}{$highestRow}")->applyFromArray([
                    'font' => [
                        'name' => 'Arial',
                        'size' => 9,
                    ],
                    'alignment' => [
                        'vertical' => Alignment::VERTICAL_CENTER,
                        'horizontal' => Alignment::HORIZONTAL_CENTER,
                        'wrapText' => true,
                    ],
                    'borders' => [
                        'allBorders' => [
                            'borderStyle' => Border::BORDER_THIN,
                            'color' => ['argb' => 'FFBFBFBF'],
                        ],
                    ],
                ]);

                $sheet->getStyle("B1:B{$highestRow}")->applyFromArray([
                    'alignment' => [
                        'horizontal' => Alignment::HORIZONTAL_LEFT,
                        'vertical' => Alignment::VERTICAL_CENTER,
                    ],
                ]);

                // Insert kop image
                $logoPath = public_path('images/kop.png');
                if (file_exists($logoPath)) {
                    $logo = new Drawing();
                    $logo->setName('Kop Surat');
                    $logo->setDescription('Kop Surat');
                    $logo->setPath($logoPath);
                    $logo->setWidth(820);
                    $logo->setCoordinates('A1');
                    $logo->setOffsetX(5);
                    $logo->setOffsetY(5);
                    $logo->setWorksheet($sheet);
                }

                // Generate QR Code via external API (no Imagick needed)
                $qrPath = $this->qrCodePath;
                $tempQrPath = null;

                if (!$qrPath || !file_exists($qrPath)) {
                    $qrContent = sprintf(
                        'Nama: %s | NIP: %s | Tgl Cetak: %s',
                        $this->kepalaSekolahName ?? 'Kepala Sekolah',
                        $this->nipKepalaSekolah ?? '-',
                        $this->tanggalCetak ?? now()->format('d-m-Y')
                    );

                    $tempQrPath = sys_get_temp_dir() . '/kurikulum_qr_' . uniqid() . '.png';

                    try {
                        $qr = new \Endroid\QrCode\QrCode($qrContent);
                        $writer = new \Endroid\QrCode\Writer\PngWriter();
                        $res = $writer->write($qr);
                        $res->saveToFile($tempQrPath);
                        $qrPath = $tempQrPath;
                    } catch (\Exception $e) {
                        $qrPath = null;
                    }
                }

                // Insert QR Code Signature
                if ($qrPath && file_exists($qrPath)) {
                    $colIndex = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::columnIndexFromString($highestColumn);
                    $qrColIndex = max(1, $colIndex - 3);
                    $qrCol = \PhpOffice\PhpSpreadsheet\Cell\Coordinate::stringFromColumnIndex($qrColIndex);

                    $qrRow = $highestRow - 2;

                    $qr = new Drawing();
                    $qr->setName('QR Code');
                    $qr->setDescription('Digital Signature');
                    $qr->setPath($qrPath);
                    $qr->setHeight(80);
                    $qr->setCoordinates($qrCol . $qrRow);
                    $qr->setOffsetX(44);
                    $qr->setOffsetY(10);
                    $qr->setWorksheet($sheet);
                }

                // Clean up temporary QR file
                if ($tempQrPath && file_exists($tempQrPath)) {
                    @unlink($tempQrPath);
                }

                // Remove borders and wrap text from signature block
                $sigStartRow = max(1, $highestRow - 4);
                $sheet->getStyle("A{$sigStartRow}:{$highestColumn}{$highestRow}")->applyFromArray([
                    'alignment' => [
                        'wrapText' => false,
                    ],
                    'borders' => [
                        'allBorders' => [
                            'borderStyle' => Border::BORDER_NONE,
                        ],
                    ],
                ]);
            },
        ];
    }
}


// if ($detailMode) {
        //     $kurikulum = $rows->first();
        //     $mapelRows = $kurikulum?->mapel ?? collect();

        //     $sections = $mapelRows
        //         ->groupBy(function ($mapel) {
        //             $program = optional($mapel->programKeahlian)->NAMA_PROG_KEAHLIAN ?? '-';
        //             $konsentrasi = optional($mapel->konsentrasiKeahlian)->NAMA_KONSENTRASI_KEAHLIAN ?? '-';

        //             return $program . '||' . $konsentrasi;
        //         })
        //         ->map(function ($items) {
        //             $first = $items->first();
        //             $levels = $items->pluck('tingkat')
        //                 ->filter()
        //                 ->unique('ID_TINGKAT')
        //                 ->sortBy('ID_TINGKAT')
        //                 ->values();

        //             $categoryOrder = [
        //                 'Umum' => 0,
        //                 'Penjurusan' => 1,
        //             ];

        //             $categories = $items
        //                 ->groupBy(fn ($mapel) => $mapel->KATEGORI_KEJURUAN ?: 'Lainnya')
        //                 ->sortBy(fn ($_, $key) => $categoryOrder[$key] ?? 99)
        //                 ->map(function ($categoryItems, $categoryName) use ($levels) {
        //                     $rows = [];
        //                     $totals = [];

        //                     foreach ($levels as $level) {
        //                         $totals[$level->ID_TINGKAT] = [1 => 0, 2 => 0];
        //                     }

        //                     foreach ($categoryItems as $index => $mapel) {
        //                         $semesterValue = stripos((string) optional($mapel->tahunAjaran)->SEMESTER, 'genap') !== false ? 2 : 1;
        //                         $tingkatId = $mapel->ID_TINGKAT;

        //                         $cells = [];
        //                         foreach ($levels as $level) {
        //                             $cells[$level->ID_TINGKAT] = [1 => '', 2 => ''];
        //                         }

        //                         if ($tingkatId !== null) {
        //                             $cells[$tingkatId][$semesterValue] = $mapel->JP;
        //                             $totals[$tingkatId][$semesterValue] += (float) $mapel->JP;
        //                         }

        //                         $rows[] = [
        //                             'no' => $index + 1,
        //                             'nama_mapel' => $mapel->NAMA_MAPEL,
        //                             'cells' => $cells,
        //                         ];
        //                     }

        //                     return [
        //                         'label' => match ($categoryName) {
        //                             'Umum' => 'A. UMUM',
        //                             'Penjurusan' => 'B. KEJURUAN',
        //                             default => strtoupper($categoryName),
        //                         },
        //                         'subtotal_label' => match ($categoryName) {
        //                             'Umum' => 'Jumlah A',
        //                             'Penjurusan' => 'Jumlah B',
        //                             default => 'Jumlah',
        //                         },
        //                         'rows' => $rows,
        //                         'totals' => $totals,
        //                     ];
        //                 })
        //                 ->values();

        //             return [
        //                 'program' => optional($first->programKeahlian)->NAMA_PROG_KEAHLIAN ?? '-',
        //                 'konsentrasi' => optional($first->konsentrasiKeahlian)->NAMA_KONSENTRASI_KEAHLIAN ?? '-',
        //                 'levels' => $levels,
        //                 'categories' => $categories,
        //             ];
        //         })
        //         ->values();

        //     $detail = [
        //         'kurikulum' => $kurikulum,
        //         'sections' => $sections,
        //     ];
        // }
