<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Models\Kurikulum\ModulAjar;
use App\Services\AiLlmService;
use Illuminate\Http\Request;
use RuntimeException;

class RecommendationController extends Controller
{
    public function formOptions(Request $request)
    {
        $guruMapelIds = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();

        if ($guruMapelIds->isEmpty()) {
            return response()->json([
                'message' => 'Belum ada mapel yang terhubung ke guru ini',
                'data' => [],
            ], 200);
        }

        $selectedGuruMapelId = $request->filled('ID_GURU_MAPEL')
            ? (int) $request->input('ID_GURU_MAPEL')
            : null;

        if ($selectedGuruMapelId && ! $guruMapelIds->contains($selectedGuruMapelId)) {
            return response()->json([
                'message' => 'Guru mapel yang dipilih tidak valid untuk pengguna saat ini.',
                'data' => [],
            ], 422);
        }

        $modulRows = ModulAjar::with('kktps.atp.guru.mapel')
            ->whereNotNull('JUDUL_MODUL')
            ->whereHas('kktps.atp', function ($query) use ($guruMapelIds, $selectedGuruMapelId) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapelIds->all());

                if ($selectedGuruMapelId) {
                    $query->where('ID_GURU_MAPEL', $selectedGuruMapelId);
                }
            })
            ->orderBy('ID_MODUL_AJAR')
            ->get();

        $groupedMapel = $modulRows
            ->filter(function ($item) {
                return filled(optional(optional(optional(optional($item->kktp)->atp)->guru)->mapel)->KODE_MAPEL);
            })
            ->groupBy(function ($item) {
                return $item->kktp->atp->guru->mapel->KODE_MAPEL;
            })
            ->map(function ($items) {
                $first = $items->first();
                $mapel = $first->kktp->atp->guru->mapel;

                return [
                    'KODE_MAPEL' => $mapel->KODE_MAPEL,
                    'NAMA_MAPEL' => $mapel->NAMA_MAPEL,
                    'FASE' => $mapel->FASE,
                    'SEMESTER_MAPEL' => optional($mapel->tahunAjaran)->SEMESTER,
                    'ID_GURU_MAPEL' => $first->kktp->atp->ID_GURU_MAPEL,
                    'kandidat_materi' => $items
                        ->pluck('JUDUL_MODUL')
                        ->filter()
                        ->unique()
                        ->values(),
                ];
            })
            ->values();

        return response()->json([
            'message' => 'Opsi rekomendasi materi berhasil diambil',
            'data' => $groupedMapel,
        ], 200);
    }

    public function recommend(Request $request, AiLlmService $aiLlmService)
    {
        $guruMapelIds = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();

        $validated = $request->validate([
            'ID_GURU_MAPEL' => 'nullable|integer',
            'KODE_MAPEL' => 'required|string|max:50',
            'mata_pelajaran' => 'required|string|max:255',
            'fase' => 'required|string|max:20',
            'semester' => 'required|string|max:50',
            'ambang_kktp' => 'required|numeric',
            'jumlah_tuntas' => 'required|integer|min:0',
            'jumlah_belum_tuntas' => 'required|integer|min:0',
            'kandidat_materi' => 'required|array|min:1',
            'kandidat_materi.*' => 'required|string|max:255',
        ]);

        if (! empty($validated['ID_GURU_MAPEL']) && ! $guruMapelIds->contains((int) $validated['ID_GURU_MAPEL'])) {
            return response()->json([
                'message' => 'Guru mapel yang dipilih tidak valid untuk pengguna saat ini.',
            ], 422);
        }

        $allowedMapel = ModulAjar::with('kktps.atp.guru.mapel')
            ->whereNotNull('JUDUL_MODUL')
            ->whereHas('kktps.atp', function ($query) use ($guruMapelIds, $validated) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapelIds->all());

                if (! empty($validated['ID_GURU_MAPEL'])) {
                    $query->where('ID_GURU_MAPEL', (int) $validated['ID_GURU_MAPEL']);
                }
            })
            ->get()
            ->filter(function ($item) {
                return filled(optional(optional(optional(optional($item->kktp)->atp)->guru)->mapel)->KODE_MAPEL);
            })
            ->groupBy(function ($item) {
                return $item->kktp->atp->guru->mapel->KODE_MAPEL;
            })
            ->map(function ($items) {
                return $items->pluck('JUDUL_MODUL')->filter()->unique()->values()->all();
            });

        $allowedCandidates = $allowedMapel->get($validated['KODE_MAPEL'], []);
        $submittedCandidates = collect($validated['kandidat_materi'])->unique()->values()->all();

        if (empty($allowedCandidates)) {
            return response()->json([
                'message' => 'Mapel ini tidak memiliki kandidat materi untuk guru yang sedang login.',
            ], 422);
        }

        if ($submittedCandidates !== array_values(array_intersect($submittedCandidates, $allowedCandidates))) {
            return response()->json([
                'message' => 'Kandidat materi tidak valid untuk mapel yang dipilih.',
            ], 422);
        }

        unset($validated['ID_GURU_MAPEL'], $validated['KODE_MAPEL']);

        try {
            $result = $aiLlmService->recommendMaterial($validated);
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 502);
        }

        return response()->json([
            'message' => 'Rekomendasi materi berhasil dibuat',
            'data' => $result,
        ], 200);
    }
}
