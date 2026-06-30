<?php

namespace App\Http\Controllers\Keuangan;

use Illuminate\Http\Request;
use App\Models\Keuangan\RefJenisTarif;
use App\Http\Requests\Keuangan\StoreJenisTarifRequest;
use App\Http\Requests\Keuangan\UpdateJenisTarifRequest;
use App\Http\Resources\Keuangan\JenisTarifResource;
use App\Exports\Keuangan\JenisTarifExport;
use Maatwebsite\Excel\Facades\Excel;
use Barryvdh\DomPDF\Facade\Pdf;

class JenisTarifController extends Controller
{
    public function index(Request $request)
    {
        $query = RefJenisTarif::query();

        if ($request->filled('search')) {
            $query->where('DESKRIPSI_JENIS_TARIF', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id' => 'ID_JENIS_TARIF',
                'deskripsi' => 'DESKRIPSI_JENIS_TARIF',
            ];
            
            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderByDesc('ID_JENIS_TARIF');
        }

        $perPage = $this->getPerPage($request);
        $paginated = $query->paginate($perPage);

        return $this->paginated(JenisTarifResource::collection($paginated)->resolve(), $paginated);
    }

    public function store(StoreJenisTarifRequest $request)
    {
        $data = RefJenisTarif::create($request->validated());

        return $this->created(new JenisTarifResource($data), 'Jenis Tarif berhasil ditambahkan.');
    }

    public function show($id)
    {
        $data = RefJenisTarif::find($id);

        if (!$data) {
            return $this->error('Jenis Tarif tidak ditemukan.', 404);
        }

        return $this->success(new JenisTarifResource($data));
    }

    public function update(UpdateJenisTarifRequest $request, $id)
    {
        $data = RefJenisTarif::find($id);

        if (!$data) {
            return $this->error('Jenis Tarif tidak ditemukan.', 404);
        }

        $data->update($request->validated());

        return $this->success(new JenisTarifResource($data), 'Jenis Tarif berhasil diubah.');
    }

    public function destroy($id)
    {
        $data = RefJenisTarif::with(['masterTarifs'])->find($id);

        if (!$data) {
            return $this->error('Jenis Tarif tidak ditemukan.', 404);
        }

        if ($data->masterTarifs()->count() > 0) {
            return $this->error('Tidak dapat dihapus karena sudah digunakan.', 403);
        }

        $data->delete();

        return $this->success(null, 'Jenis Tarif berhasil dihapus.');
    }

    // ================= EXPORT =================

    public function exportExcel(Request $request)
    {
        return Excel::download(
            new JenisTarifExport($this->getExportData($request)),
            'export_jenis_tarif_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function exportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.jenis_tarif_pdf', [
            'dataList' => $this->getExportData($request),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('export_jenis_tarif_' . date('Ymd_His') . '.pdf');
    }

    private function getExportData(Request $request)
    {
        $query = RefJenisTarif::query();

        if ($request->filled('search')) {
            $query->where('DESKRIPSI_JENIS_TARIF', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id' => 'ID_JENIS_TARIF',
                'deskripsi' => 'DESKRIPSI_JENIS_TARIF',
            ];
            
            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderByDesc('ID_JENIS_TARIF');
        }

        return $query->with(['masterTarifs'])->get(); // prevent N+1
    }
}