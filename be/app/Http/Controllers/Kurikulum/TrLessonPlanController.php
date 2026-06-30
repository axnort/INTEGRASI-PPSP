<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreTrLessonPlanRequest;
use App\Http\Requests\Kurikulum\UpdateTrLessonPlanRequest;
use App\Http\Requests\Kurikulum\ValidateTrLessonPlanRequest;
use App\Http\Resources\Kurikulum\TrLessonPlanResource;
use App\Services\AutoIncrementManual;
use App\Models\MstKaryawan;
use App\Models\Kurikulum\MstKelas;
use App\Models\Kurikulum\MstArahTujuanPembelajaran;
use App\Models\Kurikulum\TrLessonPlan;
use App\Exports\RekapLessonPlanPdf;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\Request;

class TrLessonPlanController extends Controller
{
    public function formOptions()
    {
        $kelas = MstKelas::where('IS_DELETE', 0)
            ->orderBy('KODE_KELAS', 'asc')
            ->get(['ID_KELAS', 'KODE_KELAS']);

        return response()->json([
            'message' => 'Opsi lesson plan berhasil diambil',
            'data' => [
                'kelas' => $kelas,
            ],
        ], 200);
    }

    private function lessonPlanStatusVariants(?string $status): array
    {
        return match ($status) {
            'Menunggu', 'Draft', 'Menunggu Verifikasi' => ['Menunggu', 'Draft', 'Menunggu Verifikasi'],
            'Validated', 'Disetujui', 'Terverifikasi' => ['Validated', 'Disetujui', 'Terverifikasi'],
            'Ditolak' => ['Ditolak'],
            default     => $status ? [$status] : [],
        };
    }

    // private function currentRoleName(Request $request): string
    // {
    //     $tokenRole = collect($request->user()?->currentAccessToken()?->abilities ?? [])
    //         ->first(fn($ability) => str_starts_with($ability, 'role_name:'));

    //     return $tokenRole
    //         ? str_replace('role_name:', '', $tokenRole)
    //         : (string) ($request->user()?->role ?? '');
    // }

    private function currentRoleName(Request $request): string
    {
        $user = $request->user();

        if (!empty($user?->JABATAN_FUNGSIONAL)) {
            return (string) $user->JABATAN_FUNGSIONAL;
        }

        $activeJabatan = collect($user?->getActiveJabatan() ?? [])->first();

        return (string) ($activeJabatan['deskripsi_jabatan'] ?? $user?->role ?? '');
    }

    private function isLessonPlanGlobalViewRole(Request $request): bool
    {
        $role = strtolower($this->currentRoleName($request));

        return str_contains($role, 'kepala sekolah')
            || str_contains($role, 'wakil kepala sekolah');
    }

    private function applyLessonPlanStatusFilter($query, ?string $status)
    {
        if (!filled($status)) {
            return $query;
        }

        return $query->whereIn('STATUS_LESSON_PLAN', $this->lessonPlanStatusVariants($status));
    }

    private function isLessonPlanVerified(?string $status): bool
    {
        return in_array($status, ['Validated', 'Ditolak'], true);
    }

    private function applyLessonPlanOwnerScope($query, Request $request)
    {
        $user = $request->user();
        $isGlobalView = $this->isLessonPlanGlobalViewRole($request);

        if ($isGlobalView) {
            return $query;
        }

        $guruMapel = $user?->guruMapel();

        if (!$guruMapel) {
            return $query->whereRaw('1 = 0');
        }

        return $query->whereIn('KODE_MAPEL', $guruMapel->pluck('KODE_MAPEL'));
    }

    private function resolveGuruMapelIds(Request $request)
    {
        return $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();
    }

    private function userOwnsLessonPlan(Request $request, TrLessonPlan $lessonPlan): bool
    {
        $guruMapelIds = $this->resolveGuruMapelIds($request);

        if ($guruMapelIds->isEmpty()) {
            return false;
        }

        return MstArahTujuanPembelajaran::query()
            ->where('ID_ATP', $lessonPlan->ID_ATP)
            ->whereIn('ID_GURU_MAPEL', $guruMapelIds)
            ->exists();
    }

