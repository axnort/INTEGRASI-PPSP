<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;

use App\Http\Requests\Kesiswaan\StoreJalurPendaftaranRequest;
use App\Http\Requests\Kesiswaan\UpdateJalurPendaftaranRequest;
use App\Http\Resources\Kesiswaan\JalurPendaftaranResource;
use App\Models\JalurPendaftaran;
use App\Responses\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Database\QueryException;
use Throwable;

class JalurPendaftaranController extends Controller
{
    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $kodeTa = trim((string) $request->query('kode_ta', ''));
        $activeOnly = $request->boolean('active_only', false);
        $today = now()->toDateString();

        // ambil jumlah data per halaman untuk pagination.
        // contoh: ?per_page=10
        $perPage = $request->integer('per_page', 10);

        $query = JalurPendaftaran::with('tahunAjaran')
            ->when($kodeTa !== '' && $kodeTa !== 'all', function ($query) use ($kodeTa) {
                $query->where('KODE_TA', $kodeTa);
            })
            ->when($activeOnly, function ($query) use ($today) {
                $query->whereDate('TGL_MULAI_JALUR', '<=', $today)
                    ->whereDate('TGL_SELESAI_JALUR', '>=', $today);
            })
            ->when($search !== '', function ($query) use ($search) {
                // jika search tidak kosong, tambahkan filter pencarian
                // berdasarkan NAMA_JALUR pendaftaran.
                $query->where(function ($subQuery) use ($search) {
                    // mencari NAMA_JALUR yang mengandung keyword search
                    // contoh: search = "pres"
                    // akan menemukan "Prestasi", "Jalur Prestasi", dll
                    $subQuery->where('NAMA_JALUR', 'like', '%' . $search . '%');
                });
            })
            ->orderByDesc('ID_JALUR_PENDAFTARAN');

        // jika client mengirim parameter page/per_page,
        // ambil data menggunakan pagination
        if ($request->has('page') || $request->has('per_page')) {
            // ambil data sesuai jumlah per halaman
            $data = $query->paginate($perPage);
            // ubah data menjadi format resource
            $list = JalurPendaftaranResource::collection($data->getCollection());

            $paginationData = [
                'current_page' => $data->currentPage(),
                'last_page' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
                'next_page_url' => $data->nextPageUrl(),
                'prev_page_url' => $data->previousPageUrl(),
            ];
        } else {
            // jika tidak menggunakan pagination, ambil seluruh data
            $data = $query->get();
            $list = JalurPendaftaranResource::collection($data);
            $paginationData = null;
        }

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data jalur pendaftaran berhasil diambil');
    }

    public function store(StoreJalurPendaftaranRequest $request)
    {
        $data = JalurPendaftaran::create($request->validated());

        return ApiResponse::success(new JalurPendaftaranResource($data), 'Data jalur pendaftaran berhasil ditambahkan', 201);
    }

    public function show($id)
    {
        $data = JalurPendaftaran::with('tahunAjaran')->findOrFail($id);

        return ApiResponse::success(new JalurPendaftaranResource($data), 'Data jalur pendaftaran berhasil diambil');
    }

    public function update(UpdateJalurPendaftaranRequest $request, $id)
    {
        $data = JalurPendaftaran::findOrFail($id);

        $data->update($request->validated());

        return ApiResponse::success(new JalurPendaftaranResource($data), 'Data jalur pendaftaran berhasil diupdate');
    }

    public function destroy($id)
    {
        try {
            $data = JalurPendaftaran::findOrFail($id);
            $data->delete();

            return ApiResponse::success(null, 'Data jalur pendaftaran berhasil dihapus');
        } catch (QueryException $exception) {
            if ((int) $exception->getCode() === 23000) {
                return ApiResponse::error('Data jalur pendaftaran tidak dapat dihapus karena masih digunakan oleh data lain', 409);
            }

            return ApiResponse::error('Terjadi kesalahan saat menghapus data jalur pendaftaran', 500);
        } catch (Throwable $exception) {
            return ApiResponse::error('Terjadi kesalahan saat menghapus data jalur pendaftaran', 500);
        }
    }
}
