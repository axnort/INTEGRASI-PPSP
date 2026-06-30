<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Resources\Kesiswaan\SiswaPoinResource;
use App\Models\Siswa;
use App\Responses\ApiResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SiswaPrestasiPelanggaranController extends Controller
{
    public function prestasi(Request $request): JsonResponse
    {
        $siswa = $this->authenticatedSiswa($request);

        if (!$siswa) {
            return ApiResponse::forbidden('Akses siswa tidak valid');
        }

        $items = $siswa->prestasiPelanggaranSiswas()
            ->with('tahunAjaran')
            ->where($this->hasPrestasi())
            ->orderByDesc('ID_PRESTASI_PELANGGARAN_SISWA')
            ->get();

        return ApiResponse::success([
            'ringkasan' => [
                'total_poin_prestasi' => (int) $items->sum('POIN_PRESTASI_SISWA'),
                'total_data' => $items->count(),
            ],
            'items' => SiswaPoinResource::collection($items),
        ], 'Data poin prestasi berhasil diambil');
    }

    public function detailPrestasi(Request $request, int $id): JsonResponse
    {
        $siswa = $this->authenticatedSiswa($request);

        if (!$siswa) {
            return ApiResponse::forbidden('Akses siswa tidak valid');
        }

        $item = $siswa->prestasiPelanggaranSiswas()
            ->with('tahunAjaran')
            ->whereKey($id)
            ->where($this->hasPrestasi())
            ->first();

        if (!$item) {
            return ApiResponse::notFound('Detail poin prestasi tidak ditemukan');
        }

        return ApiResponse::success(
            new SiswaPoinResource($item),
            'Detail poin prestasi berhasil diambil'
        );
    }

    public function pelanggaran(Request $request): JsonResponse
    {
        $siswa = $this->authenticatedSiswa($request);

        if (!$siswa) {
            return ApiResponse::forbidden('Akses siswa tidak valid');
        }

        $items = $siswa->prestasiPelanggaranSiswas()
            ->with('tahunAjaran')
            ->where($this->hasPelanggaran())
            ->orderByDesc('ID_PRESTASI_PELANGGARAN_SISWA')
            ->get();

        return ApiResponse::success([
            'ringkasan' => [
                'total_poin_pelanggaran' => (int) $items->sum('POIN_PELANGGARAN'),
                'total_data' => $items->count(),
            ],
            'items' => SiswaPoinResource::collection($items),
        ], 'Data poin pelanggaran berhasil diambil');
    }

    public function detailPelanggaran(Request $request, int $id): JsonResponse
    {
        $siswa = $this->authenticatedSiswa($request);

        if (!$siswa) {
            return ApiResponse::forbidden('Akses siswa tidak valid');
        }

        $item = $siswa->prestasiPelanggaranSiswas()
            ->with('tahunAjaran')
            ->whereKey($id)
            ->where($this->hasPelanggaran())
            ->first();

        if (!$item) {
            return ApiResponse::notFound('Detail poin pelanggaran tidak ditemukan');
        }

        return ApiResponse::success(
            new SiswaPoinResource($item),
            'Detail poin pelanggaran berhasil diambil'
        );
    }

    private function authenticatedSiswa(Request $request): ?Siswa
    {
        $siswa = $request->user();

        return $siswa instanceof Siswa && $siswa->TAHUN_LULUS === null
            ? $siswa
            : null;
    }

    private function hasPrestasi(): callable
    {
        return fn (Builder $query) => $query
            ->whereNotNull('NAMA_PRESTASI_SISWA')
            ->where('NAMA_PRESTASI_SISWA', '!=', '');
    }

    private function hasPelanggaran(): callable
    {
        return fn (Builder $query) => $query
            ->whereNotNull('NAMA_PELANGGARAN_SISWA')
            ->where('NAMA_PELANGGARAN_SISWA', '!=', '');
    }
}
