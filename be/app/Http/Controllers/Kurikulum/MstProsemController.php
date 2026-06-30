<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Exports\ProsemProgramSemesterPdf;
use App\Http\Requests\Kurikulum\StoreMstProsemRequest;
use App\Http\Requests\Kurikulum\UpdateMstProsemRequest;
use App\Http\Requests\Kurikulum\VerifyMstProsemRequest;
use App\Http\Resources\Kurikulum\MstProsemResource;
use App\Models\Kurikulum\Karyawan;
use App\Models\Kurikulum\MstProsem;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;

class MstProsemController extends Controller
{
    public function index(Request $request)
    {
        $query = MstProsem::with(['prota.atp.guru.karyawan', 'prota.atp.guru.mapel.kurikulum', 'prota.atp.guru.mapel.tingkat']);
        $hasAccess = true;
        $allRecords = $request->boolean('all_records');

        if ($request->filled('ID_GURU_MAPEL')) {
            $query->whereHas('prota.atp', function ($atpQuery) use ($request) {
                $atpQuery->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = $this->parseKodeMapelList((string) $request->KODE_MAPEL_LIST);
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($allRecords, $kodeMapelList, $guruMapel) {
                $guruQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                if (! $allRecords) {
                    $guruQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($allRecords, $request, $guruMapel) {
                if (! $allRecords) {
                    $guruQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
                $guruQuery->whereHas('mapel', function ($mapelQuery) use ($request) {
                    $mapelQuery->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                });
            });
        } elseif ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($kodeMapel) {
                $guruQuery->where('KODE_MAPEL', $kodeMapel);
            });
        } elseif ($request->filled('ID_PROTA')) {
            $query->where('ID_PROTA', $request->ID_PROTA);
        } elseif (! $allRecords) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL');

            if ($guruMapel->isEmpty()) {
                $hasAccess = false;
            } else {
                $query->whereHas('prota.atp', function ($atpQuery) use ($guruMapel) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                });
            }
        }

        if ($request->filled('ALOKASI_SEMESTER')) {
            $query->where('ALOKASI_SEMESTER', $request->ALOKASI_SEMESTER);
        }

        if($request->filled('STATUS_PROSEM')) {
            $query->where('STATUS_PROSEM', $request->STATUS_PROSEM);
        }

        $this->applyProtaTaFilter($query, $request);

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

        $perPage = $this->normalizePerPage($request->integer('per_page', 10));

        $paginator = $query
            ->orderBy('ID_PROSEM', 'desc')
            ->paginate($perPage)
            ->appends($request->query());

        return response()->json([
            'message' => 'Data Prosem berhasil diambil',
            'data' => MstProsemResource::collection($paginator->getCollection()),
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
        $query = MstProsem::with(['prota.atp.guru.karyawan', 'prota.atp.guru.mapel.kurikulum', 'prota.atp.guru.mapel.tingkat']);
        $allRecords = $request->boolean('all_records');

        if ($request->filled('ID_GURU_MAPEL')) {
            $query->whereHas('prota.atp', function ($atpQuery) use ($request) {
                $atpQuery->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = $this->parseKodeMapelList((string) $request->KODE_MAPEL_LIST);
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($allRecords, $kodeMapelList, $guruMapel) {
                $guruQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                if (! $allRecords) {
                    $guruQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($allRecords, $request, $guruMapel) {
                if (! $allRecords) {
                    $guruQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
                $guruQuery->whereHas('mapel', function ($mapelQuery) use ($request) {
                    $mapelQuery->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                });
            });
        } elseif ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($kodeMapel) {
                $guruQuery->where('KODE_MAPEL', $kodeMapel);
            });
        } elseif ($request->filled('ID_PROTA')) {
            $query->where('ID_PROTA', $request->ID_PROTA);
        } elseif (! $allRecords) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL');

            if ($guruMapel->isEmpty()) {
                $query->whereRaw('1 = 0');
            } else {
                $query->whereHas('prota.atp', function ($atpQuery) use ($guruMapel) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                });
            }
        }

        if ($request->filled('ALOKASI_SEMESTER')) {
            $query->where('ALOKASI_SEMESTER', $request->ALOKASI_SEMESTER);
        }

        if($request->filled('STATUS_PROSEM')) {
            $query->where('STATUS_PROSEM', $request->STATUS_PROSEM);
        }

        $this->applyProtaTaFilter($query, $request);

        $perPage = $this->normalizePerPage($request->integer('per_page', 10));

        if ($keyword !== '') {
            $query->where(function ($nested) use ($keyword) {
                $nested->whereHas('prota', function ($protaQuery) use ($keyword) {
                    $protaQuery->where('POKOK_MATERI', 'like', '%' . $keyword . '%');
                });
            });
        }

        $paginator = $query
            ->orderBy('ID_PROSEM', 'desc')
            ->paginate($perPage)
            ->appends($request->query());

        return response()->json([
            'message' => 'Data Prosem ditemukan',
            'data' => MstProsemResource::collection($paginator->getCollection()),
            'meta' => [
                'page' => $paginator->currentPage(),
                'pages' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
            ],
        ], 200);
    }

    public function store(StoreMstProsemRequest $request)
    {
        $validated = $request->validated();

        $kepsek = Karyawan::where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            })
            ->first();
        $validated['NIP_VALIDATOR_PROSEM'] = $validated['NIP_VALIDATOR_PROSEM'] ?? $kepsek?->NIP_KARYAWAN;
        $validated['STATUS_PROSEM'] = $validated['STATUS_PROSEM'] ?? 'Menunggu Verifikasi';

        if (isset($validated['SEMESTER'])) {
            $validated['SEMESTER_PROSEM'] = $validated['SEMESTER'];
        }

        $jadwalProsem = $validated['jadwal_prosem'] ?? null;
        unset($validated['jadwal_prosem']);

        $mstProsem = new MstProsem($validated);
        if ($jadwalProsem !== null) {
            $mstProsem->jadwal_prosem = $jadwalProsem;
        }
        $mstProsem->save();

        $mstProsem->load(['prota.atp.guru.karyawan', 'prota.atp.guru.mapel.kurikulum', 'prota.atp.guru.mapel.tingkat']);

        return response()->json([
            'message' => 'Data Prosem berhasil ditambahkan',
            'data' => new MstProsemResource($mstProsem),
        ], 201);
    }

