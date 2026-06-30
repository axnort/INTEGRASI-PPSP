<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Requests\Keuangan\DaftarPerencanaanInventarisRequest;
use App\Http\Resources\Keuangan\PerencanaanInventarisResource;
use App\Responses\ApiResponse;
use Illuminate\Support\Facades\DB;

class InventarisController extends Controller
{
    public function daftarPerencanaanInventaris(DaftarPerencanaanInventarisRequest $request)
    {
        $query = DB::table('dtl_program_kerja as dtl')
            ->join('mst_program_kerja as mst', 'dtl.ID_PROGRAM_KERJA', '=', 'mst.ID_PROGRAM_KERJA')
            ->join('mst_coa as coa', 'mst.ID_MASTER_COA', '=', 'coa.ID_MASTER_COA')
            ->leftJoin('mst_kegiatan as keg', 'mst.ID_KEGIATAN', '=', 'keg.ID_KEGIATAN')
            ->leftJoin('dtl_fpd as fpd', 'dtl.ID_DT_PROGKER', '=', 'fpd.ID_DT_PROGKER')
            ->select(
                'dtl.ID_DT_PROGKER',
                'dtl.ID_PROGRAM_KERJA',
                'coa.ID_MASTER_COA',
                'coa.KODE_COA',
                'coa.DESKRIPSI_COA as NAMA_BARANG',
                'mst.PROGRAM_KERJA as KEGIATAN',
                'keg.DESKRIPSI_KEGIATAN as NAMA_KEGIATAN',
                'dtl.NOMINAL',
                'dtl.TGL_AWAL',
                'dtl.TGL_AKHIR',
                'dtl.QTY',
                'dtl.HARGA_SATUAN',
                'dtl.VOLUME',
                'dtl.SATUAN'
            );

        // Filter berdasarkan pencarian jika ada
        if ($request->has('search') && $request->search != '') {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('coa.DESKRIPSI_COA', 'LIKE', "%{$search}%")
                    ->orWhere('mst.PROGRAM_KERJA', 'LIKE', "%{$search}%")
                    ->orWhere('keg.DESKRIPSI_KEGIATAN', 'LIKE', "%{$search}%")
                    ->orWhere('coa.KODE_COA', 'LIKE', "%{$search}%");
            });
        }

        if ($request->filled('sort_by')) {
            $sortDir = strtolower($request->input('sort_dir', 'asc')) === 'desc' ? 'desc' : 'asc';
            $sortMap = [
                'kode_coa' => 'coa.KODE_COA',
                'nama_barang' => 'coa.DESKRIPSI_COA',
                'periode' => 'dtl.TGL_AWAL',
                'qty' => 'dtl.QTY',
                'harga_satuan' => 'dtl.HARGA_SATUAN',
                'total' => 'dtl.NOMINAL',
            ];

            if (array_key_exists($request->sort_by, $sortMap)) {
                $query->orderBy($sortMap[$request->sort_by], $sortDir);
            }
        } else {
            $query->orderBy('dtl.TGL_AWAL', 'desc')
                ->orderBy('dtl.ID_DT_PROGKER', 'desc');
        }

        $perPage = (int) $request->input('per_page', 10);
        $data = $query->paginate($perPage);

        return ApiResponse::success([
            'items' => PerencanaanInventarisResource::collection($data),
            'meta' => [
                'current_page' => $data->currentPage(),
                'last_page' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
        ], 'Berhasil mengambil data perencanaan inventaris.');
    }
}
