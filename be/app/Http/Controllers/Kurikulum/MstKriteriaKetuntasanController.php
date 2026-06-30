<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreMstKriteriaKetuntasanRequest;
use App\Http\Requests\Kurikulum\UpdateMstKriteriaKetuntasanRequest;
use App\Http\Requests\Kurikulum\VerifyMstKriteriaKetuntasanRequest;
use App\Http\Resources\Kurikulum\MstKriteriaKetuntasanResource;
use App\Exports\KriteriaKetuntasanExport;
use App\Models\Kurikulum\GuruMapel;
use App\Models\Kurikulum\MstKriteriaKetuntasan;
use App\Models\Kurikulum\RefTa;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Models\Karyawan;
use Carbon\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use SimpleSoftwareIO\QrCode\Facades\QrCode;
use Illuminate\Support\Facades\Http;

class MstKriteriaKetuntasanController extends Controller
{

    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        $allRecords = $request->boolean('all_records');
        $mstKriteriaKetuntasan = MstKriteriaKetuntasan::with(['atp.guru.mapel.tahunAjaran', 'moduls'])
            ->where('IS_DELETE', 0);

        if ($request->filled('ID_GURU_MAPEL')) {
            $mstKriteriaKetuntasan->whereHas('atp', function ($query) use ($request) {
                $query->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = collect(explode(',', (string) $request->KODE_MAPEL_LIST))
                ->map(fn($value) => trim($value))
                ->filter()
                ->values()
                ->all();
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $mstKriteriaKetuntasan->whereHas('atp', function ($query) use ($allRecords, $guruMapel, $kodeMapelList, $request) {
                if (! $allRecords) {
                    $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
                $query->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                    $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                    $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                });
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $mstKriteriaKetuntasan->whereHas('atp', function ($query) use ($allRecords, $guruMapel) {
                if (! $allRecords) {
                    $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
            })->whereHas('atp.guru.mapel', function ($query) use ($request) {
                $query->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                $this->applyMapelTaSemesterFilters($query, $request);
            });
        } elseif ($request->filled('KODE_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL');
            $mstKriteriaKetuntasan->whereHas('atp.guru.mapel', function ($query) use ($kodeMapel) {
                $query->where('KODE_MAPEL', $kodeMapel);
            });
        } elseif (! $allRecords) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL');

            if ($guruMapel->isEmpty()) {
                return response()->json([
                    'message' => 'Belum ada Guru Mapel',
                    'data' => [],
                    'meta' => [
                        'page' => 1,
                        'pages' => 1,
                        'per_page' => $perPage,
                        'total' => 0,
                    ],
                ], 404);
            }

            $mstKriteriaKetuntasan->whereHas('atp', function ($query) use ($guruMapel) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            });
        }

        if ($request->filled('ID_ATP')) {
            $mstKriteriaKetuntasan->where('ID_ATP', $request->ID_ATP);
        }

        if ($request->filled('INTERVAL_NILAI')) {
            $mstKriteriaKetuntasan->where('INTERVAL_NILAI', 'like', '%' . $request->INTERVAL_NILAI . '%');
        }

        if ($request->filled('STATUS_KKTP') && $this->hasStatusPengajuanColumn()) {
            $mstKriteriaKetuntasan->where('STATUS_KKTP', $request->STATUS_KKTP);
        }

        $mstKriteriaKetuntasan->orderBy('INTERVAL_NILAI', 'asc')
            ->orderBy('ID_KKTP', 'asc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstKriteriaKetuntasan = $mstKriteriaKetuntasan->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data KKTP berhasil diambil',
            'data' => MstKriteriaKetuntasanResource::collection($mstKriteriaKetuntasan->getCollection()),
            'meta' => [
                'page' => $mstKriteriaKetuntasan->currentPage(),
                'pages' => $mstKriteriaKetuntasan->lastPage(),
                'per_page' => $mstKriteriaKetuntasan->perPage(),
                'total' => $mstKriteriaKetuntasan->total(),
            ],
        ], 200);
    }

