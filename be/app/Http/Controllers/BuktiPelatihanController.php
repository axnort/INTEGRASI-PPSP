<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreBuktiPelatihanRequest;
use App\Http\Requests\UpdateBuktiPelatihanRequest;
use App\Http\Resources\BuktiPelatihanCollection;
use App\Http\Resources\BuktiPelatihanResource;
use App\Models\BuktiPelatihan;
use App\Models\DokumenPrestasiPelatihan;
use App\Responses\ApiResponse;
use App\Services\FileUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class BuktiPelatihanController extends Controller
{
    private const JENIS = BuktiPelatihan::JENIS;

    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');

        $query = BuktiPelatihan::query()
            ->with('dokumen')
            ->where('JENIS_PRESTASI_PELATIHAN', self::JENIS)
            ->where('STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->orderBy('ID_PRESTASI_PELATIHAN', 'desc');

        if ($filter !== '') {
            $query->where(function ($builder) use ($filter) {
                $builder->where('NAMA_PRETASI_PELATIHAN', 'like', "%$filter%")
                    ->orWhere('NIP_KARYAWAN', 'like', "%$filter%");
            });
        }

        if ($request->has('per_page')) {
            $items = $query->paginate($perPage);
            $list = new BuktiPelatihanCollection($items);
            $paginationData = [
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'per_page' => $items->perPage(),
                'total' => $items->total(),
            ];
        } else {
            $items = $query->get();
            $list = new BuktiPelatihanCollection($items);
            $paginationData = null;
        }

        if ($items->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([$list, $paginationData], 'Data bukti pelatihan berhasil diambil');
    }

    public function show($id): JsonResponse
    {
        $b = BuktiPelatihan::with('dokumen')
            ->where('JENIS_PRESTASI_PELATIHAN', self::JENIS)
            ->where('STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->find($id);

        if (!$b) {
            return ApiResponse::notFound('Data bukti pelatihan tidak ditemukan');
        }

        return ApiResponse::success(new BuktiPelatihanResource($b), 'Data bukti pelatihan berhasil diambil');
    }

    public function store(StoreBuktiPelatihanRequest $request, FileUploadService $fileUploadService): JsonResponse
    {
        $data = $request->validated();
        $user = Auth::user();
        $uploadedDokumen = $request->file('file_bukti');
        $dokumenName = !empty($data['nama_dok_prestasi_pelatihan'])
            ? $data['nama_dok_prestasi_pelatihan']
            : Str::limit($uploadedDokumen?->getClientOriginalName() ?? 'dokumen-bukti', 100, '');

        // Check if this is a revision from rejected entry
        $fromId = $data['from_id_prestasi_pelatihan'] ?? null;

        $b = DB::transaction(function () use ($data, $fileUploadService, $user, $uploadedDokumen, $dokumenName, $fromId) {
            $bukti = BuktiPelatihan::create([
                'NIP_KARYAWAN' => $user->NIP_KARYAWAN,
                'JENIS_PRESTASI_PELATIHAN' => self::JENIS,
                'NAMA_PRETASI_PELATIHAN' => $data['nama_prestasi_pelatihan'],
                'TEMPAT_PRESTASI_PELATIHAN' => $data['tempat_prestasi_pelatihan'],
                'TGL_PRESTASI_PELATIHAN' => $data['tgl_prestasi_pelatihan'],
                'KET_PRESTASI_PELATIHAN' => $data['ket_prestasi_pelatihan'] ?? '',
                'TGL_LAPOR' => now()->toDateString(),
                'STATUS_PRESTASI_PELATIHAN' => 'Menunggu',
            ]);

            if ($uploadedDokumen) {
                $path = $fileUploadService->saveEncrypted($uploadedDokumen, 'bukti/pelatihan');
                DokumenPrestasiPelatihan::create([
                    'ID_PRESTASI_PELATIHAN' => $bukti->ID_PRESTASI_PELATIHAN,
                    'NAMA_DOK_PRESTASI_PELATIHAN' => $dokumenName,
                    'LINK_DOK_PRESTASI_PELATIHAN' => $path,
                ]);
            } elseif ($fromId) {
                // Copy documents from rejected entry if no new file uploaded
                $oldDokumen = DokumenPrestasiPelatihan::where('ID_PRESTASI_PELATIHAN', $fromId)->get();
                foreach ($oldDokumen as $dok) {
                    DokumenPrestasiPelatihan::create([
                        'ID_PRESTASI_PELATIHAN' => $bukti->ID_PRESTASI_PELATIHAN,
                        'NAMA_DOK_PRESTASI_PELATIHAN' => $dok->NAMA_DOK_PRESTASI_PELATIHAN,
                        'LINK_DOK_PRESTASI_PELATIHAN' => $dok->LINK_DOK_PRESTASI_PELATIHAN,
                    ]);
                }
            }

            return $bukti->load('dokumen');
        });

        return ApiResponse::success(new BuktiPelatihanResource($b), 'Bukti pelatihan berhasil disimpan', 201);
    }

    public function update(UpdateBuktiPelatihanRequest $request, $id, FileUploadService $fileUploadService): JsonResponse
    {
        $b = BuktiPelatihan::with('dokumen')
            ->where('JENIS_PRESTASI_PELATIHAN', self::JENIS)
            ->where('STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->find($id);

        if (!$b) {
            return ApiResponse::notFound('Data bukti pelatihan tidak ditemukan');
        }

        $user = Auth::user();
        if ($b->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            return ApiResponse::forbidden('Anda tidak berhak mengubah bukti ini');
        }

        // Prevent owner from editing once validated (approved/rejected)
        if ($b->NIP_KARYAWAN === $user->NIP_KARYAWAN && $b->STATUS_PRESTASI_PELATIHAN !== 'Menunggu') {
            return ApiResponse::forbidden('Bukti sudah divalidasi dan tidak dapat diubah');
        }

        $data = $request->validated();
        $uploadedDokumen = $request->file('file_bukti');
        $dokumenName = !empty($data['nama_dok_prestasi_pelatihan'])
            ? $data['nama_dok_prestasi_pelatihan']
            : Str::limit($uploadedDokumen?->getClientOriginalName() ?? 'dokumen-bukti', 100, '');

        DB::transaction(function () use ($b, $data, $fileUploadService, $uploadedDokumen, $dokumenName) {
            $b->update(array_filter([
                'NAMA_PRETASI_PELATIHAN' => $data['nama_prestasi_pelatihan'] ?? null,
                'TEMPAT_PRESTASI_PELATIHAN' => $data['tempat_prestasi_pelatihan'] ?? null,
                'TGL_PRESTASI_PELATIHAN' => $data['tgl_prestasi_pelatihan'] ?? null,
                'KET_PRESTASI_PELATIHAN' => array_key_exists('ket_prestasi_pelatihan', $data) ? ($data['ket_prestasi_pelatihan'] ?? '') : null,
            ], static fn ($value) => $value !== null));

            if ($uploadedDokumen) {
                // Delete old documents before uploading new one
                DokumenPrestasiPelatihan::where('ID_PRESTASI_PELATIHAN', $b->ID_PRESTASI_PELATIHAN)->delete();
                
                $path = $fileUploadService->saveEncrypted($uploadedDokumen, 'bukti/pelatihan');
                DokumenPrestasiPelatihan::create([
                    'ID_PRESTASI_PELATIHAN' => $b->ID_PRESTASI_PELATIHAN,
                    'NAMA_DOK_PRESTASI_PELATIHAN' => $dokumenName,
                    'LINK_DOK_PRESTASI_PELATIHAN' => $path,
                ]);
            }
        });

        return ApiResponse::success(new BuktiPelatihanResource($b->load('dokumen')), 'Bukti pelatihan berhasil diperbarui');
    }

    public function review(Request $request, $id): JsonResponse
    {
        $b = BuktiPelatihan::where('JENIS_PRESTASI_PELATIHAN', self::JENIS)->find($id);
        if ($b && $b->STATUS_PRESTASI_PELATIHAN === 'Dihapus') {
            $b = null;
        }

        if (!$b) {
            return ApiResponse::notFound('Data bukti pelatihan tidak ditemukan');
        }

        $action = $request->input('action');
        $status = $action === 'approve' ? 'Divalidasi' : ($action === 'reject' ? 'Ditolak' : null);

        if (!$status) {
            return ApiResponse::error('Action tidak dikenal', 400);
        }

        $catatan = $request->input('catatan_validator');
        if ($catatan) {
            $status .= '#' . $catatan;
        }

        $b->update([
            'STATUS_PRESTASI_PELATIHAN' => $status,
        ]);

        return ApiResponse::success(
            new BuktiPelatihanResource($b->load('dokumen')),
            $status === 'Divalidasi' ? 'Bukti pelatihan disetujui' : 'Bukti pelatihan ditolak'
        );
    }

    public function destroy($id, FileUploadService $fileUploadService): JsonResponse
    {
        $b = BuktiPelatihan::with('dokumen')
            ->where('JENIS_PRESTASI_PELATIHAN', self::JENIS)
            ->where('STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->find($id);

        if (!$b) {
            return ApiResponse::notFound('Data bukti pelatihan tidak ditemukan');
        }

        $user = Auth::user();
        if ($b->NIP_KARYAWAN !== $user->NIP_KARYAWAN) {
            return ApiResponse::forbidden('Anda tidak berhak menghapus bukti ini');
        }
        
        if ($b->STATUS_PRESTASI_PELATIHAN !== 'Menunggu') {
            return ApiResponse::forbidden('Bukti sudah divalidasi dan tidak dapat dihapus');
        }

        $b->update([
            'STATUS_PRESTASI_PELATIHAN' => 'Dihapus',
        ]);

        return ApiResponse::success(null, 'Bukti pelatihan berhasil dihapus');
    }

    public function file($id, FileUploadService $fileUploadService)
    {
        $b = BuktiPelatihan::with('dokumen')
            ->where('JENIS_PRESTASI_PELATIHAN', self::JENIS)
            ->where('STATUS_PRESTASI_PELATIHAN', '!=', 'Dihapus')
            ->find($id);

        if (!$b) {
            return ApiResponse::notFound('Data bukti pelatihan tidak ditemukan');
        }

        $dok = $b->dokumen->first();
        if (!$dok || !$dok->LINK_DOK_PRESTASI_PELATIHAN) {
            return ApiResponse::notFound('File bukti tidak ditemukan');
        }

        if (!$fileUploadService->exists($dok->LINK_DOK_PRESTASI_PELATIHAN)) {
            return ApiResponse::notFound('File fisik tidak ditemukan di storage');
        }

        try {
            $fileContent = $fileUploadService->getDecrypted($dok->LINK_DOK_PRESTASI_PELATIHAN);
            $finfo = new \finfo(FILEINFO_MIME_TYPE);
            $mimeType = $finfo->buffer($fileContent);
            $extension = pathinfo($dok->LINK_DOK_PRESTASI_PELATIHAN, PATHINFO_EXTENSION);
            $fileName = (!empty($dok->NAMA_DOK_PRESTASI_PELATIHAN) ? $dok->NAMA_DOK_PRESTASI_PELATIHAN : 'bukti') . '.' . $extension;

            return response($fileContent, 200)
                ->header('Content-Type', $mimeType)
                ->header('Content-Disposition', 'inline; filename="' . $fileName . '"');
        } catch (\Exception $e) {
            return ApiResponse::error('Gagal membuka file: ' . $e->getMessage(), 500);
        }
    }
}