    public function show(MstProsem $mstProsem)
    {
        $mstProsem->load(['prota.atp.guru.karyawan', 'prota.atp.guru.mapel.kurikulum', 'prota.atp.guru.mapel.tingkat']);

        return response()->json([
            'message' => 'Data Prosem berhasil diambil',
            'data' => new MstProsemResource($mstProsem),
        ], 200);
    }

    public function update(UpdateMstProsemRequest $request, MstProsem $mstProsem)
    {
        $validated = $request->validated();

        if (! array_key_exists('NIP_VALIDATOR_PROSEM', $validated) && $mstProsem->NIP_VALIDATOR_PROSEM === null) {
            $kepsek = Karyawan::where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
                ->where(function ($query) {
                    $query->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
                })
                ->first();
            $validated['NIP_VALIDATOR_PROSEM'] = $kepsek?->NIP_KARYAWAN;
        }

        if (isset($validated['SEMESTER'])) {
            $validated['SEMESTER_PROSEM'] = $validated['SEMESTER'];
        }

        if ($mstProsem->STATUS_PROSEM === 'Revisi') {
            $validated['STATUS_PROSEM'] = 'Menunggu Verifikasi';
        }

        if (array_key_exists('jadwal_prosem', $validated)) {
            $mstProsem->jadwal_prosem = $validated['jadwal_prosem'];
            unset($validated['jadwal_prosem'], $validated['ALOKASI_BULAN'], $validated['ALOKASI_MINGGU']);
        }

        $mstProsem->fill($validated);
        $mstProsem->save();

        $updatedData = $mstProsem->fresh()->load([
            'prota.atp.guru.karyawan',
            'prota.atp.guru.mapel.kurikulum',
            'prota.atp.guru.mapel.tingkat',
        ]);

        return response()->json([
            'message' => 'Data Prosem berhasil diupdate',
            'data' => new MstProsemResource($updatedData),
        ], 200);
    }

    public function destroy(MstProsem $mstProsem)
    {
        $mstProsem->delete();

        return response()->json([
            'message' => 'Data Prosem berhasil dihapus',
        ], 200);
    }