    public function store(StoreMstKriteriaKetuntasanRequest $request)
    {
        $validated = $request->validated();

        $validated['INTERVAL_NILAI'] = $validated['BATAS_BAWAH'] . ' - ' . $validated['BATAS_ATAS'];
        unset($validated['BATAS_BAWAH'], $validated['BATAS_ATAS']);
        $idModulAjar = $validated['ID_MODUL_AJAR'] ?? null;
        unset($validated['ID_MODUL_AJAR']);
        $validated['IS_DELETE'] = 0;
        $validated['STATUS_KKTP'] = $validated['STATUS_KKTP'] ?? 'Menunggu Verifikasi';

        $mstKriteriaKetuntasan = DB::transaction(function () use ($validated, $idModulAjar) {
            $mstKriteriaKetuntasan = MstKriteriaKetuntasan::create($validated);
            $mstKriteriaKetuntasan->moduls()->sync($idModulAjar ? [$idModulAjar] : []);

            return $mstKriteriaKetuntasan;
        });
        $mstKriteriaKetuntasan->load(['atp.guru.mapel.tahunAjaran', 'moduls']);

        return response()->json([
            'message' => 'Data KKTP berhasil ditambahkan',
            'data' => new MstKriteriaKetuntasanResource($mstKriteriaKetuntasan),
        ], 201);
    }