    private function resolveOwnedAtp(Request $request, int $idAtp): ?MstArahTujuanPembelajaran
    {
        $guruMapelIds = $this->resolveGuruMapelIds($request);

        if ($guruMapelIds->isEmpty()) {
            return null;
        }

        return MstArahTujuanPembelajaran::query()
            ->where('ID_ATP', $idAtp)
            ->whereIn('ID_GURU_MAPEL', $guruMapelIds)
            ->first();
    }

    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100, 1000];
        $perPage = $request->integer('per_page', 10);

        $user = $request->user();
        $isGlobalView = $this->isLessonPlanGlobalViewRole($request);

        $guruMapel = $isGlobalView
            ? collect()
            : $user?->guruMapel()->get();


        if (! $isGlobalView && $guruMapel->isEmpty()) {
            return response()->json([
                'message' => 'Belum ada Guru Mapel',
                'data' => null,
                'meta' => [
                    'page' => 1,
                    'pages' => 1,
                    'per_page' => $perPage,
                    'total' => 0,
                ],
            ], 404);
        }
        $trlessonPlan = TrLessonPlan::with(['atp', 'mapel', 'kelas', 'validator']);

        if (! $isGlobalView) {
            // hanya ambil lesson plan berdasarkan mapel yang diampu guru yang sedang login
            $kodeMapel = $guruMapel->pluck('KODE_MAPEL');
            $trlessonPlan->whereIn('KODE_MAPEL', $kodeMapel);
        }

        $trlessonPlan = $trlessonPlan
            ->orderBy('ID_LESSON_PLAN', 'desc');

        $this->applyLessonPlanStatusFilter($trlessonPlan, $request->STATUS_LESSON_PLAN);

        if ($request->boolean('is_rekap')) {
            $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '<', now());
        }

        if ($request->TGL_MULAI_LESSON_PLAN) {
            $trlessonPlan->where('TGL_MULAI_LESSON_PLAN', '>=', $request->TGL_MULAI_LESSON_PLAN);
        }

        if ($request->TGL_SELESAI_LESSON_PLAN) {
            $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '<=', $request->TGL_SELESAI_LESSON_PLAN);
        }

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $trlessons = $trlessonPlan->paginate($perPage)->appends($request->query());

        logger([
            'total_lesson_plan' => TrLessonPlan::count(),
            'role' => $this->currentRoleName($request),
        ]);

        return response()->json([
            'message' => 'Data Lesson Plan berhasil diambil',
            'data' => TrLessonPlanResource::collection($trlessons->getCollection()),
            'meta' => [
                'page' => $trlessons->currentPage(),
                'pages' => $trlessons->lastPage(),
                'per_page' => $trlessons->perPage(),
                'total' => $trlessons->total(),
            ],
        ], 200);
    }

    public function indexSiswa(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100, 1000];
        $perPage = $request->integer('per_page', 10);
        $keyword = trim((string) $request->input('keyword', ''));
        $user = $request->user();

        $kelasIds = $user->siswaKelas()->pluck('ID_KELAS');

        if ($kelasIds->isEmpty()) {
            return response()->json([
                'message' => 'Siswa belum memiliki kelas',
                'data' => [],
                'latest_lesson_plan_id' => 0,
                'meta' => [
                    'page' => 1,
                    'pages' => 1,
                    'per_page' => $perPage,
                    'total' => 0,
                ],
                'filter_options' => [
                    'mapel' => [],
                ],
            ], 404);
        }

        $baseQuery = TrLessonPlan::query()
            ->whereIn('ID_KELAS', $kelasIds)
            ->whereIn('STATUS_LESSON_PLAN', $this->lessonPlanStatusVariants('Disetujui'));

        $trlessonPlan = TrLessonPlan::with([
            'atp',
            'mapel',
            'kelas',
        ])
            ->whereIn('ID_KELAS', $kelasIds)
            ->whereIn('STATUS_LESSON_PLAN', $this->lessonPlanStatusVariants('Disetujui'));

        if ($keyword !== '') {
            $trlessonPlan->where(function ($q) use ($keyword) {
                $q->where('MATERI_PELAJARAN', 'like', "%{$keyword}%")
                    ->orWhereHas('mapel', function ($q2) use ($keyword) {
                        $q2->where('NAMA_MAPEL', 'like', "%{$keyword}%");
                    })
                    ->orWhereHas('kelas', function ($q3) use ($keyword) {
                        $q3->where('KODE_KELAS', 'like', "%{$keyword}%");
                    });
            });
        }

        if ($request->filled('KODE_MAPEL')) {
            $trlessonPlan->where('KODE_MAPEL', $request->KODE_MAPEL);
        }

        if ($request->boolean('is_rekap')) {
            $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '<', now());
            $baseQuery->where('TGL_SELESAI_LESSON_PLAN', '<', now());
        } else {
            $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '>=', now()->startOfDay());
            $baseQuery->where('TGL_SELESAI_LESSON_PLAN', '>=', now()->startOfDay());
        }

        if ($request->TGL_MULAI_LESSON_PLAN) {
            $trlessonPlan->where('TGL_MULAI_LESSON_PLAN', '>=', $request->TGL_MULAI_LESSON_PLAN);
        }

        if ($request->TGL_SELESAI_LESSON_PLAN) {
            $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '<=', $request->TGL_SELESAI_LESSON_PLAN);
        }

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mapelOptions = (clone $baseQuery)
            ->with('mapel')
            ->get()
            ->map(function ($item) {
                return [
                    'value' => (string) $item->KODE_MAPEL,
                    'label' => $item->mapel?->NAMA_MAPEL ?? (string) $item->KODE_MAPEL,
                ];
            })
            ->unique('value')
            ->sortBy('label', SORT_NATURAL | SORT_FLAG_CASE)
            ->values();

        $latestLessonPlanId = (int) (clone $baseQuery)->max('ID_LESSON_PLAN');

        $trlessons = $trlessonPlan
            ->orderBy('TGL_MULAI_LESSON_PLAN', 'desc')
            ->paginate($perPage)
            ->appends($request->query());

        return response()->json([
            'message' => 'Lesson Plan Siswa berhasil diambil',
            'data' => TrLessonPlanResource::collection($trlessons->getCollection()),
            'latest_lesson_plan_id' => $latestLessonPlanId,
            'meta' => [
                'page' => $trlessons->currentPage(),
                'pages' => $trlessons->lastPage(),
                'per_page' => $trlessons->perPage(),
                'total' => $trlessons->total(),
            ],
            'filter_options' => [
                'mapel' => $mapelOptions,
            ],
        ], 200);
    }

    public function showSiswa(TrLessonPlan $lessonPlan, Request $request)
    {
        $lessonPlan->load(['atp', 'mapel', 'kelas']);

        $user = $request->user();

        $kelasIds = $user->siswaKelas()->pluck('ID_KELAS');

        if (!$kelasIds->contains($lessonPlan->ID_KELAS)) {
            return response()->json([
                'message' => 'Tidak punya akses ke lesson plan ini'
            ], 403);
        }

        return response()->json([
            'message' => 'Detail lesson plan berhasil diambil',
            'data' => new TrLessonPlanResource($lessonPlan)
        ], 200);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreTrLessonPlanRequest $request)
    {
        $validated = $request->validated();

        $ownedAtp = $this->resolveOwnedAtp($request, (int) $validated['ID_ATP']);

        if (! $ownedAtp) {
            return response()->json([
                'message' => 'ATP tidak ditemukan atau bukan milik guru yang sedang login.',
            ], 422);
        }

        if ((string) $ownedAtp->guru?->KODE_MAPEL !== (string) $validated['KODE_MAPEL']) {
            return response()->json([
                'message' => 'Mata pelajaran tidak cocok dengan ATP yang dipilih.',
            ], 422);
        }

        $validated['STATUS_LESSON_PLAN'] = 'Menunggu Verifikasi';

        $existingLessonPlan = TrLessonPlan::where('ID_ATP', $validated['ID_ATP'])
            ->where('KODE_MAPEL', $validated['KODE_MAPEL'])
            ->where('ID_KELAS', $validated['ID_KELAS'])
            ->where('TGL_MULAI_LESSON_PLAN', $validated['TGL_MULAI_LESSON_PLAN'])
            ->where('TGL_SELESAI_LESSON_PLAN', $validated['TGL_SELESAI_LESSON_PLAN'])
            ->where('MATERI_PELAJARAN', $validated['MATERI_PELAJARAN'])
            ->first();

        if ($existingLessonPlan) {
            return response()->json([
                'message' => 'Lesson plan sudah ada',
                'data'    => new TrLessonPlanResource($existingLessonPlan),
            ], 400);
        }

        $validated['ID_LESSON_PLAN'] = AutoIncrementManual::generateId('tr_lesson_plan', 'ID_LESSON_PLAN');
        $trlessonPlan = TrLessonPlan::create($validated);
        $trlessonPlan->load(['atp', 'mapel', 'kelas', 'validator']);

        return response()->json([
            'message' => 'Lesson plan berhasil dibuat',
            'data'    => new TrLessonPlanResource($trlessonPlan),
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Request $request, TrLessonPlan $lessonPlan)
    {
        if (! $this->userOwnsLessonPlan($request, $lessonPlan)) {
            return response()->json([
                'message' => 'Tidak punya akses ke lesson plan ini.',
            ], 403);
        }

        $lessonPlan->load(['atp', 'mapel', 'kelas', 'validator']);
        return response()->json([
            'message' => 'Detail lesson plan',
            'data'    => new TrLessonPlanResource($lessonPlan),
        ], 200);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateTrLessonPlanRequest $request, TrLessonPlan $lessonPlan)
    {
        if (! $this->userOwnsLessonPlan($request, $lessonPlan)) {
            return response()->json([
                'message' => 'Tidak punya akses untuk mengubah lesson plan ini.',
            ], 403);
        }

        if (! in_array($lessonPlan->STATUS_LESSON_PLAN, ['Menunggu', 'Draft', 'Revisi', 'Menunggu Verifikasi'], true)) {
            return response()->json([
                'message' => 'Lesson Plan hanya bisa diedit saat berstatus Draft, Revisi, atau Menunggu Verifikasi.',
                'data' => new TrLessonPlanResource($lessonPlan),
            ], 400);
        }

        $validated = $request->validated();

        $resolvedAtpId = (int) ($validated['ID_ATP'] ?? $lessonPlan->ID_ATP);
        $resolvedMapel = (string) ($validated['KODE_MAPEL'] ?? $lessonPlan->KODE_MAPEL);

        $ownedAtp = $this->resolveOwnedAtp($request, $resolvedAtpId);

        if (! $ownedAtp) {
            return response()->json([
                'message' => 'ATP tidak ditemukan atau bukan milik guru yang sedang login.',
            ], 422);
        }

        if ((string) $ownedAtp->guru?->KODE_MAPEL !== $resolvedMapel) {
            return response()->json([
                'message' => 'Mata pelajaran tidak cocok dengan ATP yang dipilih.',
            ], 422);
        }

        if (in_array($lessonPlan->STATUS_LESSON_PLAN, ['Revisi', 'Draft', 'Menunggu'], true)) {
            $validated['STATUS_LESSON_PLAN'] = 'Menunggu Verifikasi';
        }

        $lessonPlan->update($validated);
        $lessonPlan->load(['atp', 'mapel', 'kelas', 'validator']);

        return response()->json([
            'message' => 'Lesson plan berhasil diedit',
            'data'    => new TrLessonPlanResource($lessonPlan),
        ], 200);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Request $request, TrLessonPlan $lessonPlan)
    {
        if (! $this->userOwnsLessonPlan($request, $lessonPlan)) {
            return response()->json([
                'message' => 'Tidak punya akses untuk menghapus lesson plan ini.',
            ], 403);
        }

        if ($this->isLessonPlanVerified($lessonPlan->STATUS_LESSON_PLAN)) {
            return response()->json([
                'message' => 'Lesson Plan tidak bisa dihapus, status sudah terverifikasi!',
            ], 400);
        }

        $lessonPlan->delete();

        return response()->json([
            'message' => 'Lesson plan berhasil dihapus',
        ], 200);
    }

    //Mencari lesson plan berdasarkan MATERI_PELAJARAN
    public function search(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100, 1000];
        $perPage = $request->integer('per_page', 10);

        $user = $request->user();
        $role = $this->currentRoleName($request);
        $isSiswa = $role === 'Siswa';
        $keyword = trim((string) $request->input('keyword', ''));

        if ($isSiswa) {
            $kelasIds = $user->siswaKelas()->pluck('ID_KELAS');

            if ($kelasIds->isEmpty()) {
                return response()->json([
                    'message' => 'Siswa belum memiliki kelas',
                    'data' => [],
                    'meta' => [
                        'page' => 1,
                        'pages' => 1,
                        'per_page' => $perPage,
                        'total' => 0,
                    ],
                ], 404);
            }

            $baseQuery = TrLessonPlan::query()
                ->whereIn('ID_KELAS', $kelasIds)
                ->whereIn('STATUS_LESSON_PLAN', $this->lessonPlanStatusVariants('Disetujui'));

            $trlessonPlan = TrLessonPlan::with(['atp', 'mapel', 'kelas'])
                ->whereIn('ID_KELAS', $kelasIds)
                ->whereIn('STATUS_LESSON_PLAN', $this->lessonPlanStatusVariants('Disetujui'));

            if ($keyword !== '') {
                $trlessonPlan->where(function ($query) use ($keyword) {
                    $query->where('MATERI_PELAJARAN', 'like', "%{$keyword}%")
                        ->orWhereHas('mapel', function ($mapelQuery) use ($keyword) {
                            $mapelQuery->where('NAMA_MAPEL', 'like', "%{$keyword}%");
                        })
                        ->orWhereHas('kelas', function ($kelasQuery) use ($keyword) {
                            $kelasQuery->where('KODE_KELAS', 'like', "%{$keyword}%");
                        });
                });
            }

            if ($request->boolean('is_rekap')) {
                $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '<', now());
            } else {
                $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '>=', now()->startOfDay());
            }

            if ($request->filled('KODE_MAPEL')) {
                $trlessonPlan->where('KODE_MAPEL', $request->KODE_MAPEL);
            }

            if ($request->TGL_MULAI_LESSON_PLAN) {
                $trlessonPlan->where('TGL_MULAI_LESSON_PLAN', '>=', $request->TGL_MULAI_LESSON_PLAN);
            }

            if ($request->TGL_SELESAI_LESSON_PLAN) {
                $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '<=', $request->TGL_SELESAI_LESSON_PLAN);
            }

            if (!in_array($perPage, $allowedPerPage, true)) {
                $perPage = 10;
            }

            $mapelOptions = (clone $baseQuery)
                ->with('mapel')
                ->get()
                ->map(function ($item) {
                    return [
                        'value' => (string) $item->KODE_MAPEL,
                        'label' => $item->mapel?->NAMA_MAPEL ?? (string) $item->KODE_MAPEL,
                    ];
                })
                ->unique('value')
                ->sortBy('label', SORT_NATURAL | SORT_FLAG_CASE)
                ->values();

            $trlessons = $trlessonPlan
                ->orderBy('TGL_MULAI_LESSON_PLAN', 'desc')
                ->paginate($perPage)
                ->appends($request->query());

            return response()->json([
                'message' => 'Data Lesson Plan ditemukan',
                'data' => TrLessonPlanResource::collection($trlessons->getCollection()),
                'meta' => [
                    'page' => $trlessons->currentPage(),
                    'pages' => $trlessons->lastPage(),
                    'per_page' => $trlessons->perPage(),
                    'total' => $trlessons->total(),
                ],
                'filter_options' => [
                    'mapel' => $mapelOptions,
                ],
            ], 200);
        }

        $isGlobalView = $this->isLessonPlanGlobalViewRole($request);
        $guruMapel = $isGlobalView ? null : $user?->guruMapel();

        if (! $isGlobalView && !$guruMapel) {
            return response()->json([
                'message' => 'Belum ada Guru Mapel',
                'data' => null,
                'meta' => [
                    'page' => 1,
                    'pages' => 1,
                    'per_page' => $perPage,
                    'total' => 0,
                ],
            ], 404);
        }

        // hanya ambil lesson plan berdasarkan mapel yang diampu guru yang sedang login
        $kodeMapel = $isGlobalView ? collect() : $guruMapel->pluck('KODE_MAPEL');

        $trlessonPlan = TrLessonPlan::with(['atp', 'mapel', 'kelas', 'validator']);

        if (! $isGlobalView) {
            $trlessonPlan->whereIn('KODE_MAPEL', $kodeMapel);
        }

        if ($keyword !== '') {
            $trlessonPlan->where(function ($q) use ($keyword) {
                $q->where('MATERI_PELAJARAN', 'like', '%' . $keyword . '%')
                    ->orWhere('STATUS_LESSON_PLAN', 'like', '%' . $keyword . '%')
                    ->orWhereHas('mapel', function ($mapelQuery) use ($keyword) {
                        $mapelQuery->where('NAMA_MAPEL', 'like', "%{$keyword}%")
                            ->orWhere('KODE_MAPEL', 'like', "%{$keyword}%");
                    })
                    ->orWhereHas('kelas', function ($kelasQuery) use ($keyword) {
                        $kelasQuery->where('KODE_KELAS', 'like', "%{$keyword}%");
                    });
            });
        }

        $trlessonPlan->orderBy('ID_LESSON_PLAN', 'desc');

        $this->applyLessonPlanStatusFilter($trlessonPlan, $request->STATUS_LESSON_PLAN);

        if ($request->boolean('is_rekap')) {
            $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '<', now());
        }

        if ($request->TGL_MULAI_LESSON_PLAN) {
            $trlessonPlan->where('TGL_MULAI_LESSON_PLAN', '>=', $request->TGL_MULAI_LESSON_PLAN);
        }

        if ($request->TGL_SELESAI_LESSON_PLAN) {
            $trlessonPlan->where('TGL_SELESAI_LESSON_PLAN', '<=', $request->TGL_SELESAI_LESSON_PLAN);
        }

        // if($request->RANGE_TANGGAL){
        //     $rangeTanggal = $request->RANGE_TANGGAL; 

        //     $trlessonPlan->where('TGL_MULAI_LESSON_PLAN', '<=', $rangeTanggal)
        //                  ->where('TGL_SELESAI_LESSON_PLAN', '>=', $rangeTanggal); 
        // }

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $trlessonPlan = $trlessonPlan->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Lesson Plan ditemukan',
            'data'    => TrLessonPlanResource::collection($trlessonPlan->getCollection()),
            'meta' => [
                'page' => $trlessonPlan->currentPage(),
                'pages' => $trlessonPlan->lastPage(),
                'per_page' => $trlessonPlan->perPage(),
                'total' => $trlessonPlan->total(),
            ],
        ], 200);
    }

    public function exportRekap(Request $request)
    {
        $keyword = trim((string) $request->input('keyword', ''));

        $query = TrLessonPlan::with(['atp', 'mapel', 'kelas', 'validator'])
            ->whereIn('STATUS_LESSON_PLAN', $this->lessonPlanStatusVariants('Disetujui'))
            ->where('TGL_SELESAI_LESSON_PLAN', '<', now())
            ->orderBy('TGL_SELESAI_LESSON_PLAN', 'desc')
            ->orderBy('ID_LESSON_PLAN', 'desc');

        $this->applyLessonPlanOwnerScope($query, $request);

        if ($keyword !== '') {
            $query->where(function ($q) use ($keyword) {
                $q->where('MATERI_PELAJARAN', 'like', "%{$keyword}%")
                    ->orWhereHas('mapel', function ($mapelQuery) use ($keyword) {
                        $mapelQuery->where('NAMA_MAPEL', 'like', "%{$keyword}%")
                            ->orWhere('KODE_MAPEL', 'like', "%{$keyword}%");
                    })
                    ->orWhereHas('kelas', function ($kelasQuery) use ($keyword) {
                        $kelasQuery->where('KODE_KELAS', 'like', "%{$keyword}%");
                    });
            });
        }

        if ($request->filled('TGL_MULAI_LESSON_PLAN')) {
            $query->where('TGL_SELESAI_LESSON_PLAN', '>=', $request->TGL_MULAI_LESSON_PLAN);
        }

        if ($request->filled('TGL_SELESAI_LESSON_PLAN')) {
            $query->where('TGL_SELESAI_LESSON_PLAN', '<=', $request->TGL_SELESAI_LESSON_PLAN);
        }

        $rows = $query->get();

        if ($rows->isEmpty()) {
            return response()->json([
                'message' => 'Data rekap lesson plan tidak tersedia untuk diunduh.',
            ], 404);
        }

        return (new \App\Exports\RekapLessonPlanPdf($rows))->download('rekap-lesson-plan.pdf');
    }

    public function exportRekapSiswa(Request $request)
    {
        $user = $request->user();
        $kelasIds = $user->siswaKelas()->pluck('ID_KELAS');

        if ($kelasIds->isEmpty()) {
            return response()->json([
                'message' => 'Siswa belum memiliki kelas.',
            ], 404);
        }

        $keyword = trim((string) $request->input('keyword', ''));

        $query = TrLessonPlan::with(['atp', 'mapel', 'kelas'])
            ->whereIn('ID_KELAS', $kelasIds)
            ->whereIn('STATUS_LESSON_PLAN', $this->lessonPlanStatusVariants('Disetujui'))
            ->where('TGL_SELESAI_LESSON_PLAN', '<', now())
            ->orderBy('TGL_SELESAI_LESSON_PLAN', 'desc')
            ->orderBy('ID_LESSON_PLAN', 'desc');

        if ($keyword !== '') {
            $query->where(function ($q) use ($keyword) {
                $q->where('MATERI_PELAJARAN', 'like', "%{$keyword}%")
                    ->orWhereHas('mapel', function ($mapelQuery) use ($keyword) {
                        $mapelQuery->where('NAMA_MAPEL', 'like', "%{$keyword}%");
                    })
                    ->orWhereHas('kelas', function ($kelasQuery) use ($keyword) {
                        $kelasQuery->where('KODE_KELAS', 'like', "%{$keyword}%");
                    });
            });
        }

        if ($request->filled('TGL_MULAI_LESSON_PLAN')) {
            $query->where('TGL_SELESAI_LESSON_PLAN', '>=', $request->TGL_MULAI_LESSON_PLAN);
        }

        if ($request->filled('TGL_SELESAI_LESSON_PLAN')) {
            $query->where('TGL_SELESAI_LESSON_PLAN', '<=', $request->TGL_SELESAI_LESSON_PLAN);
        }

        $rows = $query->get();

        if ($rows->isEmpty()) {
            return response()->json([
                'message' => 'Data rekap lesson plan tidak tersedia untuk diunduh.',
            ], 404);
        }

        return (new \App\Exports\RekapLessonPlanPdf($rows))->download('rekap-lesson-plan-siswa.pdf');
    }

    //Validasi Lesson Plan
    public function validasiLP(ValidateTrLessonPlanRequest $request, TrLessonPlan $lessonPlan)
    {
        if (! str_contains(strtolower($this->currentRoleName($request)), 'kepala sekolah')) {
            return response()->json([
                'message' => 'Hanya kepala sekolah yang dapat memverifikasi lesson plan.',
            ], 403);
        }

        if ($this->isLessonPlanVerified($lessonPlan->STATUS_LESSON_PLAN)) {
            return response()->json([
                'message' => 'Lesson plan sudah diproses sebelumnya!',
                'data'    => new TrLessonPlanResource($lessonPlan),
            ], 400);
        }

        $status = $request->validated()['STATUS_LESSON_PLAN'];

        $lessonPlan->update([
            'STATUS_LESSON_PLAN' => $status,
            'NIP_VALIDATOR_LESSON_PLAN' => $request->user()?->NIP_KARYAWAN,
        ]);

        $lessonPlan->load(['atp', 'mapel', 'kelas', 'validator']);

        return response()->json([
            'message' => $status === 'Ditolak'
                ? 'Lesson plan berhasil ditolak'
                : 'Lesson plan berhasil diverifikasi',
            'data'    => new TrLessonPlanResource($lessonPlan),
        ], 200);
    }



    //      /**
    //      * 141. Notifikasi Lesson Plan Baru
    //      * Trigger otomatis saat status lesson plan menjadi "Terverifikasi"
    //      */
    //     public function validateLessonPlan(Request $request, TrLessonPlan $trLessonPlan)
    // {
    //     $request->validate([
    //         'NIP_VALIDATOR_LESSON_PLAN' => 'nullable|string|max:50',
    //     ]);

    //     if ($trLessonPlan->STATUS_LESSON_PLAN === 'Validated') {
    //         $trLessonPlan->load(['atp', 'mapel', 'kelas']);

    //         return response()->json([
    //             'message' => 'Lesson plan sudah tervalidasi sebelumnya',
    //             'data' => $trLessonPlan,
    //             'notification' => $this->buildValidatedNotification($trLessonPlan),
    //         ], 200);
    //     }

    //     $validatorNip = $request->input('NIP_VALIDATOR_LESSON_PLAN');

    //     $trLessonPlan->update([
    //         'STATUS_LESSON_PLAN' => 'Validated',
    //         'NIP_VALIDATOR_LESSON_PLAN' => $validatorNip,
    //     ]);

    //     $trLessonPlan->load(['atp', 'mapel', 'kelas']);

    //     return response()->json([
    //         'message' => 'Lesson plan berhasil divalidasi',
    //         'data' => $trLessonPlan,
    //         'notification' => $this->buildValidatedNotification($trLessonPlan),
    //     ], 200);
    // }

    //     /**
    //      * Payload notifikasi saat lesson plan tervalidasi
    //      */
    //     private function buildValidatedNotification(TrLessonPlan $trLessonPlan): array
    //     {
    //         return [
    //             'type' => 'LESSON_PLAN_VALIDATED',
    //             'title' => 'Lesson Plan Baru Tervalidasi',
    //             'message' => 'Lesson Plan untuk mapel '
    //                 . ($trLessonPlan->mapel->NAMA_MAPEL ?? '-')
    //                 . ' kelas '
    //                 . ($trLessonPlan->kelas->NAMA_KELAS ?? '-')
    //                 . ' dengan materi "'
    //                 . ($trLessonPlan->MATERI_PELAJARAN ?? '-')
    //                 . '" telah divalidasi.',
    //             'lesson_plan' => [
    //                 'ID_LESSON_PLAN' => $trLessonPlan->ID_LESSON_PLAN,
    //                 'MATERI_PELAJARAN' => $trLessonPlan->MATERI_PELAJARAN,
    //                 'STATUS_LESSON_PLAN' => $trLessonPlan->STATUS_LESSON_PLAN,
    //                 'TGL_MULAI_LESSON_PLAN' => $trLessonPlan->TGL_MULAI_LESSON_PLAN,
    //                 'TGL_SELESAI_LESSON_PLAN' => $trLessonPlan->TGL_SELESAI_LESSON_PLAN,
    //                 'KODE_MAPEL' => $trLessonPlan->KODE_MAPEL,
    //                 'NAMA_MAPEL' => $trLessonPlan->mapel->NAMA_MAPEL ?? null,
    //                 'ID_KELAS' => $trLessonPlan->ID_KELAS,
    //                 'NAMA_KELAS' => $trLessonPlan->kelas->NAMA_KELAS ?? null,
    //                 'NIP_VALIDATOR_LESSON_PLAN' => $trLessonPlan->NIP_VALIDATOR_LESSON_PLAN,
    //             ],
    //         ];
    //     }
}
