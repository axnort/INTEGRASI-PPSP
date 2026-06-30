<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreTrJadwalRequest;
use App\Http\Requests\Kurikulum\UpdateTrJadwalRequest;
use App\Http\Resources\Kurikulum\TrJadwalResource;
use App\Models\Kurikulum\GuruMapel;
use App\Models\Kurikulum\TrJabatan;
use App\Models\Kurikulum\TrJadwal;
use App\Services\AutoIncrementManual;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TrJadwalController extends Controller
{
    private const DAY_NAMES = [
        1 => 'Senin',
        2 => 'Selasa',
        3 => 'Rabu',
        4 => 'Kamis',
        5 => 'Jumat',
        6 => 'Sabtu',
        7 => 'Minggu',
    ];
    private const REPEAT_MODES = ['none', 'daily', 'weekly'];
    private const APPLY_SCOPES = ['single', 'series'];

    public function index(Request $request)
    {
        $validated = $request->validate([
            'TGL_ACUAN' => 'nullable|date',
            'ID_PROG_KEAHLIAN' => 'nullable|integer|exists:ref_program_keahlian,ID_PROG_KEAHLIAN',
        ]);

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        $query = $this->applyActiveFilter(TrJadwal::with([
            'kelas',
            'kelas.programKeahlian',
            'kelas.tingkat',
            'mapel.programKeahlian',
            'mapel.tingkat',
            'karyawan',
            'presensi.siswaKelas.kelas'
        ]));

        $weekStart = null;
        $weekEnd = null;

        if (! $request->boolean('all_records')) {
            [$weekStart, $weekEnd] = $this->resolveWeekRange($validated['TGL_ACUAN'] ?? null);
            $query->whereBetween('TGL_JADWAL', [
                $weekStart->toDateString(),
                $weekEnd->toDateString(),
            ]);
        }

        // FILTER
        if ($request->HARI_JADWAL) {
            $query->where('HARI_JADWAL', $request->HARI_JADWAL);
        }

        if ($request->boolean('by_guru')) {
            $nipKaryawan = $request->NIP_KARYAWAN
                ?? $request->user()?->NIP_KARYAWAN
                ?? $request->user()?->nip;

            if ($nipKaryawan) {
                $query->where('NIP_KARYAWAN', $nipKaryawan);
            }
        } elseif ($request->NIP_KARYAWAN) {
            $query->where('NIP_KARYAWAN', $request->NIP_KARYAWAN);
        }

        if ($request->KODE_MAPEL) {
            $query->where('KODE_MAPEL', $request->KODE_MAPEL);
        }

        if ($request->filled('ID_PROG_KEAHLIAN')) {
            $query->whereHas('mapel', function ($mapelQuery) use ($request) {
                $mapelQuery->where('ID_PROG_KEAHLIAN', $request->ID_PROG_KEAHLIAN);
            });
        }

        if ($request->ID_KELAS) {
            $query->where('ID_KELAS', $request->ID_KELAS);
        } elseif ($request->KODE_KELAS) {
            $query->whereHas('kelas', function ($q) use ($request) {
                $q->where('KODE_KELAS', $request->KODE_KELAS);
            });
        }

        // SORT
        $query->orderBy('TGL_JADWAL', 'asc')
              ->orderBy('JAM_MULAI_MAPEL', 'asc')
              ->orderBy('ID_KELAS', 'asc');

        // VALIDASI per_page
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $data = $query->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data jadwal berhasil diambil',
            'data' => TrJadwalResource::collection($data->getCollection()),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
                'week_start' => $weekStart?->toDateString(),
                'week_end' => $weekEnd?->toDateString(),
            ],
        ]);
    }

    public function store(StoreTrJadwalRequest $request)
    {
        $validated = $request->validated();

        $repeatMode = $this->normalizeRepeatMode($validated['REPEAT_MODE'] ?? null);
        $repeatUntil = $validated['REPEAT_UNTIL'] ?? null;
        $repeatDays = $this->normalizeRepeatDays($validated['REPEAT_DAYS'] ?? []);

        if ($error = $this->validateRepeatConfiguration(
            $repeatMode,
            $validated['TGL_JADWAL'],
            $repeatUntil,
            $repeatDays,
        )) {
            return response()->json(['message' => $error], 422);
        }

        $occurrences = $this->buildCreateOccurrences(
            $validated,
            $repeatMode,
            $repeatUntil,
            $repeatDays,
        );

        if (!$occurrences) {
            return response()->json([
                'message' => 'Tidak ada jadwal yang dapat dibuat dari konfigurasi repeat tersebut.',
            ], 422);
        }

        foreach ($occurrences as $occurrence) {
            if ($conflict = $this->findScheduleConflict($occurrence)) {
                return response()->json([
                    'message' => $this->formatConflictMessage($conflict, $occurrence['TGL_JADWAL']),
                ], 422);
            }
        }

        $createdRows = DB::transaction(function () use ($occurrences) {
            $items = [];
            foreach ($occurrences as $occurrence) {
                $occurrence['ID_TR_JADWAL'] = AutoIncrementManual::generateId('tr_jadwal', 'ID_TR_JADWAL');
                $item = TrJadwal::create($occurrence);
                $item->load(['kelas.programKeahlian', 'kelas.tingkat', 'mapel.programKeahlian', 'mapel.tingkat', 'karyawan']);
                $items[] = $item;
            }

            $firstOccurrence = $occurrences[0] ?? null;
            if ($firstOccurrence) {
                $this->assignGuruMapel(
                    (string) ($firstOccurrence['NIP_KARYAWAN'] ?? ''),
                    (string) ($firstOccurrence['KODE_MAPEL'] ?? ''),
                );
            }

            return collect($items);
        });

        $message = $createdRows->count() > 1
            ? "Seri jadwal berhasil ditambahkan ({$createdRows->count()} jadwal)."
            : 'Jadwal berhasil ditambahkan';

        return response()->json([
            'message' => $message,
            'data' => $createdRows->count() === 1
                ? new TrJadwalResource($createdRows->first())
                : TrJadwalResource::collection($createdRows->values()),
            'meta' => [
                'created_count' => $createdRows->count(),
                'repeat_group' => $createdRows->first()?->REPEAT_GROUP,
            ],
        ], 201);
    }

    public function show(TrJadwal $trJadwal)
    {
        if ((int) $trJadwal->IS_DELETE === 1) {
            return response()->json([
                'message' => 'Detail jadwal tidak ditemukan',
            ], 404);
        }

        $trJadwal->load([
            'kelas.programKeahlian',
            'kelas.tingkat',
            'mapel.programKeahlian',
            'mapel.tingkat',
            'karyawan',
            'presensi.siswaKelas.kelas',
        ]);

        return response()->json([
            'message' => 'Detail jadwal berhasil diambil',
            'data' => new TrJadwalResource($trJadwal),
        ]);
    }

    public function update(UpdateTrJadwalRequest $request, TrJadwal $trJadwal)
    {
        if ((int) $trJadwal->IS_DELETE === 1) {
            return response()->json([
                'message' => 'Jadwal tidak ditemukan atau sudah dihapus.',
            ], 404);
        }

        $validated = $request->validated();
        $applyScope = $this->normalizeApplyScope(
            $validated['APPLY_SCOPE'] ?? null,
            (int) $trJadwal->IS_REPEAT === 1 && !empty($trJadwal->REPEAT_GROUP),
        );

        if ($applyScope === 'series') {
            $seriesRows = $this->applyActiveFilter(TrJadwal::query())
                ->where('REPEAT_GROUP', $trJadwal->REPEAT_GROUP)
                ->orderBy('TGL_JADWAL', 'asc')
                ->orderBy('JAM_MULAI_MAPEL', 'asc')
                ->get();

            if ($seriesRows->isEmpty()) {
                return response()->json([
                    'message' => 'Seri jadwal tidak ditemukan.',
                ], 404);
            }

            $ignoreIds = $seriesRows->pluck('ID_TR_JADWAL')->all();
            $seriesPayloads = $this->buildSeriesUpdatePayloads($seriesRows, $trJadwal, $validated);

            foreach ($seriesPayloads as $payload) {
                if ($conflict = $this->findScheduleConflict($payload['data'], $ignoreIds)) {
                    return response()->json([
                        'message' => $this->formatConflictMessage($conflict, $payload['data']['TGL_JADWAL']),
                    ], 422);
                }
            }

            DB::transaction(function () use ($seriesPayloads) {
                foreach ($seriesPayloads as $payload) {
                    $payload['row']->update($payload['data']);
                }

                $uniquePairs = collect($seriesPayloads)
                    ->map(fn ($payload) => [
                        'NIP_KARYAWAN' => (string) ($payload['data']['NIP_KARYAWAN'] ?? ''),
                        'KODE_MAPEL' => (string) ($payload['data']['KODE_MAPEL'] ?? ''),
                    ])
                    ->filter(fn ($pair) => $pair['NIP_KARYAWAN'] !== '' && $pair['KODE_MAPEL'] !== '')
                    ->unique(fn ($pair) => $pair['NIP_KARYAWAN'] . '|' . $pair['KODE_MAPEL']);

                foreach ($uniquePairs as $pair) {
                    $this->assignGuruMapel($pair['NIP_KARYAWAN'], $pair['KODE_MAPEL']);
                }
            });

            $freshRow = TrJadwal::with(['kelas.programKeahlian', 'kelas.tingkat', 'mapel.programKeahlian', 'mapel.tingkat', 'karyawan'])
                ->find($trJadwal->ID_TR_JADWAL);

            return response()->json([
                'message' => "Seri jadwal berhasil diupdate ({$seriesRows->count()} jadwal).",
                'data' => new TrJadwalResource($freshRow),
                'meta' => [
                    'updated_count' => $seriesRows->count(),
                    'apply_scope' => 'series',
                ],
            ]);
        }

        $scheduleData = array_merge($trJadwal->toArray(), $validated);
        $scheduleData['HARI_JADWAL'] = $this->deriveDayName($scheduleData['TGL_JADWAL'] ?? null);

        if ($conflict = $this->findScheduleConflict($scheduleData, [$trJadwal->ID_TR_JADWAL])) {
            return response()->json([
                'message' => $this->formatConflictMessage($conflict, $scheduleData['TGL_JADWAL']),
            ], 422);
        }

        DB::transaction(function () use ($trJadwal, $validated, $scheduleData) {
            $trJadwal->update(array_merge($validated, [
                'HARI_JADWAL' => $scheduleData['HARI_JADWAL'],
            ]));

            $this->assignGuruMapel(
                (string) ($scheduleData['NIP_KARYAWAN'] ?? ''),
                (string) ($scheduleData['KODE_MAPEL'] ?? ''),
            );
        });

        $trJadwal->load(['kelas.programKeahlian', 'kelas.tingkat', 'mapel.programKeahlian', 'mapel.tingkat', 'karyawan']);

        return response()->json([
            'message' => 'Jadwal berhasil diupdate',
            'data' => new TrJadwalResource($trJadwal),
            'meta' => [
                'updated_count' => 1,
                'apply_scope' => 'single',
            ],
        ]);
    }

    public function destroy(Request $request, TrJadwal $trJadwal)
    {
        if ((int) $trJadwal->IS_DELETE === 1) {
            return response()->json([
                'message' => 'Jadwal tidak ditemukan atau sudah dihapus.',
            ], 404);
        }

        $applyScope = $this->normalizeApplyScope(
            $request->input('APPLY_SCOPE'),
            (int) $trJadwal->IS_REPEAT === 1 && !empty($trJadwal->REPEAT_GROUP),
        );

        if ($applyScope === 'series') {
            $updatedCount = $this->applyActiveFilter(TrJadwal::query())
                ->where('REPEAT_GROUP', $trJadwal->REPEAT_GROUP)
                ->update([
                    'IS_DELETE' => 1,
                ]);

            return response()->json([
                'message' => "Seri jadwal berhasil dihapus ({$updatedCount} jadwal).",
                'meta' => [
                    'deleted_count' => $updatedCount,
                    'apply_scope' => 'series',
                ],
            ]);
        }

        $trJadwal->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Jadwal berhasil dihapus',
            'meta' => [
                'deleted_count' => 1,
                'apply_scope' => 'single',
            ],
        ]);
    }

    public function search(Request $request)
    {
        $keyword = $request->keyword;

        $query = $this->applyActiveFilter(TrJadwal::with([
            'kelas',
            'kelas.programKeahlian',
            'kelas.tingkat',
            'mapel.programKeahlian',
            'mapel.tingkat',
            'karyawan',
            'presensi.siswaKelas.kelas',
        ]))
        ->where(function ($q) use ($keyword) {
            $q->where('HARI_JADWAL', 'like', "%$keyword%")
              ->orWhere('RUANGAN_MAPEL', 'like', "%$keyword%")
              ->orWhereHas('kelas', fn ($kelas) => $kelas->where('KODE_KELAS', 'like', "%$keyword%"))
              ->orWhereHas('mapel', fn($m) => $m->where('NAMA_MAPEL', 'like', "%$keyword%"))
              ->orWhereHas('karyawan', fn($k) => $k->where('NAMA_KARYAWAN', 'like', "%$keyword%"));
        });

        $data = $query->paginate(10);

        return response()->json([
            'message' => 'Data jadwal ditemukan',
            'data' => TrJadwalResource::collection($data->getCollection()),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
        ]);
    }

    private function findScheduleConflict(array $data, array $ignoreIds = [])
    {
        $baseQuery = $this->applyActiveFilter(TrJadwal::query())
            ->whereDate('TGL_JADWAL', $data['TGL_JADWAL'])
            ->where('JAM_MULAI_MAPEL', '<', $data['JAM_SELESAI_MAPEL'])
            ->where('JAM_SELESAI_MAPEL', '>', $data['JAM_MULAI_MAPEL']);

        if ($ignoreIds) {
            $baseQuery->whereNotIn('ID_TR_JADWAL', $ignoreIds);
        }

        if ((clone $baseQuery)->where('ID_KELAS', $data['ID_KELAS'])->exists()) {
            return ['message' => 'Kelas sudah memiliki jadwal pada jam tersebut.'];
        }

        if ((clone $baseQuery)->where('RUANGAN_MAPEL', $data['RUANGAN_MAPEL'])->exists()) {
            return ['message' => 'Ruangan sudah dipakai pada jam tersebut.'];
        }

        if ((clone $baseQuery)->where('NIP_KARYAWAN', $data['NIP_KARYAWAN'])->exists()) {
            return ['message' => 'Guru sudah memiliki jadwal pada jam tersebut.'];
        }

        return null;
    }

    private function normalizeRepeatMode(?string $mode): string
    {
        $normalized = strtolower(trim((string) ($mode ?? 'none')));
        return in_array($normalized, self::REPEAT_MODES, true) ? $normalized : 'none';
    }

    private function normalizeApplyScope(?string $scope, bool $isRepeatSeries): string
    {
        $normalized = strtolower(trim((string) ($scope ?? 'single')));
        if (!$isRepeatSeries) {
            return 'single';
        }

        return in_array($normalized, self::APPLY_SCOPES, true) ? $normalized : 'single';
    }

    private function normalizeRepeatDays(array $repeatDays): array
    {
        return array_values(array_unique(array_filter(array_map(
            fn ($day) => trim((string) $day),
            $repeatDays,
        ))));
    }

    private function validateRepeatConfiguration(
        string $repeatMode,
        string $startDate,
        ?string $repeatUntil,
        array $repeatDays,
    ): ?string {
        if ($repeatMode === 'none') {
            return null;
        }

        if (!$repeatUntil) {
            return 'Tanggal akhir repeat wajib diisi.';
        }

        if ($repeatMode === 'weekly' && empty($repeatDays)) {
            return 'Minimal satu hari wajib dipilih untuk repeat mingguan.';
        }

        $start = CarbonImmutable::parse($startDate);
        $until = CarbonImmutable::parse($repeatUntil);

        if ($until->isBefore($start, 'day')) {
            return 'Tanggal akhir repeat tidak boleh lebih awal dari tanggal jadwal.';
        }

        return null;
    }

    private function buildCreateOccurrences(
        array $validated,
        string $repeatMode,
        ?string $repeatUntil,
        array $repeatDays,
    ): array {
        $occurrenceDates = $this->generateOccurrenceDates(
            $validated['TGL_JADWAL'],
            $repeatMode,
            $repeatUntil,
            $repeatDays,
        );

        $isRepeat = $repeatMode !== 'none';
        $repeatGroupId = $isRepeat ? (string) Str::uuid() : null;

        return array_map(function ($dateValue) use ($validated, $isRepeat, $repeatGroupId) {
            return [
                'ID_KELAS' => $validated['ID_KELAS'],
                'NIP_KARYAWAN' => $validated['NIP_KARYAWAN'],
                'KODE_MAPEL' => $validated['KODE_MAPEL'],
                'TGL_JADWAL' => $dateValue,
                'HARI_JADWAL' => $this->deriveDayName($dateValue),
                'RUANGAN_MAPEL' => $validated['RUANGAN_MAPEL'],
                'JAM_MULAI_MAPEL' => $validated['JAM_MULAI_MAPEL'],
                'JAM_SELESAI_MAPEL' => $validated['JAM_SELESAI_MAPEL'],
                'IS_REPEAT' => $isRepeat ? 1 : 0,
                'REPEAT_GROUP' => $repeatGroupId,
                'IS_DELETE' => 0,
            ];
        }, $occurrenceDates);
    }

    private function generateOccurrenceDates(
        string $startDate,
        string $repeatMode,
        ?string $repeatUntil,
        array $repeatDays,
    ): array {
        $start = CarbonImmutable::parse($startDate)->startOfDay();

        if ($repeatMode === 'none') {
            return [$start->toDateString()];
        }

        $until = CarbonImmutable::parse($repeatUntil)->startOfDay();
        $occurrences = [];

        for ($cursor = $start; !$cursor->isAfter($until, 'day'); $cursor = $cursor->addDay()) {
            if ($repeatMode === 'daily') {
                $occurrences[] = $cursor->toDateString();
                continue;
            }

            if ($repeatMode === 'weekly' && in_array($this->deriveDayName($cursor->toDateString()), $repeatDays, true)) {
                $occurrences[] = $cursor->toDateString();
            }
        }

        return $occurrences;
    }

    private function buildSeriesUpdatePayloads($seriesRows, TrJadwal $referenceRow, array $validated): array
    {
        $baseDateChanged = array_key_exists('TGL_JADWAL', $validated);
        $dayShift = 0;

        if ($baseDateChanged) {
            $originalDate = CarbonImmutable::parse($referenceRow->TGL_JADWAL)->startOfDay();
            $updatedDate = CarbonImmutable::parse($validated['TGL_JADWAL'])->startOfDay();
            $dayShift = $originalDate->diffInDays($updatedDate, false);
        }

        return $seriesRows->map(function ($row) use ($validated, $baseDateChanged, $dayShift) {
            $rowDate = CarbonImmutable::parse($row->TGL_JADWAL)->startOfDay();
            $targetDate = $baseDateChanged ? $rowDate->addDays($dayShift)->toDateString() : $row->TGL_JADWAL;

            return [
                'row' => $row,
                'data' => [
                    'ID_KELAS' => $validated['ID_KELAS'] ?? $row->ID_KELAS,
                    'NIP_KARYAWAN' => $validated['NIP_KARYAWAN'] ?? $row->NIP_KARYAWAN,
                    'KODE_MAPEL' => $validated['KODE_MAPEL'] ?? $row->KODE_MAPEL,
                    'TGL_JADWAL' => $targetDate,
                    'HARI_JADWAL' => $this->deriveDayName($targetDate),
                    'RUANGAN_MAPEL' => $validated['RUANGAN_MAPEL'] ?? $row->RUANGAN_MAPEL,
                    'JAM_MULAI_MAPEL' => $validated['JAM_MULAI_MAPEL'] ?? $row->JAM_MULAI_MAPEL,
                    'JAM_SELESAI_MAPEL' => $validated['JAM_SELESAI_MAPEL'] ?? $row->JAM_SELESAI_MAPEL,
                ],
            ];
        })->all();
    }

    private function formatConflictMessage(array $conflict, string $dateValue): string
    {
        $formattedDate = CarbonImmutable::parse($dateValue)->format('d M Y');
        return "{$conflict['message']} Konflik pada {$formattedDate}.";
    }

    private function assignGuruMapel(string $nipKaryawan, string $kodeMapel): void
    {
        $nipKaryawan = trim($nipKaryawan);
        $kodeMapel = trim($kodeMapel);

        if ($nipKaryawan === '' || $kodeMapel === '') {
            return;
        }

        $this->assignGuruMapelRole($nipKaryawan);

        GuruMapel::firstOrCreate([
            'NIP_KARYAWAN' => $nipKaryawan,
            'KODE_MAPEL' => $kodeMapel,
        ]);
    }

    private function assignGuruMapelRole(string $nipKaryawan): void
    {
        $exists = TrJabatan::where('NIP_KARYAWAN', $nipKaryawan)
            ->whereHas('jabatanStr', function ($query) {
                $query->where('DESKRIPSI_JABATAN', 'Guru');
            })
            ->exists();

        if ($exists) {
            return;
        }

        $roleRequest = Request::create('', 'POST', [
            'NIP_KARYAWAN' => $nipKaryawan,
        ]);

        app(TrJabatanController::class)->addGuruMapel($roleRequest);
    }

    private function applyActiveFilter($query)
    {
        return $query->where(function ($activeQuery) {
            $activeQuery->whereNull('IS_DELETE')
                ->orWhere('IS_DELETE', 0);
        });
    }

    private function resolveWeekRange(?string $referenceDate): array
    {
        $reference = $referenceDate
            ? CarbonImmutable::parse($referenceDate)
            : CarbonImmutable::now();
        $weekStart = $reference->startOfWeek(CarbonImmutable::MONDAY);
        $weekEnd = $weekStart->addDays(5);

        return [$weekStart, $weekEnd];
    }

    private function deriveDayName(?string $date): string
    {
        $parsedDate = CarbonImmutable::parse($date);

        return self::DAY_NAMES[$parsedDate->dayOfWeekIso] ?? $parsedDate->englishDayOfWeek;
    }
}
