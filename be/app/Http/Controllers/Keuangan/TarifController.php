<?php

namespace App\Http\Controllers\Keuangan;

use Illuminate\Http\Request;
use App\Models\Keuangan\RefTarif;
use App\Http\Requests\Keuangan\StoreTarifRequest;
use App\Http\Requests\Keuangan\UpdateTarifRequest;
use App\Http\Resources\Keuangan\TarifResource;
use App\Exports\Keuangan\TarifExport;
use Maatwebsite\Excel\Facades\Excel;
use Barryvdh\DomPDF\Facade\Pdf;

class TarifController extends Controller
{
    public function index(Request $request)
    {
        $query = RefTarif::select('ref_tarif.*')
            ->leftJoin('ref_jenis_tarif', 'ref_tarif.ID_JENIS_TARIF', '=', 'ref_jenis_tarif.ID_JENIS_TARIF')
            ->leftJoin('ref_tahun_anggaran', 'ref_tarif.ID_TA_ANGGARAN', '=', 'ref_tahun_anggaran.ID_TA_ANGGARAN')
            ->with(['jenisTarif', 'tahunAnggaran']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('DESKRIPSI_TARIF', 'like', '%' . $search . '%')
                ->orWhereHas('jenisTarif', function ($sub) use ($search) {
                    $sub->where('DESKRIPSI_JENIS_TARIF', 'like', '%' . $search . '%');
                })
                ->orWhereHas('tahunAnggaran', function ($sub) use ($search) {
                    $sub->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', '%' . $search . '%');
                });
            });
        }

        if ($request->filled('id_jenis_tarif')) {
            $query->where('ID_JENIS_TARIF', $request->id_jenis_tarif);
        }

        if ($request->filled('id_ta_anggaran')) {
            $query->where('ID_TA_ANGGARAN', $request->id_ta_anggaran);
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'ref_tarif.ID_REF_TARIF',
                'jenis_tarif' => 'ref_jenis_tarif.DESKRIPSI_JENIS_TARIF',
                'tahun_anggaran' => 'ref_tahun_anggaran.DESKRIPSI_TAHUN_ANGGARAN',
                'nominal' => 'ref_tarif.NOMINAL',
                'deskripsi' => 'ref_tarif.DESKRIPSI_TARIF',
                'tanggal_penetapan' => 'ref_tarif.TGL_PENETAPAN',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('TGL_PENETAPAN', 'desc');
        }

        $perPage = $this->getPerPage($request);
        $paginated = $query->paginate($perPage);

        return $this->paginated(TarifResource::collection($paginated)->resolve(), $paginated);
    }

    public function store(StoreTarifRequest $request)
    {
        $data = RefTarif::create($request->validated());
        $data->load(['jenisTarif', 'tahunAnggaran']);

        return $this->created(new TarifResource($data), 'Tarif berhasil ditambahkan.');
    }

    public function show($id)
    {
        $data = RefTarif::with(['jenisTarif', 'tahunAnggaran'])->find($id);

        if (!$data) {
            return $this->error('Tarif tidak ditemukan.', 404);
        }

        return $this->success(new TarifResource($data));
    }

    public function update(UpdateTarifRequest $request, $id)
    {
        $data = RefTarif::find($id);

        if (!$data) {
            return $this->error('Tarif tidak ditemukan.', 404);
        }

        $data->update($request->validated());
        $data->load(['jenisTarif', 'tahunAnggaran']);

        return $this->success(new TarifResource($data), 'Tarif berhasil diubah.');
    }

    public function destroy($id)
    {
        $data = RefTarif::find($id);

        if (!$data) {
            return $this->error('Tarif tidak ditemukan.', 404);
        }

        $usedInRka = \App\Models\Keuangan\DtlProgramKerja::where('HARGA_SATUAN', $data->NOMINAL)->exists();

        if ($usedInRka) {
            return $this->error('Tidak dapat dihapus karena tarif sudah digunakan pada RKA/pengajuan.', 403);
        }

        $data->delete();

        return $this->success(null, 'Tarif berhasil dihapus.');
    }

    public function exportExcel(Request $request)
    {
        return Excel::download(
            new TarifExport($this->getExportData($request)),
            'export_tarif_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function exportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.tarif_pdf', [
            'dataList' => $this->getExportData($request),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('export_tarif_' . date('Ymd_His') . '.pdf');
    }

    private function getExportData(Request $request)
    {
        $query = RefTarif::select('ref_tarif.*')
            ->leftJoin('ref_jenis_tarif', 'ref_tarif.ID_JENIS_TARIF', '=', 'ref_jenis_tarif.ID_JENIS_TARIF')
            ->leftJoin('ref_tahun_anggaran', 'ref_tarif.ID_TA_ANGGARAN', '=', 'ref_tahun_anggaran.ID_TA_ANGGARAN')
            ->with(['jenisTarif', 'tahunAnggaran']);

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('DESKRIPSI_TARIF', 'like', '%' . $search . '%')
                ->orWhereHas('jenisTarif', function ($sub) use ($search) {
                    $sub->where('DESKRIPSI_JENIS_TARIF', 'like', '%' . $search . '%');
                })
                ->orWhereHas('tahunAnggaran', function ($sub) use ($search) {
                    $sub->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', '%' . $search . '%');
                });
            });
        }

        if ($request->filled('id_jenis_tarif')) {
            $query->where('ID_JENIS_TARIF', $request->id_jenis_tarif);
        }

        if ($request->filled('id_ta_anggaran')) {
            $query->where('ID_TA_ANGGARAN', $request->id_ta_anggaran);
        }

        return $query->orderBy('TGL_PENETAPAN', 'desc')->get();
    }
}
