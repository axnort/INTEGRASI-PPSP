<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreIjinRequest;
use App\Http\Requests\UpdateIjinRequest;
use App\Http\Resources\TrIjinCutiResource;
use App\Http\Resources\TrIjinCutiCollection;
use App\Models\TrIjinCuti;
use App\Responses\ApiResponse;
use App\Services\FileUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class IjinController extends Controller
{
    protected FileUploadService $fileUploadService;

    public function __construct(FileUploadService $fileUploadService)
    {
        $this->fileUploadService = $fileUploadService;
    }

    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');
        $kategori = $request->query('kategori');
        $user = Auth::user();

        $menus = $user ? $user->getAccessibleMenus() : collect();
        $hasGuruRead = $menus->contains(fn($menu) => $menu->nama_menu === 'ijin_guru_read');
        $hasKaryawanRead = $menus->contains(fn($menu) => $menu->nama_menu === 'ijin_karyawan_read');

        $allowedCategories = [];
        if ($hasGuruRead) {
            $allowedCategories[] = 'Guru';
        }
        if ($hasKaryawanRead) {
            $allowedCategories[] = 'Karyawan';
        }

        if (empty($allowedCategories)) {
            return ApiResponse::forbidden('Anda tidak memiliki akses untuk melihat data ijin');
        }

        $kategoriFilter = $allowedCategories;
        if (!empty($kategori)) {
            $normalizedKategori = Str::lower(trim($kategori));

            if ($normalizedKategori === 'guru') {
                if (!$hasGuruRead) {
                    return ApiResponse::forbidden('Anda tidak memiliki akses untuk melihat data izin guru');
                }

                $kategoriFilter = ['Guru'];
            } elseif ($normalizedKategori === 'karyawan') {
                if (!$hasKaryawanRead) {
                    return ApiResponse::forbidden('Anda tidak memiliki akses untuk melihat data izin karyawan');
                }

                $kategoriFilter = ['Karyawan'];
            } else {
                return ApiResponse::error('Kategori izin tidak valid', 400);
            }
        }

        $query = TrIjinCuti::where('KETERANGAN_IJIN_CUTI', 'not like', 'Dihapus#%')
            ->where(function ($q) use ($kategoriFilter) {
                foreach ($kategoriFilter as $index => $jenisIjin) {
                    if ($index === 0) {
                        $q->where('KETERANGAN_IJIN_CUTI', 'like', '%#' . $jenisIjin . '#%');
                    } else {
                        $q->orWhere('KETERANGAN_IJIN_CUTI', 'like', '%#' . $jenisIjin . '#%');
                    }
                }
            })
            ->where(function ($q) use ($filter) {
                $q->where('NIP_KARYAWAN', 'like', "%$filter%")
                    ->orWhere('KETERANGAN_IJIN_CUTI', 'like', "%$filter%")
                    ->orWhereHas('karyawan', function ($q2) use ($filter) {
                        $q2->where('NAMA_KARYAWAN', 'like', "%$filter%");
                    });
            })
            ->when($startDate, function ($q) use ($startDate) {
                $q->whereDate('TGL_AWAL', '>=', $startDate);
            })
            ->when($endDate, function ($q) use ($endDate) {
                $q->whereDate('TGL_SELESAI', '<=', $endDate);
            })
            ->with('karyawan')
            ->orderBy('ID_TR_IC', 'desc');

        if ($request->has('per_page')) {
            $dataCuti = $query->paginate($perPage);
            $list = new TrIjinCutiCollection($dataCuti);

            $paginationData = [
                'current_page' => $dataCuti->currentPage(),
                'last_page' => $dataCuti->lastPage(),
                'per_page' => $dataCuti->perPage(),
                'total' => $dataCuti->total(),
                'next_page_url' => $dataCuti->nextPageUrl(),
                'prev_page_url' => $dataCuti->previousPageUrl(),
            ];
        } else {
            $dataCuti = $query->get();
            $list = new TrIjinCutiCollection($dataCuti);
            $paginationData = null;
        }

        if ($dataCuti->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([
            $list,
            $paginationData
        ], 'Data izin berhasil diambil');
    }

    public function ijinSaya(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');
        $startDate = $request->query('start_date');
        $endDate = $request->query('end_date');
        $user = Auth::user();

        $query = TrIjinCuti::where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
            ->where('KETERANGAN_IJIN_CUTI', 'not like', 'Dihapus#%')
            ->where(function ($q) use ($filter) {
                $q->where('KETERANGAN_IJIN_CUTI', 'like', "%$filter%");
            })
            ->when($startDate, function ($q) use ($startDate) {
                $q->whereDate('TGL_AWAL', '>=', $startDate);
            })
            ->when($endDate, function ($q) use ($endDate) {
                $q->whereDate('TGL_SELESAI', '<=', $endDate);
            })
            ->with('karyawan')
            ->orderBy('ID_TR_IC', 'desc');

        if ($request->has('per_page')) {
            $dataCuti = $query->paginate($perPage);
            $list = new TrIjinCutiCollection($dataCuti);
            $paginationData = [
                'current_page' => $dataCuti->currentPage(),
                'last_page' => $dataCuti->lastPage(),
                'per_page' => $dataCuti->perPage(),
                'total' => $dataCuti->total(),
                'next_page_url' => $dataCuti->nextPageUrl(),
                'prev_page_url' => $dataCuti->previousPageUrl(),
            ];
        } else {
            $dataCuti = $query->get();
            $list = new TrIjinCutiCollection($dataCuti);
            $paginationData = null;
        }

        return ApiResponse::success([
            $list,
            $paginationData
        ], 'Data izin saya berhasil diambil');
    }

    protected function saveBuktiIjin($file, string $nipKaryawan): string
    {
        $extension = $file->getClientOriginalExtension();
        $filename = $nipKaryawan . '-' . now()->format('YmdHis') . '-' . Str::uuid() . '.' . $extension;

        return $this->fileUploadService->save($file, 'ijin', $filename);
    }

    protected function userCanDownloadIjin(TrIjinCuti $ijin): bool
    {
        $user = Auth::user();
        if (!$user) {
            return false;
        }

        if ($ijin->NIP_KARYAWAN === $user->NIP_KARYAWAN) {
            return true;
        }

        $allowedMenus = ['ijin_read'];
        if ($ijin->jenis_ijin === 'Guru') {
            $allowedMenus[] = 'ijin_guru_review';
        }
        if ($ijin->jenis_ijin === 'Karyawan') {
            $allowedMenus[] = 'ijin_karyawan_review';
        }

        return $user->getAccessibleMenus()
            ->pluck('nama_menu')
            ->intersect($allowedMenus)
            ->isNotEmpty();
    }

    public function download($id)
    {
        $ijin = TrIjinCuti::where('KETERANGAN_IJIN_CUTI', 'not like', 'Dihapus#%')->find($id);
        if (!$ijin) {
            return ApiResponse::notFound('Data izin tidak ditemukan');
        }

        if (!$this->userCanDownloadIjin($ijin)) {
            return ApiResponse::forbidden('Anda tidak berhak membuka dokumen izin ini');
        }

        if (!$ijin->LINK_BUKTI_IJIN_CUTI) {
            return ApiResponse::notFound('File bukti tidak ditemukan');
        }

        if (!$this->fileUploadService->exists($ijin->LINK_BUKTI_IJIN_CUTI)) {
            return ApiResponse::notFound('File fisik tidak ditemukan di storage');
        }

        try {
            $fileContent = Storage::disk('public')->get($ijin->LINK_BUKTI_IJIN_CUTI);
            $mimeType = Storage::disk('public')->mimeType($ijin->LINK_BUKTI_IJIN_CUTI);
            if (!$mimeType) {
                $finfo = new \finfo(FILEINFO_MIME_TYPE);
                $mimeType = $finfo->buffer($fileContent) ?: 'application/octet-stream';
            }

            $extension = pathinfo($ijin->LINK_BUKTI_IJIN_CUTI, PATHINFO_EXTENSION);
            $fileName = 'bukti-ijin-' . $ijin->ID_TR_IC . ($extension ? '.' . $extension : '');

            return response($fileContent, 200)
                ->header('Content-Type', $mimeType)
                ->header('Content-Disposition', 'inline; filename="' . $fileName . '"');
        } catch (\Exception $e) {
            return ApiResponse::error('Gagal membuka file: ' . $e->getMessage(), 500);
        }
    }

    protected function saveIjin(StoreIjinRequest $request, string $jenisIjin): JsonResponse
    {
        $validated = $request->validated();
        $user = Auth::user();

        $linkBukti = null;
        if ($request->hasFile('file_bukti_ijin_cuti')) {
            $linkBukti = $this->saveBuktiIjin($request->file('file_bukti_ijin_cuti'), $user->NIP_KARYAWAN);
        } elseif (!empty($validated['from_id_ijin_cuti'])) {
            $oldIjin = TrIjinCuti::where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
                ->where('KETERANGAN_IJIN_CUTI', 'not like', 'Dihapus#%')
                ->find($validated['from_id_ijin_cuti']);

            if (!$oldIjin || $oldIjin->jenis_ijin !== $jenisIjin || !$oldIjin->LINK_BUKTI_IJIN_CUTI) {
                return ApiResponse::error('Dokumen izin sebelumnya tidak ditemukan', 400);
            }

            $linkBukti = $oldIjin->LINK_BUKTI_IJIN_CUTI;
        }

        $ijin = TrIjinCuti::create([
            'NIP_KARYAWAN' => $user->NIP_KARYAWAN,
            'TGL_AWAL' => $validated['tgl_awal'],
            'TGL_SELESAI' => $validated['tgl_selesai'],
            'KETERANGAN_IJIN_CUTI' => 'Menunggu Review##' . $jenisIjin . '#' . $validated['keterangan_ijin_cuti'],
            'LINK_BUKTI_IJIN_CUTI' => $linkBukti,
        ]);

        return ApiResponse::success(new TrIjinCutiResource($ijin), "Data izin " . strtolower($jenisIjin) . " berhasil dibuat");
    }

    public function storeGuru(StoreIjinRequest $request): JsonResponse
    {
        return $this->saveIjin($request, 'Guru');
    }

    public function storeKaryawan(StoreIjinRequest $request): JsonResponse
    {
        return $this->saveIjin($request, 'Karyawan');
    }

    protected function editIjin(UpdateIjinRequest $request, $id, string $jenisIjin): JsonResponse
    {
        $ijin = TrIjinCuti::find($id);
        if (!$ijin) {
            return ApiResponse::error('Data izin tidak ditemukan', 404);
        }

        if ($ijin->jenis_ijin !== $jenisIjin) {
            return ApiResponse::error('Tipe izin tidak sesuai', 400);
        }

        if ($ijin->status_ijin !== 'Menunggu Review') {
            return ApiResponse::error('Hanya data izin dengan status Menunggu Review yang dapat diubah', 400);
        }

        $validated = $request->validated();

        $linkBukti = $ijin->LINK_BUKTI_IJIN_CUTI;
        if ($request->hasFile('file_bukti_ijin_cuti')) {
            $linkBukti = $this->saveBuktiIjin($request->file('file_bukti_ijin_cuti'), $ijin->NIP_KARYAWAN);
        }

        $ijin->update([
            'TGL_AWAL' => $validated['tgl_awal'],
            'TGL_SELESAI' => $validated['tgl_selesai'],
            'KETERANGAN_IJIN_CUTI' => 'Menunggu Review##' . $ijin->jenis_ijin . '#' . $validated['keterangan_ijin_cuti'],
            'LINK_BUKTI_IJIN_CUTI' => $linkBukti,
        ]);

        return ApiResponse::success(new TrIjinCutiResource($ijin), "Data izin " . strtolower($jenisIjin) . " berhasil diupdate");
    }

    public function updateGuru(UpdateIjinRequest $request, $id): JsonResponse
    {
        return $this->editIjin($request, $id, 'Guru');
    }

    public function updateKaryawan(UpdateIjinRequest $request, $id): JsonResponse
    {
        return $this->editIjin($request, $id, 'Karyawan');
    }

    protected function hapusIjin($id, string $jenisIjin): JsonResponse
    {
        $ijin = TrIjinCuti::find($id);
        if (!$ijin) {
            return ApiResponse::error('Data izin tidak ditemukan', 404);
        }

        if ($ijin->jenis_ijin !== $jenisIjin) {
            return ApiResponse::error('Tipe izin tidak sesuai', 400);
        }

        if ($ijin->status_ijin !== 'Menunggu Review') {
            return ApiResponse::error('Hanya data izin dengan status Menunggu Review yang dapat dihapus', 400);
        }

        $ijin->update([
            'KETERANGAN_IJIN_CUTI' => 'Dihapus##' . $ijin->jenis_ijin . '#' . $ijin->keterangan_ijin_cuti
        ]);
        return ApiResponse::success(null, "Data izin " . strtolower($jenisIjin) . " berhasil dihapus");
    }

    public function destroyGuru($id): JsonResponse
    {
        return $this->hapusIjin($id, 'Guru');
    }

    public function destroyKaryawan($id): JsonResponse
    {
        return $this->hapusIjin($id, 'Karyawan');
    }

    protected function reviewIjin(Request $request, $id, string $jenisIjin): JsonResponse
    {
        $request->validate([
            'status_ijin' => 'required|string|max:100',
            'pesan_penolakan' => 'nullable|string|max:255'
        ]);

        $ijin = TrIjinCuti::where('KETERANGAN_IJIN_CUTI', 'not like', 'Dihapus#%')->find($id);
        if (!$ijin) {
            return ApiResponse::error('Data izin tidak ditemukan', 404);
        }

        if ($ijin->jenis_ijin !== $jenisIjin) {
            return ApiResponse::error('Tipe izin tidak sesuai', 400);
        }

        $status = $request->status_ijin;
        $pesan = '';
        if ($request->has('pesan_penolakan') && $request->pesan_penolakan) {
            $pesan = $request->pesan_penolakan;
        }

        $ijin->update([
            'KETERANGAN_IJIN_CUTI' => $status . '#' . $pesan . '#' . $ijin->jenis_ijin . '#' . $ijin->keterangan_ijin_cuti
        ]);

        return ApiResponse::success(new TrIjinCutiResource($ijin), "Status izin " . strtolower($jenisIjin) . " berhasil direview");
    }

    public function reviewGuru(Request $request, $id): JsonResponse
    {
        return $this->reviewIjin($request, $id, 'Guru');
    }

    public function reviewKaryawan(Request $request, $id): JsonResponse
    {
        return $this->reviewIjin($request, $id, 'Karyawan');
    }
}
