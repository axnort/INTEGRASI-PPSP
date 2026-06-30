<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Models\Kurikulum\MstProsem;
use App\Services\AiLlmService;
use Illuminate\Http\Request;
use RuntimeException;

class LessonPlanAiController extends Controller
{
    public function generate(Request $request, AiLlmService $aiLlmService)
    {
        $guruMapelIds = $request->user()?->guruMapel()->pluck('ID_GURU_MAPEL') ?? collect();

        $validated = $request->validate([
            'id_prota_prosem' => 'required|integer|exists:mst_prosem,ID_PROSEM',
            'kelas' => 'required|string|max:100',
            'tahun_ajaran' => 'nullable|string|max:50',
            'semester' => 'nullable|string|max:50',
            'bulan' => 'nullable',
            'minggu' => 'nullable',
            'tanggal_mulai' => 'required|date',
            'tanggal_selesai' => 'required|date|after_or_equal:tanggal_mulai',
        ]);

        $protaProsem = MstProsem::with(['prota.atp.guru.mapel'])
            ->where('ID_PROSEM', $validated['id_prota_prosem'])
            ->whereHas('prota.atp', function ($query) use ($guruMapelIds) {
                $query->whereIn('ID_GURU_MAPEL', $guruMapelIds->all());
            })
            ->first();

        if (! $protaProsem) {
            return response()->json([
                'message' => 'Prota Prosem tidak valid untuk guru yang sedang login.',
            ], 422);
        }

        $payload = [
            'mata_pelajaran' => $protaProsem->mapel->NAMA_MAPEL ?? ($protaProsem->prota?->atp?->guru?->KODE_MAPEL ?? '-'),
            'fase' => $protaProsem->mapel->FASE ?? '-',
            'kelas' => $validated['kelas'],
            'tahun_ajaran' => $validated['tahun_ajaran'] ?? ($protaProsem->prota?->ALOKASI_TA ?: '-'),
            'semester' => $validated['semester'] ?? ($protaProsem->ALOKASI_SEMESTER ?: '-'),
            'bulan' => $validated['bulan'] ?? ($protaProsem->ALOKASI_BULAN ?: '-'),
            'minggu' => $validated['minggu'] ?? ($protaProsem->ALOKASI_MINGGU ?: '-'),
            'tanggal_mulai' => $validated['tanggal_mulai'],
            'tanggal_selesai' => $validated['tanggal_selesai'],
            'pokok_materi' => $protaProsem->prota?->POKOK_MATERI ?? '-',
            'alokasi_jp' => $protaProsem->prota?->ALOKASI_JP ?? 0,
            'deskripsi_atp' => $protaProsem->atp->DESKRIPSI_ATP ?? '-',
        ];

        try {
            $result = $aiLlmService->generateWeeklyLessonPlan($payload);
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 502);
        }

        return response()->json([
            'message' => 'Draft lesson plan mingguan berhasil dibuat',
            'context' => array_merge($payload, [
                'id_prota_prosem' => $protaProsem->ID_PROSEM,
                'id_atp' => $protaProsem->prota?->ID_ATP,
                'kode_mapel' => $protaProsem->prota?->atp?->guru?->KODE_MAPEL,
            ]),
            'data' => $result,
        ], 200);
    }
}