    public function show(MstKriteriaKetuntasan $mstKriteriaKetuntasan)
    {
        if ($mstKriteriaKetuntasan->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $mstKriteriaKetuntasan->load(['atp.guru.mapel.tahunAjaran', 'moduls']);

        return response()->json([
            'message' => 'Data KKTP berhasil diambil',
            'data' => new MstKriteriaKetuntasanResource($mstKriteriaKetuntasan),
        ], 200);
    }

    public function update(UpdateMstKriteriaKetuntasanRequest $request, MstKriteriaKetuntasan $mstKriteriaKetuntasan)
    {
        if ($mstKriteriaKetuntasan->IS_DELETE == 1) {
            return response()->json(['message' => 'Data sudah dihapus'], 400);
        }

        $validated = $request->validated();

        if (array_key_exists('BATAS_BAWAH', $validated) || array_key_exists('BATAS_ATAS', $validated)) {
            $batasBawah = $validated['BATAS_BAWAH'] ?? $mstKriteriaKetuntasan->BATAS_BAWAH;
            $batasAtas  = $validated['BATAS_ATAS']  ?? $mstKriteriaKetuntasan->BATAS_ATAS;
            $validated['INTERVAL_NILAI'] = $batasBawah . ' - ' . $batasAtas;
            unset($validated['BATAS_BAWAH'], $validated['BATAS_ATAS']);
        }

        if (isset($validated['STATUS_KKTP']) && $validated['STATUS_KKTP'] === 'Revisi') {
            $validated['STATUS_KKTP'] = 'Menunggu Verifikasi';
        }

        $hasModulAjar = array_key_exists('ID_MODUL_AJAR', $validated);
        $idModulAjar = $validated['ID_MODUL_AJAR'] ?? null;
        unset($validated['ID_MODUL_AJAR']);

        DB::transaction(function () use ($mstKriteriaKetuntasan, $validated, $hasModulAjar, $idModulAjar) {
            $mstKriteriaKetuntasan->update($validated);

            if ($hasModulAjar) {
                $mstKriteriaKetuntasan->moduls()->sync($idModulAjar ? [$idModulAjar] : []);
            }
        });
        $mstKriteriaKetuntasan->load(['atp.guru.mapel.tahunAjaran', 'moduls']);

        return response()->json([
            'message' => 'Data KKTP berhasil diupdate',
            'data' => new MstKriteriaKetuntasanResource($mstKriteriaKetuntasan),
        ], 200);
    }

    public function destroy(MstKriteriaKetuntasan $mstKriteriaKetuntasan)
    {
        if ($mstKriteriaKetuntasan->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 200);
        }

        $mstKriteriaKetuntasan->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Data KKTP berhasil dihapus',
        ], 200);
    }

    public function search(Request $request)
    {
        $keyword = trim((string) $request->keyword);
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        $allRecords = $request->boolean('all_records');
        $mstKriteriaKetuntasan = MstKriteriaKetuntasan::with(['atp.guru.mapel.tahunAjaran', 'moduls'])
            ->where('IS_DELETE', 0);

        if ($request->filled('ID_GURU_MAPEL')) {
            $mstKriteriaKetuntasan->whereHas('atp', function ($query) use ($request) {
                $query->where('ID_GURU_MAPEL', $request->ID_GURU_MAPEL);
            });
        } elseif ($request->filled('KODE_MAPEL_LIST')) {
            $kodeMapelList = collect(explode(',', (string) $request->KODE_MAPEL_LIST))
                ->map(fn($value) => trim($value))
                ->filter()
                ->values()
                ->all();
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $mstKriteriaKetuntasan->whereHas('atp', function ($query) use ($allRecords, $guruMapel, $kodeMapelList, $request) {
                if (! $allRecords) {
                    $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
                $query->whereHas('guru.mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                    $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                    $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                });
            });
        } elseif ($request->filled('NAMA_MAPEL')) {
            $guruMapel = $allRecords ? collect() : ($request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect());
            $mstKriteriaKetuntasan->whereHas('atp', function ($query) use ($allRecords, $guruMapel) {
                if (! $allRecords) {
                    $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
                }
            })->whereHas('atp.guru.mapel', function ($query) use ($request) {
                $query->where('NAMA_MAPEL', $request->NAMA_MAPEL);
                $this->applyMapelTaSemesterFilters($query, $request);
            });
        } elseif ($request->filled('KODE_MAPEL')) {
            $kodeMapel = $request->input('KODE_MAPEL');
            $mstKriteriaKetuntasan->whereHas('atp.guru.mapel', function ($query) use ($kodeMapel) {
                $query->where('KODE_MAPEL', $kodeMapel);
            });
        } elseif (! $allRecords) {
            $guruMapel = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL');

            if ($guruMapel->isEmpty()) {
                return response()->json([
                    'message' => 'Belum ada Guru Mapel',
                    'data' => [],
                    'meta' => [
                        'page' => 1,
                        'pages' => 1,
                        'per_page' => $perPage,
                        'total' => 0,
                    ],
                ], 404);
            }

            $mstKriteriaKetuntasan->whereHas('atp', function ($query) use ($guruMapel) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapel->all());
            });
        }

        $mstKriteriaKetuntasan->when($request->filled('STATUS_KKTP') && $this->hasStatusPengajuanColumn(), function ($query) use ($request) {
            $query->where('STATUS_KKTP', $request->STATUS_KKTP);
        })
            ->when($keyword !== '', function ($query) use ($keyword) {
                $query->where(function ($query) use ($keyword) {
                    $query->whereHas('atp', function ($query) use ($keyword) {
                        $query->where('DESKRIPSI_ATP', 'like', '%' . $keyword . '%');
                    })->orWhereHas('atp.guru.mapel', function ($query) use ($keyword) {
                        $query->where('KODE_MAPEL', 'like', '%' . $keyword . '%')
                            ->orWhere('NAMA_MAPEL', 'like', '%' . $keyword . '%');
                    });
                });
            });

        if ($request->filled('ID_ATP')) {
            $mstKriteriaKetuntasan->where('ID_ATP', $request->ID_ATP);
        }

        if ($request->filled('INTERVAL_NILAI')) {
            $mstKriteriaKetuntasan->where('INTERVAL_NILAI', 'like', '%' . $request->INTERVAL_NILAI . '%');
        }

        $mstKriteriaKetuntasan->orderBy('INTERVAL_NILAI', 'asc')
            ->orderBy('ID_KKTP', 'asc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstKriteriaKetuntasan = $mstKriteriaKetuntasan->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data KKTP ditemukan',
            'data' => MstKriteriaKetuntasanResource::collection($mstKriteriaKetuntasan->getCollection()),
            'meta' => [
                'page' => $mstKriteriaKetuntasan->currentPage(),
                'pages' => $mstKriteriaKetuntasan->lastPage(),
                'per_page' => $mstKriteriaKetuntasan->perPage(),
                'total' => $mstKriteriaKetuntasan->total(),
            ],
        ], 200);
    }

    public function export(Request $request)
    {
        $validated = $request->validate([
            'keyword' => 'nullable|string|max:255',
            'ID_ATP' => 'nullable|integer|exists:mst_arah_tujuan_pembelajaran,ID_ATP',
            'INTERVAL_NILAI' => 'nullable|string|max:100',
            'ID_GURU_MAPEL' => 'nullable|integer|exists:guru_mapel,ID_GURU_MAPEL',
            'KODE_MAPEL' => 'nullable|string|exists:mst_mapel,KODE_MAPEL',
            'KODE_MAPEL_LIST' => 'nullable|string',
            'NAMA_MAPEL' => 'nullable|string|max:100',
            'TA' => 'nullable|string|max:20',
            'SEMESTER' => 'nullable|string|max:20',
            'JUDUL_KKTP' => 'nullable|string|exists:mst_mapel,KODE_MAPEL',
            'STATUS_KKTP' => 'nullable|string|max:20',
        ]);

        $keyword = $validated['keyword'] ?? null;
        $idAtp = $validated['ID_ATP'] ?? null;
        $intervalNilai = $validated['INTERVAL_NILAI'] ?? null;

        if (!empty($validated['ID_GURU_MAPEL'])) {
            $guruMapelIds = [(int) $validated['ID_GURU_MAPEL']];
        } elseif (!empty($validated['KODE_MAPEL_LIST'])) {
            $kodeMapelList = collect(explode(',', (string) $validated['KODE_MAPEL_LIST']))
                ->map(fn($value) => trim($value))
                ->filter()
                ->values()
                ->all();
            $guruMapelIds = $request->user()?->guruMapel()
                ->whereHas('mapel', function ($mapelQuery) use ($kodeMapelList, $request) {
                    $mapelQuery->whereIn('KODE_MAPEL', $kodeMapelList);
                    $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                })
                ->pluck('ID_GURU_MAPEL')
                ->toArray();
        } elseif (!empty($validated['NAMA_MAPEL'])) {
            $guruMapelIds = $request->user()?->guruMapel()
                ->whereHas('mapel', function ($mapelQuery) use ($validated, $request) {
                    $mapelQuery->where('NAMA_MAPEL', $validated['NAMA_MAPEL']);
                    $this->applyMapelTaSemesterFilters($mapelQuery, $request);
                })
                ->pluck('ID_GURU_MAPEL')
                ->toArray();
        } elseif (!empty($validated['KODE_MAPEL'])) {
            $kodeMapel = $validated['KODE_MAPEL'];
            $guruMapelIds = GuruMapel::where('KODE_MAPEL', $kodeMapel)
                ->pluck('ID_GURU_MAPEL')
                ->toArray();
        } else {
            $guruMapelIds = $request->user()?->guruMapel()
                ->pluck('ID_GURU_MAPEL')
                ->toArray();
        }

        if (empty($guruMapelIds)) {
            return response()->json(['message' => 'Belum ada Guru Mapel'], 404);
        }

        // --- VALIDASI PENGECEKAN STATUS SEBELUM EXPORT ---
        $queryCheck = MstKriteriaKetuntasan::where('IS_DELETE', 0)
            ->whereHas('atp', function ($q) use ($guruMapelIds) {
                $q->whereIn('ID_GURU_MAPEL', $guruMapelIds);
            });

        if (!empty($idAtp)) {
            $queryCheck->where('ID_ATP', $idAtp);
        }

        if (!empty($intervalNilai)) {
            $queryCheck->where('INTERVAL_NILAI', 'like', '%' . $intervalNilai . '%');
        }

        $hasStatusPengajuanColumn = $this->hasStatusPengajuanColumn();

        if ($hasStatusPengajuanColumn && !empty($validated['STATUS_KKTP'])) {
            $queryCheck->where('STATUS_KKTP', $validated['STATUS_KKTP']);
        }

        if (!empty($keyword)) {
            $queryCheck->where(function ($q) use ($keyword) {
                $q->whereHas('atp', function ($q2) use ($keyword) {
                    $q2->where('DESKRIPSI_ATP', 'like', '%' . $keyword . '%');
                })->orWhereHas('atp.guru.mapel', function ($q2) use ($keyword) {
                    $q2->where('KODE_MAPEL', 'like', '%' . $keyword . '%')
                        ->orWhere('NAMA_MAPEL', 'like', '%' . $keyword . '%');
                });
            });
        }

        $count = (clone $queryCheck)->count();
        if ($count === 0) {
            return response()->json([
                'message' => 'Belum ada data KKTP untuk diunduh'
            ], 404);
        }

        $hasUnverified = $hasStatusPengajuanColumn
            && (clone $queryCheck)->where(function ($q) {
                $q->where('STATUS_KKTP', '!=', 'Terverifikasi')
                    ->orWhereNull('STATUS_KKTP');
            })->exists();

        if ($hasUnverified) {
            return response()->json([
                'message' => 'Terdapat data KKTP yang belum Terverifikasi. Pastikan semua data sudah disetujui sebelum mengunduh.'
            ], 400);
        }
        // --------------------------------------------------

        $scopeGuruMapel = GuruMapel::with(['mapel.kurikulum', 'mapel.tingkat', 'karyawan'])
            ->whereIn('ID_GURU_MAPEL', $guruMapelIds)
            ->orderBy('ID_GURU_MAPEL')
            ->first();

        $mapelName = $scopeGuruMapel?->mapel?->NAMA_MAPEL ?? 'MataPelajaran';
        $guruName = $scopeGuruMapel?->karyawan?->NAMA_KARYAWAN
            ?? $request->user()?->NAMA_KARYAWAN
            ?? 'Guru';
        $nipGuru = $scopeGuruMapel?->karyawan?->NIP_KARYAWAN
            ?? $request->user()?->NIP_KARYAWAN
            ?? '-';
        $kelasName = $scopeGuruMapel?->mapel?->tingkat?->NAMA_TINGKATAN
            ?? $scopeGuruMapel?->mapel?->tingkat?->NAMA_TINGKAT
            ?? '-';
        $faseName = $scopeGuruMapel?->mapel?->FASE ?? '-';
        $kurikulumName = $scopeGuruMapel?->mapel?->kurikulum?->NAMA_KURIKULUM ?? '-';

        $currentTa = RefTa::query()->where('IS_CURRENT', 1)->first();
        $semesterName = $scopeGuruMapel?->mapel?->tahunAjaran?->SEMESTER ?? $currentTa?->SEMESTER ?? '-';
        $tahunAjaran = $currentTa?->TA ?? (date('Y') . '/' . (date('Y') + 1));
        $safeMapel = $this->sanitizeFilenamePart($mapelName);
        $safeGuru = $this->sanitizeFilenamePart($guruName);
        $filename = "KKTP_{$safeMapel}_{$safeGuru}.xlsx";

        $kepalaSekolah = Karyawan::query()
            ->where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
            ->orderBy('NAMA_KARYAWAN')
            ->first();

        $kepalaSekolahName = $kepalaSekolah?->NAMA_LENGKAP_GELAR ?? $kepalaSekolah?->NAMA_KARYAWAN ?? 'Kepala Sekolah';
        $nipKepalaSekolah = $kepalaSekolah?->NIP_KARYAWAN ?? '-';

        Carbon::setLocale('id');
        $waktuCetak = Carbon::now('Asia/Jakarta')->format('d-m-Y H:i:s');
        $tanggalCetak = Carbon::now('Asia/Jakarta')->translatedFormat('d F Y');

        $qrCodeKsContent = "Ditandatangani secara digital oleh:\nNama: {$kepalaSekolahName}\nNIP/NIY: {$nipKepalaSekolah}\nJabatan: Kepala Sekolah\nWaktu Cetak: {$waktuCetak}";
        $qrCodeGuruContent = "Ditandatangani secara digital oleh:\nNama: {$guruName}\nNIP/NIY: {$nipGuru}\nJabatan: Guru Mata Pelajaran\nWaktu Cetak: {$waktuCetak}";

        // Generate QR codes locally (no internet required)
        $tempQrKsFile = tempnam(sys_get_temp_dir(), 'qr_ks_') . '.png';
        $tempQrGuruFile = tempnam(sys_get_temp_dir(), 'qr_guru_') . '.png';

        try {
            $qrKs = new \Endroid\QrCode\QrCode($qrCodeKsContent);
            $writerKs = new \Endroid\QrCode\Writer\PngWriter();
            $resKs = $writerKs->write($qrKs);
            $resKs->saveToFile($tempQrKsFile);
        } catch (\Exception $e) {
            $tempQrKsFile = null;
        }

        try {
            $qrGuru = new \Endroid\QrCode\QrCode($qrCodeGuruContent);
            $writerGuru = new \Endroid\QrCode\Writer\PngWriter();
            $resGuru = $writerGuru->write($qrGuru);
            $resGuru->saveToFile($tempQrGuruFile);
        } catch (\Exception $e) {
            $tempQrGuruFile = null;
        }

        return Excel::download(
            new KriteriaKetuntasanExport(
                $keyword,
                $idAtp,
                $intervalNilai,
                $guruMapelIds,
                $mapelName,
                $guruName,
                $kelasName,
                $faseName,
                $kurikulumName,
                $tahunAjaran,
                $semesterName,
                $tempQrKsFile,
                $kepalaSekolahName,
                $nipKepalaSekolah,
                $tempQrGuruFile,
                $nipGuru,
                $tanggalCetak
            ),
            $filename
        );
    }

    public function verify(VerifyMstKriteriaKetuntasanRequest $request, MstKriteriaKetuntasan $mstKriteriaKetuntasan)
    {
        if (! $this->hasStatusPengajuanColumn()) {
            return response()->json([
                'message' => 'Kolom status pengajuan KKTP belum tersedia pada database.',
            ], 400);
        }

        if ($mstKriteriaKetuntasan->IS_DELETE == 1) {
            return response()->json(['message' => 'Data sudah dihapus'], 400);
        }

        if ($mstKriteriaKetuntasan->STATUS_KKTP !== 'Menunggu Verifikasi') {
            return response()->json(['message' => 'Data tidak dalam status Menunggu Verifikasi'], 400);
        }

        $validated = $request->validated();

        $mstKriteriaKetuntasan->update([
            'STATUS_KKTP' => $validated['STATUS_KKTP'],
        ]);
        $mstKriteriaKetuntasan->load(['atp.guru.mapel.tahunAjaran', 'moduls']);

        return response()->json([
            'message' => 'Data KKTP berhasil diverifikasi',
            'data' => new MstKriteriaKetuntasanResource($mstKriteriaKetuntasan),
        ], 200);
    }

    private function sanitizeFilenamePart(?string $value): string
    {
        $safe = preg_replace('/[^A-Za-z0-9]+/', '_', (string) ($value ?? ''));
        $safe = trim((string) $safe, '_');
        return $safe !== '' ? $safe : 'Unknown';
    }

    private function hasStatusPengajuanColumn(): bool
    {
        return Schema::hasColumn('mst_kriteria_ketuntasan', 'STATUS_KKTP');
    }

    private function applyMapelTaSemesterFilters($query, Request $request): void
    {
        if ($request->filled('TA')) {
            $ta = (string) $request->TA;
            $query->whereHas('tahunAjaran', fn($refTaQuery) => $refTaQuery->where('TA', $ta));
        }

        if ($request->filled('SEMESTER')) {
            $semester = (string) $request->SEMESTER;
            $query->whereHas('tahunAjaran', fn($refTaQuery) => $refTaQuery->where('SEMESTER', $semester));
        }
    }
}
