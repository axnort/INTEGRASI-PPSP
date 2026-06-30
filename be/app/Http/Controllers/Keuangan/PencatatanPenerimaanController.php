<?php

namespace App\Http\Controllers\Keuangan;

// Saskia - Pencatatan Penerimaan controller start - 30/03/26

use App\Models\Keuangan\TrPenerimaan;

use App\Http\Resources\Keuangan\BkuResource;
use App\Exports\Keuangan\PencatatanPenerimaanExport;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Responses\ApiResponse;

use App\Http\Requests\Keuangan\StorePencatatanPenerimaanRequest;
use App\Http\Requests\Keuangan\UpdatePencatatanPenerimaanRequest;

class PencatatanPenerimaanController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $paginated = $this->buildFilteredQuery($request)->paginate($perPage);
        $totalSaldo = (double) $this->buildFilteredQuery($request)->sum('JUMLAH_TR_PENERIMAAN');

        $runningSaldo = $totalSaldo;
        $offset = ($paginated->currentPage() - 1) * $paginated->perPage();
        if ($offset > 0) {
            $previousSum = $this->buildFilteredQuery($request)
                ->limit($offset)
                ->get()
                ->sum(fn ($r) => (double) $r->JUMLAH_TR_PENERIMAAN);
            $runningSaldo -= $previousSum;
        }
        foreach ($paginated->items() as $item) {
            $item->SALDO = $runningSaldo;
            $runningSaldo -= (double) $item->JUMLAH_TR_PENERIMAAN;
        }

        $response = $this->paginated(BkuResource::collection($paginated)->resolve(), $paginated);
        $data = $response->getData(true);
        $data['total_saldo'] = $totalSaldo;

        return ApiResponse::success($data, 'Success', $response->status());
    }

    public function export(Request $request)
    {
        $data = $this->getExportData($request);

        return $this->success(BkuResource::collection($data));
    }

    public function exportExcel(Request $request)
    {
        return Excel::download(
            new PencatatanPenerimaanExport($this->getExportData($request)),
            'export_penerimaan_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function exportPdf(Request $request)
    {
        $pdf = Pdf::loadView('exports.pencatatan_penerimaan_pdf', [
            'penerimaanList' => $this->getExportData($request),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('export_penerimaan_' . date('Ymd_His') . '.pdf');
    }

    public function store(StorePencatatanPenerimaanRequest $request)
    {
        $validated = $request->validated();

        $penerimaan = TrPenerimaan::create($validated);
        $penerimaan->SALDO = $this->computeSaldo($penerimaan);

        return $this->created(new BkuResource($penerimaan), 'Penerimaan berhasil dicatat.');
    }

    public function show($id)
    {
        $penerimaan = TrPenerimaan::find($id);

        if (!$penerimaan) {
            return $this->error('Data Penerimaan tidak ditemukan.', 404);
        }

        $penerimaan->SALDO = $this->computeSaldo($penerimaan);

        return $this->success(new BkuResource($penerimaan));
    }

    public function update(UpdatePencatatanPenerimaanRequest $request, $id)
    {
        $penerimaan = TrPenerimaan::find($id);

        if (!$penerimaan) {
            return $this->error('Data penerimaan tidak ditemukan.', 404);
        }

        if ($penerimaan->NIP_PENERIMA !== null) {
            return $this->error('Gagal ubah: data sudah diposting/diverifikasi.', 403);
        }

        $validated = $request->validated();

        $penerimaan->update($validated);
        $penerimaan->refresh();
        $penerimaan->SALDO = $this->computeSaldo($penerimaan);

        return $this->success(new BkuResource($penerimaan), 'Data penerimaan berhasil diperbarui.');
    }

    public function destroy($id)
    {
        $penerimaan = TrPenerimaan::find($id);

        if (!$penerimaan) {
            return $this->error('Data penerimaan tidak ditemukan.', 404);
        }

        if ($penerimaan->NIP_PENERIMA !== null) {
            return $this->error('Gagal hapus: data sudah diposting/diverifikasi.', 403);
        }

        $penerimaan->delete();

        return $this->success(null, 'Data penerimaan berhasil dihapus.');
    }

    private function buildFilteredQuery(Request $request): Builder
    {
        $query = TrPenerimaan::select('tr_penerimaan.*')
            ->leftJoin('ref_penerimaan', 'tr_penerimaan.ID_REF_PENERIMAAN', '=', 'ref_penerimaan.ID_REF_PENERIMAAN')
            ->leftJoin('mst_karyawan', 'tr_penerimaan.NIP_PENERIMA', '=', 'mst_karyawan.NIP_KARYAWAN')
            ->with(['refPenerimaan', 'sumberDana', 'penerima']);

        if ($request->filled('search')) {
            $keyword = $request->input('search');

            $query->where(function ($q) use ($keyword) {
                $q->where('DESKRIPSI_TR_PENERIMAAN', 'like', "%{$keyword}%")
                ->orWhere('NIP_PENERIMA', 'like', "%{$keyword}%")
                ->orWhereHas('penerima', function ($q2) use ($keyword) {
                    $q2->where('NAMA_KARYAWAN', 'like', "%{$keyword}%");
                })
                ->orWhereHas('refPenerimaan', function ($q2) use ($keyword) {
                    $q2->where('DESKRIPSI_REF_PENERIMAAN', 'like', "%{$keyword}%");
                });
            });
        }

        if ($request->filled('id_ref_dana')) {
            $query->where('ID_REF_DANA', $request->input('id_ref_dana'));
        }

        if ($request->filled('id_ref_penerimaan')) {
            $query->where('ID_REF_PENERIMAAN', $request->input('id_ref_penerimaan'));
        }

        if ($request->filled('tanggal_mulai')) {
            $query->whereDate('TANGGAL_TR_PENERIMAAN', '>=', $request->input('tanggal_mulai'));
        }
        if ($request->filled('tanggal_selesai')) {
            $query->whereDate('TANGGAL_TR_PENERIMAAN', '<=', $request->input('tanggal_selesai'));
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'tr_penerimaan.ID_TR_PENERIMAAN',
                'ref_penerimaan' => 'ref_penerimaan.DESKRIPSI_REF_PENERIMAAN',
                'penerima' => 'mst_karyawan.NAMA_KARYAWAN',
                'tanggal' => 'tr_penerimaan.TANGGAL_TR_PENERIMAAN',
                'jumlah' => 'tr_penerimaan.JUMLAH_TR_PENERIMAAN',
                'deskripsi' => 'tr_penerimaan.DESKRIPSI_TR_PENERIMAAN',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            } else {
                $query->orderBy('TANGGAL_TR_PENERIMAAN', 'desc');
            }
        } else {
            $query->orderBy('TANGGAL_TR_PENERIMAAN', 'desc');
        }

        return $query;
    }

    private function getExportData(Request $request)
    {
        $data = $this->buildFilteredQuery($request)->get();
        $runningSaldo = 0;
        foreach ($data as $item) {
            $runningSaldo += (double) $item->JUMLAH_TR_PENERIMAAN;
            $item->SALDO = $runningSaldo;
        }

        return $data;
    }

    private function computeSaldo(TrPenerimaan $penerimaan): float
    {
        return (double) TrPenerimaan::where(function ($q) use ($penerimaan) {
            $q->where('TANGGAL_TR_PENERIMAAN', '<', $penerimaan->TANGGAL_TR_PENERIMAAN)
              ->orWhere(function ($q2) use ($penerimaan) {
                  $q2->where('TANGGAL_TR_PENERIMAAN', $penerimaan->TANGGAL_TR_PENERIMAAN)
                     ->where('ID_TR_PENERIMAAN', '<=', $penerimaan->ID_TR_PENERIMAAN);
              });
        })->sum('JUMLAH_TR_PENERIMAAN');
    }
}