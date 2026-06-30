<?php

namespace App\Http\Controllers\Keuangan;

use App\Exports\Keuangan\MetodePembayaranExport;
use App\Http\Requests\Keuangan\StoreMetodePembayaranRequest;
use App\Http\Requests\Keuangan\UpdateMetodePembayaranRequest;
use App\Http\Resources\Keuangan\MetodePembayaranResource;
use App\Models\Keuangan\RefMetodePembayaran;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;

class MetodePembayaranController extends Controller
{
    public function index(Request $request)
    {
        $query = RefMetodePembayaran::query();

        if ($request->filled('search')) {
            $query->where('DESKRIPSI_METODE_PEMBAYARAN', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id' => 'ID_METODE_PEMBAYARAN',
                'deskripsi' => 'DESKRIPSI_METODE_PEMBAYARAN',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderByDesc('ID_METODE_PEMBAYARAN');
        }

        $perPage = $this->getPerPage($request);
        $paginated = $query->paginate($perPage);

        return $this->paginated(MetodePembayaranResource::collection($paginated)->resolve(), $paginated);
    }

    public function store(StoreMetodePembayaranRequest $request)
    {
        $data = RefMetodePembayaran::create($request->validated());

        return $this->created(new MetodePembayaranResource($data), 'Metode Pembayaran berhasil ditambahkan.');
    }

    public function show($id)
    {
        $data = RefMetodePembayaran::find($id);

        if (!$data) {
            return $this->error('Metode Pembayaran tidak ditemukan.', 404);
        }

        return $this->success(new MetodePembayaranResource($data));
    }

    public function update(UpdateMetodePembayaranRequest $request, $id)
    {
        $data = RefMetodePembayaran::find($id);

        if (!$data) {
            return $this->error('Metode Pembayaran tidak ditemukan.', 404);
        }

        $data->update($request->validated());

        return $this->success(new MetodePembayaranResource($data), 'Metode Pembayaran berhasil diubah.');
    }

    public function destroy($id)
    {
        $data = RefMetodePembayaran::with(['trPembayarans'])->find($id);

        if (!$data) {
            return $this->error('Metode Pembayaran tidak ditemukan.', 404);
        }

        if ($data->trPembayarans()->count() > 0) {
            return $this->error('Tidak dapat dihapus karena sudah digunakan.', 403);
        }

        $data->delete();

        return $this->success(null, 'Metode Pembayaran berhasil dihapus.');
    }

    public function exportExcel(Request $request)
    {
        return Excel::download(
            new MetodePembayaranExport($this->getExportData($request)),
            'export_metode_pembayaran_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function exportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.metode_pembayaran_pdf', [
            'dataList' => $this->getExportData($request),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('export_metode_pembayaran_' . date('Ymd_His') . '.pdf');
    }

    private function getExportData(Request $request)
    {
        $query = RefMetodePembayaran::query();

        if ($request->filled('search')) {
            $query->where('DESKRIPSI_METODE_PEMBAYARAN', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id' => 'ID_METODE_PEMBAYARAN',
                'deskripsi' => 'DESKRIPSI_METODE_PEMBAYARAN',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderByDesc('ID_METODE_PEMBAYARAN');
        }

        return $query->with(['trPembayarans'])->get();
    }
}
