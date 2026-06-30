<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\MstKoleksiLaporanRequest;
use App\Http\Resources\Kurikulum\MstKoleksiLaporanResource;
use App\Http\Resources\Kurikulum\RefTaResource;
use App\Models\Kurikulum\MstKoleksiLaporan;
use App\Models\Kurikulum\RefTa;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;

class MstKoleksiLaporanController extends Controller
{
    public function index(MstKoleksiLaporanRequest $request): JsonResponse
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);


        $query = MstKoleksiLaporan::with([
            'pklSiswa.siswa',
            'pklSiswa.siswa.programKeahlian',
            'pklSiswa.mitra_pkl',
            'pklSiswa.tahunAjaran',
            'pklSiswa.karyawan',
        ])->where('IS_DELETE', 0);

        if ($request->filled('ID_PKL_SISWA')) {
            $query->where('ID_PKL_SISWA', $request->ID_PKL_SISWA);
        }

        if ($request->filled('KODE_TA')) {
            $query->whereHas('pklSiswa', function ($subQuery) use ($request) {
                $subQuery->where('KODE_TA', $request->KODE_TA);
            });
        }

        if ($request->filled('STATUS_PKL_SISWA')) {
            $query->whereHas('pklSiswa', function ($subQuery) use ($request) {
                $subQuery->where('STATUS_PKL_SISWA', $request->STATUS_PKL_SISWA);
            });
        }

        if ($request->filled('ID_PROG_KEAHLIAN')) {
            $query->whereHas('pklSiswa.siswa.programKeahlian', function ($subQuery) use ($request) {
                $subQuery->where('ID_PROG_KEAHLIAN', $request->ID_PROG_KEAHLIAN);
            });
        }

        if ($request->filled('keyword')) {
            $keyword = trim((string) $request->keyword);

            $query->whereHas('pklSiswa', function ($subQuery) use ($keyword) {
                $subQuery->whereHas('siswa', function ($siswaQuery) use ($keyword) {
                    $siswaQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $keyword . '%')
                        ->orWhere('NISN_SISWA', 'like', '%' . $keyword . '%');
                })->orWhere('JUDUL_LAPORAN_PKL', 'like', '%' . $keyword . '%');
            });
        }

        if ($request->filled('sort_nilai')) {
            $direction = $request->sort_nilai === 'asc' ? 'asc' : 'desc';
            $query->select('mst_koleksi_laporan.*')
                ->join('pkl_siswa', 'mst_koleksi_laporan.ID_PKL_SISWA', '=', 'pkl_siswa.ID_PKL_SISWA')
                ->orderBy('pkl_siswa.NILAI_PKL', $direction);
        } else {
            $query->orderByDesc('mst_koleksi_laporan.ID_MST_LAPORAN');
        }

        if (! in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $koleksiLaporan = $query->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data koleksi laporan berhasil diambil',
            'data' => MstKoleksiLaporanResource::collection($koleksiLaporan->getCollection()),
            'meta' => [
                'page' => $koleksiLaporan->currentPage(),
                'pages' => $koleksiLaporan->lastPage(),
                'per_page' => $koleksiLaporan->perPage(),
                'total' => $koleksiLaporan->total(),
            ],
        ], 200);
    }

    public function periodeOptions(): JsonResponse
    {
        $periode = RefTa::whereHas('pklSiswa.koleksiLaporan', function ($query) {
            $query->where('IS_DELETE', 0);
        })
            ->orderByDesc('KODE_TA')
            ->get();

        return response()->json([
            'message' => 'Data periode berhasil diambil',
            'data' => RefTaResource::collection($periode),
        ], 200);
    }

    public function show(MstKoleksiLaporan $mstKoleksiLaporan): JsonResponse
    {
        if ($mstKoleksiLaporan->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $mstKoleksiLaporan->load([
            'pklSiswa.siswa',
            'pklSiswa.siswa.programKeahlian',
            'pklSiswa.mitra_pkl',
            'pklSiswa.tahunAjaran',
            'pklSiswa.karyawan',
        ]);

        return response()->json([
            'message' => 'Data koleksi laporan berhasil diambil',
            'data' => new MstKoleksiLaporanResource($mstKoleksiLaporan),
        ], 200);
    }

    public function destroy(MstKoleksiLaporan $mstKoleksiLaporan): JsonResponse
    {
        if ($mstKoleksiLaporan->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 200);
        }

        DB::transaction(function () use ($mstKoleksiLaporan) {
            $mstKoleksiLaporan->update([
                'IS_DELETE' => 1,
            ]);
        });

        return response()->json([
            'message' => 'Data koleksi laporan berhasil dihapus',
        ], 200);
    }
}
