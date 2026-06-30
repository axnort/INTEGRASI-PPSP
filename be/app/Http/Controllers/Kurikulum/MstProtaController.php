<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Exports\ProtaProgramTahunanPdf;
use App\Http\Requests\Kurikulum\StoreMstProtaRequest;
use App\Http\Requests\Kurikulum\UpdateMstProtaRequest;
use App\Http\Requests\Kurikulum\VerifyMstProtaRequest;
use App\Http\Resources\Kurikulum\MstProtaResource;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;
use App\Models\Kurikulum\Karyawan;
use App\Models\Kurikulum\MstProta;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class MstProtaController extends Controller
{
    public function index(Request $request)
    {
        $query = MstProta::with(['atp.guru.karyawan', 'atp.guru.mapel.kurikulum', 'atp.guru.mapel.tingkat', 'atp.guru.mapel.tahunAjaran'])
            ->where('IS_DELETE', 0);
        $hasAccess = true;
        $allRecords = $request->boolean('all_records');

        if ($request->filled('ID_GURU_MAPEL')) {
            $query->whereHas('atp', function ($atpQuery) use ($request) {
                $atpQuery->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = $this->parseKodeMapelList($request->KODE_MAPEL_LIST);
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $query->whereHas('atp', function ($atpQuery) use ($allRecords, $guruMapel, $kodeMapelList, $request) {
                if (! $allRecords) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
                $atpQuery->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                    $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                    $this->applyMapelTaFilter($mapelQuery, $request);
                });
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $query->whereHas('atp', function ($atpQuery) use ($allRecords, $guruMapel, $request) {
                if (! $allRecords) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
                $atpQuery->whereHas('guru.mapel', function ($mapelQuery) use ($request) {
                    $mapelQuery->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                    $this->applyMapelTaFilter($mapelQuery, $request);
                });
            });
        } elseif ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $query->whereHas('atp.guru', function ($guruQuery) use ($kodeMapel) {
                $guruQuery->where('KODE_MAPEL', $kodeMapel);
            });
        } elseif (! $allRecords) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL');

            if ($guruMapel->isEmpty()) {
                $hasAccess = false;
            } else {
                $query->whereHas('atp', function ($atpQuery) use ($guruMapel) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                });
            }
        }

        if (! $hasAccess) {
            return response()->json([
                'message' => 'Belum ada Guru Mapel',
                'data' => [],
                'meta' => [
                    'page' => 1,
                    'pages' => 1,
                    'per_page' => $request->integer('per_page', 10),
                    'total' => 0,
                ],
            ], 404);
        }

        if ($request->filled('STATUS_PROTA')) {
            $query->where('STATUS_PROTA', $request->STATUS_PROTA);
        }

        $perPage = $this->normalizePerPage($request->integer('per_page', 10));

        $paginator = $query
            ->orderBy('ALOKASI_TA', 'asc')
            ->orderBy('ID_PROTA', 'desc')
            ->paginate($perPage)
            ->appends($request->query());

        return response()->json([
            'message' => 'Data Prota berhasil diambil',
            'data' => MstProtaResource::collection($paginator->getCollection()),
            'meta' => [
                'page' => $paginator->currentPage(),
                'pages' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ], 200);
    }

    public function search(Request $request)
    {
        $keyword = (string) $request->keyword;
        $query = MstProta::with(['atp.guru.karyawan', 'atp.guru.mapel.kurikulum', 'atp.guru.mapel.tingkat', 'atp.guru.mapel.tahunAjaran'])
            ->where('IS_DELETE', 0);
        $allRecords = $request->boolean('all_records');

        if ($request->filled('ID_GURU_MAPEL')) {
            $query->whereHas('atp', function ($atpQuery) use ($request) {
                $atpQuery->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = $this->parseKodeMapelList($request->KODE_MAPEL_LIST);
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $query->whereHas('atp', function ($atpQuery) use ($allRecords, $guruMapel, $kodeMapelList, $request) {
                if (! $allRecords) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
                $atpQuery->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                    $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                    $this->applyMapelTaFilter($mapelQuery, $request);
                });
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $query->whereHas('atp', function ($atpQuery) use ($allRecords, $guruMapel, $request) {
                if (! $allRecords) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
                $atpQuery->whereHas('guru.mapel', function ($mapelQuery) use ($request) {
                    $mapelQuery->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                    $this->applyMapelTaFilter($mapelQuery, $request);
                });
            });
        } elseif ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $query->whereHas('atp.guru', function ($guruQuery) use ($kodeMapel) {
                $guruQuery->where('KODE_MAPEL', $kodeMapel);
            });
        } elseif (! $allRecords) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL');

            if ($guruMapel->isEmpty()) {
                $query->whereRaw('1 = 0');
            } else {
                $query->whereHas('atp', function ($atpQuery) use ($guruMapel) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                });
            }
        }

        $perPage = $this->normalizePerPage($request->integer('per_page', 10));

        if ($keyword !== '') {
            $query->where(function ($nested) use ($keyword) {
                $nested->where('POKOK_MATERI', 'like', '%' . $keyword . '%');
            });
        }

        if ($request->filled('STATUS_PROTA')) {
            $query->where('STATUS_PROTA', $request->STATUS_PROTA);
        }

        $paginator = $query
            ->orderBy('ALOKASI_TA', 'asc')
            ->orderBy('ID_PROTA', 'asc')
            ->paginate($perPage)
            ->appends($request->query());

        return response()->json([
            'message' => 'Data Prota ditemukan',
            'data' => MstProtaResource::collection($paginator->getCollection()),
            'meta' => [
                'page' => $paginator->currentPage(),
                'pages' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ], 200);
    }

    public function store(StoreMstProtaRequest $request)
    {
        $validated = $request->validated();

        $atp = MstArahTujuanPembelajaran::with('guru.mapel')
            ->where('IS_DELETE', 0)
            ->find($validated['ID_ATP']);

        $namaMapel = $atp?->guru?->mapel?->NAMA_MAPEL;

        if (! $namaMapel) {
            throw ValidationException::withMessages([
                'ID_ATP' => ['ATP yang dipilih belum terhubung ke mata pelajaran.'],
            ]);
        }

        $validated['NAMA_MAPEL'] = $namaMapel;
        $validated['IS_DELETE'] = 0;
        $validated['NIP_VALIDATOR_PROTA'] = $validated['NIP_VALIDATOR_PROTA'] ?? $request->user()?->NIP_KARYAWAN;
        $validated['STATUS_PROTA'] = $validated['STATUS_PROTA'] ?? 'Menunggu Verifikasi';

        $mstProta = MstProta::create($validated);

        $mstProta->load(['atp.guru.karyawan', 'atp.guru.mapel.kurikulum', 'atp.guru.mapel.tingkat']);

        return response()->json([
            'message' => 'Data Prota berhasil ditambahkan',
            'data' => new MstProtaResource($mstProta),
        ], 201);
    }

    public function show(MstProta $mstProta)
    {
        if ((string) $mstProta->IS_DELETE === '1') {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $mstProta->load(['atp.guru.karyawan', 'atp.guru.mapel.kurikulum', 'atp.guru.mapel.tingkat']);

        return response()->json([
            'message' => 'Data Prota berhasil diambil',
            'data' => new MstProtaResource($mstProta),
        ], 200);
    }

    public function update(UpdateMstProtaRequest $request, MstProta $mstProta)
    {
        if ((string) $mstProta->IS_DELETE === '1') {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 400);
        }

        $validated = $request->validated();

        $atpId = $validated['ID_ATP'] ?? $mstProta->ID_ATP;
        $atp = MstArahTujuanPembelajaran::with('guru.mapel')
            ->where('IS_DELETE', 0)
            ->find($atpId);

        $namaMapel = $atp?->guru?->mapel?->NAMA_MAPEL;

        if (! $namaMapel) {
            throw ValidationException::withMessages([
                'ID_ATP' => ['ATP yang dipilih belum terhubung ke mata pelajaran.'],
            ]);
        }

        $validated['NAMA_MAPEL'] = $namaMapel;

        if (! array_key_exists('NIP_VALIDATOR_PROTA', $validated) && $mstProta->NIP_VALIDATOR_PROTA === null) {
            $validated['NIP_VALIDATOR_PROTA'] = $request->user()?->NIP_KARYAWAN;
        }

        if ($validated['STATUS_PROTA'] === 'Revisi') {
            $validated['STATUS_PROTA'] = 'Menunggu Verifikasi';
        }

        $mstProta->fill($validated);
        $mstProta->save();

        $updatedData = $mstProta->fresh()->load([
            'atp.guru.karyawan',
            'atp.guru.mapel.kurikulum',
            'atp.guru.mapel.tingkat',
        ]);

        return response()->json([
            'message' => 'Data Prota berhasil diupdate',
            'data' => new MstProtaResource($updatedData),
        ], 200);
    }

    public function destroy(MstProta $mstProta)
    {
        if ((string) $mstProta->IS_DELETE === '1') {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 200);
        }

        $mstProta->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Data Prota berhasil dihapus',
        ], 200);
    }

    public function exportPdf(Request $request)
    {
        $query = MstProta::with(['atp.guru.karyawan', 'atp.guru.mapel.kurikulum', 'atp.guru.mapel.tingkat'])
            ->where('IS_DELETE', 0);

        $this->applyExportFilters($query, $request);

        $rows = $query
            ->orderBy('ALOKASI_TA', 'asc')
            ->orderBy('ID_PROTA', 'asc')
            ->get();

        if ($rows->isEmpty()) {
            return response()->json([
                'message' => 'Belum ada data Prota untuk diunduh',
            ], 404);
        }

        $hasUnverified = $rows->contains(function ($row){
            return $row->STATUS_PROTA !== 'Terverifikasi';
        });

        if($hasUnverified) {
            return response()->json([
                'message' => 'Semua data Prota harus berstatus Terverifikasi untuk diunduh',
            ], 400);
        }

        $firstRow = $rows->first();
        $mapel = $firstRow?->NAMA_MAPEL ?? $firstRow?->mapel?->NAMA_MAPEL ?? 'Program_Tahunan';
        $tahunAjaran = $firstRow?->ALOKASI_TA ?? now()->format('Y');
        $safeMapel = preg_replace('/[\\\\\\/\\s]+/', '_', (string) $mapel);
        $safeTa = preg_replace('/[\\\\\\/\\s]+/', '-', (string) $tahunAjaran);
        $filename = 'PROTA_' . trim((string) $safeMapel, '_') . '_' . trim((string) $safeTa, '-') . '.pdf';

        $firstAtp = $firstRow?->atp;
        $guru = $firstAtp?->guru;
        $guruName = $guru?->karyawan?->NAMA_KARYAWAN ?? $request->user()?->NAMA_KARYAWAN ?? 'Guru';
        $nipGuru = $guru?->karyawan?->NIP_KARYAWAN ?? $request->user()?->NIP_KARYAWAN ?? '-';

        $kepalaSekolah = Karyawan::query()
            ->where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
            ->orderBy('NAMA_KARYAWAN')
            ->first();

        $kepalaSekolahName = $kepalaSekolah?->NAMA_LENGKAP_GELAR ?? $kepalaSekolah?->NAMA_KARYAWAN ?? 'Kepala Sekolah';
        $nipKepalaSekolah = $kepalaSekolah?->NIP_KARYAWAN ?? '-';

        Carbon::setLocale('id');
        $waktuCetak = Carbon::now('Asia/Jakarta')->format('d-m-Y H:i:s');
        $tanggalCetak = Carbon::now('Asia/Jakarta')->translatedFormat('d F Y');

        [$qrKsBase64, $qrGuruBase64] = $this->generateQrCodes(
            $kepalaSekolahName,
            $nipKepalaSekolah,
            $guruName,
            $nipGuru,
            $waktuCetak
        );

        $html = $this->buildPdfHtml($rows, $kepalaSekolahName, $nipKepalaSekolah, $guruName, $nipGuru, $qrKsBase64, $qrGuruBase64, $tanggalCetak);

        return \Barryvdh\DomPDF\Facade\Pdf::loadHTML($html)
            ->setPaper('a4', 'portrait')
            ->setOption('defaultFont', 'sans-serif')
            ->download($filename);
    }

    private function applyExportFilters(Builder $query, Request $request): void
    {
        if ($request->filled('ID_GURU_MAPEL')) {
            $query->whereHas('atp', function ($atpQuery) use ($request) {
                $atpQuery->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
            return;
        }

        if ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $query->whereHas('atp.guru', function ($guruQuery) use ($kodeMapel) {
                $guruQuery->where('KODE_MAPEL', $kodeMapel);
            });
            return;
        }

        if ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = $this->parseKodeMapelList($request->KODE_MAPEL_LIST);
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            $query->whereHas('atp', function ($atpQuery) use ($guruMapel, $kodeMapelList, $request) {
                $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all())
                    ->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                        $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                        $this->applyMapelTaFilter($mapelQuery, $request);
                    });
            });
            return;
        }

        if ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            $query->whereHas('atp', function ($atpQuery) use ($guruMapel, $request) {
                $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all())
                    ->whereHas('guru.mapel', function ($mapelQuery) use ($request) {
                        $mapelQuery->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                        $this->applyMapelTaFilter($mapelQuery, $request);
                    });
            });
            return;
        }

        $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
        if ($guruMapel->isEmpty()) {
            $query->whereRaw('1 = 0');
            return;
        }

        $query->whereHas('atp', function ($atpQuery) use ($guruMapel) {
            $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
        });
    }

    private function normalizePerPage(int $perPage): int
    {
        $allowedPerPage = [10, 25, 50, 100];

        return in_array($perPage, $allowedPerPage, true) ? $perPage : 10;
    }

    private function parseKodeMapelList(string $kodeMapelList): array
    {
        return collect(explode(',', $kodeMapelList))
            ->map(fn($value) => trim($value))
            ->filter()
            ->unique()
            ->values()
            ->all();
    }

    private function applyMapelTaFilter($query, Request $request): void
    {
        if ($request->filled('ALOKASI_TA')) {
            $ta = (string) $request->ALOKASI_TA;
            $query->whereHas('tahunAjaran', fn($refTaQuery) => $refTaQuery->where('TA', $ta));
        }

        if ($request->filled('SEMESTER')) {
            $semester = (string) $request->SEMESTER;
            $query->whereHas('tahunAjaran', fn($refTaQuery) => $refTaQuery->where('SEMESTER', $semester));
        }
    }

    public function verify(VerifyMstProtaRequest $request, MstProta $mstProta)
    {
        $validated = $request->validated();

        $updateData = [
            'STATUS_PROTA' => $validated['STATUS_PROTA'],
        ];

        $mstProta->update($updateData);
        $mstProta->refresh()->load(['atp.guru.karyawan', 'atp.guru.mapel.kurikulum', 'atp.guru.mapel.tingkat']);

        return response()->json([
            'message' => 'Data Prota berhasil diverifikasi',
            'data' => new MstProtaResource($mstProta)
        ], 200);
    }

    private function generateQrCodes(
        string $kepalaSekolahName,
        string $nipKepalaSekolah,
        string $guruName,
        string $nipGuru,
        string $waktuCetak
    ): array {
        $qrCodeKsContent = "Ditandatangani secara digital oleh:\nNama: {$kepalaSekolahName}\nNIP/NIY: {$nipKepalaSekolah}\nJabatan: Kepala Sekolah\nWaktu Cetak: {$waktuCetak}";
        $qrCodeGuruContent = "Ditandatangani secara digital oleh:\nNama: {$guruName}\nNIP/NIY: {$nipGuru}\nJabatan: Guru Mata Pelajaran\nWaktu Cetak: {$waktuCetak}";

        $qrKsBase64 = null;
        $qrGuruBase64 = null;

        try {
            $qrKs = new \Endroid\QrCode\QrCode($qrCodeKsContent);
            $writerKs = new \Endroid\QrCode\Writer\PngWriter();
            $resKs = $writerKs->write($qrKs);
            $qrKsBase64 = base64_encode($resKs->getString());
        } catch (\Exception $e) {
        }

        try {
            $qrGuru = new \Endroid\QrCode\QrCode($qrCodeGuruContent);
            $writerGuru = new \Endroid\QrCode\Writer\PngWriter();
            $resGuru = $writerGuru->write($qrGuru);
            $qrGuruBase64 = base64_encode($resGuru->getString());
        } catch (\Exception $e) {
        }

        return [$qrKsBase64, $qrGuruBase64];
    }

    private function buildPdfHtml(
        iterable $rows,
        string $kepalaSekolahName,
        string $nipKepalaSekolah,
        string $guruName,
        string $nipGuru,
        ?string $qrKsBase64,
        ?string $qrGuruBase64,
        string $tanggalCetak
    ): string {
        $rowsHtml = '';
        $totalJp = 0;

        foreach ($rows as $row) {
            $totalJp += (int) ($row->ALOKASI_JP ?? 0);
            $rowsHtml .= '<tr>'
                . '<td style="text-align:center;">' . e((string) ($row->ID_PROTA ?? '-')) . '</td>'
                . '<td style="text-align:left;">' . e((string) ($row->atp?->DESKRIPSI_ATP ?? '-')) . '</td>'
                . '<td style="text-align:left;">' . e((string) ($row->NAMA_MAPEL ?? '-')) . '</td>'
                . '<td style="text-align:center;">' . e((string) ($row->ALOKASI_JP ?? '-')) . '</td>'
                . '<td style="text-align:center;">' . e((string) ($row->ALOKASI_TA ?? '-')) . '</td>'
                . '</tr>';
        }

        $kopPath = public_path('images/kop.png');
        $kopImg = file_exists($kopPath) ? "<img src='data:image/png;base64," . base64_encode(file_get_contents($kopPath)) . "' class='kop-image'>" : "";
        $qrKsImg = $qrKsBase64 ? "<img src='data:image/png;base64,{$qrKsBase64}' width='80' height='80'>" : '';
        $qrGuruImg = $qrGuruBase64 ? "<img src='data:image/png;base64,{$qrGuruBase64}' width='80' height='80'>" : '';

        return "
<!doctype html>
<html>
<head>
<meta charset='utf-8'>
<style>
body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #111; position: relative; }
h1, h2, p { margin: 0; }
.header { text-align: center; margin-bottom: 10px; }
.kop-image { width: 100%; height: auto; display: block; margin: 0 auto 8px; }
.meta { margin-bottom: 10px; }
.meta table { width: 100%; border-collapse: collapse; }
.meta td { padding: 2px 4px; vertical-align: top; }
table.report { width: 100%; border-collapse: collapse; }
table.report th, table.report td { border: 1px solid #000; padding: 6px; vertical-align: top; }
table.report th { background: #dbeafe; text-align: center; }
.footer { margin-top: 20px; width: 100%; }
.footer-table { width: 100%; border: none; text-align: center; }
.footer-table td { border: none; padding: 2px; }
</style>
</head>
<body>
<div class='header'>
  {$kopImg}
  <h3>PROGRAM TAHUNAN</h3>
</div>
<div class='meta'>
<table>
<tr><td width='18%'>Guru</td><td width='2%'>:</td><td>{$guruName}</td></tr>
<tr><td>Validator</td><td>:</td><td>{$nipKepalaSekolah}</td></tr>
</table>
</div>
<table class='report'>
<thead>
<tr>
<th width='10%'>ID Prota</th>
<th width='45%'>Alur Tujuan Pembelajaran</th>
<th width='25%'>Mata Pelajaran</th>
<th width='10%'>JP</th>
<th width='10%'>Tahun Ajaran</th>
</tr>
</thead>
<tbody>
{$rowsHtml}
<tr>
<td colspan='3' style='text-align:right; font-weight:bold;'>Total JP</td>
<td style='font-weight:bold;'>{$totalJp}</td>
<td></td>
</tr>
</tbody>
</table>
<div class='footer'>
  <table class='footer-table'>
    <tr>
      <td width='50%'>Mengetahui,</td>
      <td width='50%'>Yogyakarta, {$tanggalCetak}</td>
    </tr>
    <tr>
      <td>Kepala Sekolah</td>
      <td>Guru Mata Pelajaran</td>
    </tr>
    <tr>
      <td style='height: 90px; vertical-align: middle;'>{$qrKsImg}</td>
      <td style='height: 90px; vertical-align: middle;'>{$qrGuruImg}</td>
    </tr>
    <tr>
      <td style='font-weight: bold;'>{$kepalaSekolahName}</td>
      <td style='font-weight: bold;'>{$guruName}</td>
    </tr>
    <tr>
      <td>NIP. {$nipKepalaSekolah}</td>
      <td>NIP. {$nipGuru}</td>
    </tr>
  </table>
</div>
</body>
</html>
        ";
    }
}