    public function verify(VerifyMstProsemRequest $request, MstProsem $mstProsem)
    {
        if ($mstProsem->STATUS_PROSEM === 'Terverifikasi') {
            return response()->json([
                'message' => 'Data Prosem sudah terverifikasi',
                ], 400);
        }

        $validated = $request->validated();

        $updateData = [
            'STATUS_PROSEM' => $validated['STATUS_PROSEM'],
        ];

        $mstProsem->update($updateData);
        $mstProsem->refresh()->load(['prota.atp.guru.karyawan', 'prota.atp.guru.mapel.kurikulum', 'prota.atp.guru.mapel.tingkat']);

        return response()->json([
            'message' => 'Data Prosem berhasil diverifikasi',
            'data' => new MstProsemResource($mstProsem),
        ], 200);
    }
    public function exportPdf(Request $request)
    {
        $query = MstProsem::with(['prota.atp.guru.karyawan', 'prota.atp.guru.mapel.kurikulum', 'prota.atp.guru.mapel.tingkat']);
        $this->applyExportFilters($query, $request);

        $rows = $query
            ->orderBy('ALOKASI_SEMESTER', 'asc')
            ->orderBy('ALOKASI_BULAN', 'asc')
            ->orderBy('ALOKASI_MINGGU', 'asc')
            ->orderBy('ID_PROSEM', 'asc')
            ->get();

        if ($rows->isEmpty()) {
            return response()->json([
                'message' => 'Belum ada data Prosem untuk diunduh',
            ], 404);
        }

        $hasUnverified = $rows->contains(function ($row){
            return $row->STATUS_PROSEM !== 'Terverifikasi';
        });

        if($hasUnverified) {
            return response()->json([
                'message' => 'Semua data Prosem harus berstatus Terverifikasi untuk diunduh',
            ], 400);
        }

        $firstRow = $rows->first();
        $mapel = $firstRow?->mapel?->NAMA_MAPEL ?? $firstRow?->prota?->NAMA_MAPEL ?? 'Program_Semester';
        $tahunAjaran = $firstRow?->prota?->ALOKASI_TA ?? now()->format('Y');
        $safeMapel = preg_replace('/[\\\\\\/\\s]+/', '_', (string) $mapel);
        $safeTa = preg_replace('/[\\\\\\/\\s]+/', '-', (string) $tahunAjaran);
        $filename = 'PROSEM_' . trim((string) $safeMapel, '_') . '_' . trim((string) $safeTa, '-') . '.pdf';

        $firstProta = $firstRow?->prota;
        $firstGuruMapel = $firstProta?->atp?->guru;
        $guruName = $firstGuruMapel?->karyawan?->NAMA_KARYAWAN ?? $request->user()?->NAMA_KARYAWAN ?? 'Guru';
        $nipGuru = $firstGuruMapel?->karyawan?->NIP_KARYAWAN ?? $request->user()?->NIP_KARYAWAN ?? '-';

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

        return (new ProsemProgramSemesterPdf(
            $rows,
            $kepalaSekolahName,
            $nipKepalaSekolah,
            $guruName,
            $nipGuru,
            $qrKsBase64,
            $qrGuruBase64,
            $tanggalCetak
        ))->download($filename);
    }

    private function applyExportFilters(Builder $query, Request $request): void
    {
        if ($request->filled('ID_GURU_MAPEL')) {
            $query->whereHas('prota.atp', function ($atpQuery) use ($request) {
                $atpQuery->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = $this->parseKodeMapelList((string) $request->KODE_MAPEL_LIST);
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($kodeMapelList, $guruMapel) {
                $guruQuery->whereIn('KODE_MAPEL', $kodeMapelList)
                    ->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($request, $guruMapel) {
                $guruQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all())
                    ->whereHas('mapel', function ($mapelQuery) use ($request) {
                        $mapelQuery->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                    });
            });
        } elseif ($request->filled('KODE_MAPEL') || $request->filled('ID_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL', $request->input('ID_MAPEL'));
            $query->whereHas('prota.atp.guru', function ($guruQuery) use ($kodeMapel) {
                $guruQuery->where('KODE_MAPEL', $kodeMapel);
            });
        } elseif ($request->filled('ID_PROTA')) {
            $query->where('ID_PROTA', $request->ID_PROTA);
        } else {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
            if ($guruMapel->isEmpty()) {
                $query->whereRaw('1 = 0');
            } else {
                $query->whereHas('prota.atp', function ($atpQuery) use ($guruMapel) {
                    $atpQuery->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                });
            }
        }

        if ($request->filled('ALOKASI_SEMESTER')) {
            $query->where('ALOKASI_SEMESTER', $request->ALOKASI_SEMESTER);
        }

        if($request->filled('STATUS_PROSEM')) {
            $query->where('STATUS_PROSEM', $request->STATUS_PROSEM);
        }

        $this->applyProtaTaFilter($query, $request);
    }

    private function applyProtaTaFilter(Builder $query, Request $request): void
    {
        $ta = $request->input('ALOKASI_TA', $request->input('TA'));

        if ($ta) {
            $query->whereHas('prota', function ($protaQuery) use ($ta) {
                $protaQuery->where('ALOKASI_TA', $ta);
            });
        }
    }

    private function parseKodeMapelList(string $value): array
    {
        return collect(explode(',', $value))
            ->map(fn ($item) => trim($item))
            ->filter()
            ->values()
            ->all();
    }

    private function normalizePerPage(int $perPage): int
    {
        $allowedPerPage = [10, 25, 50, 100];

        return in_array($perPage, $allowedPerPage, true) ? $perPage : 10;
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
}
