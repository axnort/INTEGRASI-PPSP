<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreDokumenKaryawanRequest;
use App\Http\Resources\DokumenKaryawanCollection;
use App\Models\DokumenKaryawan;
use App\Responses\ApiResponse;
use App\Services\FileUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class DokumenKaryawanController extends Controller
{
    protected FileUploadService $fileUpload;

    public function __construct(FileUploadService $fileUpload)
    {
        $this->fileUpload = $fileUpload;
    }

    public function index(Request $request): JsonResponse
    {
        try {
            $perPage = $request->query('per_page');
            $filter = $request->query('filter', '');
            $status = strtolower((string) $request->query('status', 'all'));

            $query = DokumenKaryawan::where(function($q) use ($filter) {
                $q->where('NAMA_DOK_KARYAWAN', 'like', '%' . $filter . '%')
                ->orWhereHas('karyawan', function($queryKaryawan) use ($filter) {
                    $queryKaryawan->where('NAMA_KARYAWAN', 'like', '%' . $filter . '%')
                                    ->orWhere('NIP_KARYAWAN', 'like', '%' . $filter . '%');
                });
            })
            ->when(in_array($status, ['valid', 'invalid'], true), function ($query) use ($status) {
                $query->where('STATUS_DOK_KARYAWAN', $status);
            })
            ->with('karyawan')
            ->orderBy('ID_DOK_KARYAWAN', 'desc');

            if ($perPage) {
                $paginated = $query->paginate($perPage);
                $data = new DokumenKaryawanCollection($paginated);
                $paginationData = [
                    'currentPage' => $paginated->currentPage(),
                    'lastPage' => $paginated->lastPage(),
                    'perPage' => $paginated->perPage(),
                    'total' => $paginated->total(),
                    'nextPageUrl' => $paginated->nextPageUrl(),
                    'prevPageUrl' => $paginated->previousPageUrl(),
                ];
            } else {
                $data = new DokumenKaryawanCollection($query->get());
                $paginationData = null;
            }

            if ($data->isEmpty()) {
                return ApiResponse::success([], 'Data tidak ditemukan');
            }

            return ApiResponse::success([
                'items' => $data,
                'pagination' => $paginationData
            ], 'Data berhasil diambil');

        } catch (\Exception $e) {
            return ApiResponse::error('Gagal mengambil data: ' . $e->getMessage(), 500);
        }
    }

    public function store(StoreDokumenKaryawanRequest $request): JsonResponse
    {
        try {
            $validated = $request->validated();
            $validatedData = [
                'NIP_KARYAWAN' => $validated['nip_karyawan'],
                'NAMA_DOK_KARYAWAN' => $validated['nama_dok_karyawan'],
                'STATUS_DOK_KARYAWAN' => 'valid',
            ];

            if ($request->hasFile('file_dok_karyawan')) {
                // Menggunakan saveEncrypted sesuai kebutuhan dokumen karyawan yang sensitif
                $filePath = $this->fileUpload->saveEncrypted(
                    $request->file('file_dok_karyawan'),
                    'dokumen-karyawan'
                );
                $validatedData['LINK_DOK_KARYAWAN'] = $filePath;
            }

            $dokKaryawan = DokumenKaryawan::create($validatedData);

            return ApiResponse::success(
                new DokumenKaryawanCollection(collect([$dokKaryawan])),
                'Data berhasil disimpan'
            );

        } catch (\Exception $e) {
            return ApiResponse::error('Gagal menyimpan data: ' . $e->getMessage(), 500);
        }
    }

    public function download($id_dokumen_karyawan)
    {
        try {
            $dokKaryawan = DokumenKaryawan::findOrFail($id_dokumen_karyawan);

            if ($dokKaryawan->STATUS_DOK_KARYAWAN === 'invalid') {
                return ApiResponse::error('Dokumen yang sudah dihapus tidak dapat didownload', 400);
            }

            if (!$dokKaryawan->LINK_DOK_KARYAWAN) {
                return ApiResponse::error('Path file tidak terdefinisi', 404);
            }

            if (!$this->fileUpload->exists($dokKaryawan->LINK_DOK_KARYAWAN)) {
                return ApiResponse::error('File fisik tidak ditemukan di storage', 404);
            }

            $fileContent = $this->fileUpload->getDecrypted($dokKaryawan->LINK_DOK_KARYAWAN);

            $finfo = new \finfo(FILEINFO_MIME_TYPE);
            $mimeType = $finfo->buffer($fileContent);

            $extension = pathinfo($dokKaryawan->LINK_DOK_KARYAWAN, PATHINFO_EXTENSION);
            $fileName = Str::slug($dokKaryawan->NAMA_DOK_KARYAWAN) . '.' . $extension;

            return response()->streamDownload(
                function () use ($fileContent) {
                    echo $fileContent;
                }, 
                $fileName, 
                [
                    'Content-Type'        => $mimeType,
                    'Content-Disposition' => 'attachment; filename="' . $fileName . '"',
                    'Pragma'              => 'public',
                    'Cache-Control'       => 'must-revalidate, post-check=0, pre-check=0',
                ]
            );

        } catch (\Illuminate\Database\Eloquent\ModelNotFoundException $e) {
            return ApiResponse::error('Data dokumen tidak ditemukan', 404);
        } catch (\Exception $e) {
            return ApiResponse::error('Gagal mendownload file: ' . $e->getMessage(), 500);
        }
    }

    public function destroy($id_dokumen_karyawan): JsonResponse
    {
        try {
            $dokKaryawan = DokumenKaryawan::find($id_dokumen_karyawan);

            if (!$dokKaryawan) {
                return ApiResponse::error('Data tidak ditemukan', 404);
            }

            if ($dokKaryawan->STATUS_DOK_KARYAWAN === 'invalid') {
                return ApiResponse::error('Data sudah dihapus', 400);
            }

            $dokKaryawan->STATUS_DOK_KARYAWAN = 'invalid';
            $dokKaryawan->save();

            return ApiResponse::success(null, 'Data berhasil dihapus');
        } catch (\Exception $e) {
            return ApiResponse::error('Gagal menghapus data: ' . $e->getMessage(), 500);
        }
    }
}
