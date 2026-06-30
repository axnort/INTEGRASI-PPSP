<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreTandaTanganRequest;
use App\Models\DokumenKaryawan;
use App\Responses\ApiResponse;
use App\Models\SiMenu;
use App\Services\FileUploadService;
use Exception;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class TandaTanganController extends Controller
{
    protected FileUploadService $fileUpload;

    public function __construct(FileUploadService $fileUpload)
    {
        $this->fileUpload = $fileUpload;
    }

    /**
     * Memeriksa apakah user saat ini memiliki kewenangan eksklusif admin.
     */
    private function hasAdminAccess($user): bool
    {
        return SiMenu::where('NAMA_MENU', 'tanda_tangan_admin')
            ->where('IS_DELETE', false)
            ->whereHas('jabatanStr', function ($query) use ($user) {
                $query->whereIn('ref_jabatan_str.ID_JABATAN', $user->jabatanStr->pluck('ID_JABATAN'));
            })
            ->exists();
    }

    /**
     * Memeriksa perlindungan IDOR.
     */
    private function isAuthorized($user, $targetNip): bool
    {
        if ($user->NIP_KARYAWAN === $targetNip) {
            return true;
        }
        return $this->hasAdminAccess($user);
    }

    /**
     * Create atau Update Dokumen File Tanda Tangan
     */
    public function store(StoreTandaTanganRequest $request): JsonResponse
    {
        try {
            DB::beginTransaction();

            $validatedData = $request->validated();
            $user = auth()->user();
            $targetNip = $validatedData['nip_karyawan'];

            if (!$this->isAuthorized($user, $targetNip)) {
                return ApiResponse::error('Anda tidak memiliki akses untuk mengelola tanda tangan user ini', 403);
            }

            $standardName = 'ttd_' . $targetNip;

            $dokTandaTangan = DokumenKaryawan::where('NIP_KARYAWAN', $targetNip)
                ->where('NAMA_DOK_KARYAWAN', $standardName)
                ->first();

            $file = $request->file('file_tanda_tangan');

            // Jika sudah ada record, hapus fisik terenkripsi yang lama terlebih dahulu dari storage
            if ($dokTandaTangan && $dokTandaTangan->LINK_DOK_KARYAWAN) {
                if ($this->fileUpload->exists($dokTandaTangan->LINK_DOK_KARYAWAN)) {
                    $this->fileUpload->delete($dokTandaTangan->LINK_DOK_KARYAWAN);
                }
            }

            // Upload dan enkripsi letak fisik ke storage menggunakan helper FileUploadService (akan otomatis menjadi nama random)
            $filePath = $this->fileUpload->saveEncrypted(
                $file,
                'dokumen-karyawan'
            );

            // Simpan / Update basis data menggunakan referensi path beserta penamaan mutlaknya
            if ($dokTandaTangan) {
                $dokTandaTangan->update([
                    'LINK_DOK_KARYAWAN' => $filePath,
                    'STATUS_DOK_KARYAWAN' => 'Aktif'
                ]);
            } else {
                $dokTandaTangan = DokumenKaryawan::create([
                    'NIP_KARYAWAN' => $targetNip,
                    'NAMA_DOK_KARYAWAN' => $standardName,
                    'STATUS_DOK_KARYAWAN' => 'Aktif',
                    'LINK_DOK_KARYAWAN' => $filePath
                ]);
            }

            DB::commit();

            return ApiResponse::success(
                ['id_dok_karyawan' => $dokTandaTangan->ID_DOK_KARYAWAN],
                'Tanda tangan beserta berkas fisik berhasil disimpan'
            );

        } catch (Exception $e) {
            DB::rollBack();
            return ApiResponse::error('Gagal menyimpan fisik tanda tangan: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Mengunduh/Melayani aliran fisik file Tanda Tangan terenkripsi.
     */
    public function show($nip_karyawan)
    {
        try {
            $user = auth()->user();

            if (!$this->isAuthorized($user, $nip_karyawan)) {
                return ApiResponse::error('Akses ditolak', 403);
            }

            $dokTandaTangan = DokumenKaryawan::where('NIP_KARYAWAN', $nip_karyawan)
                ->where('NAMA_DOK_KARYAWAN', 'like', 'ttd_%')
                ->first();

            if (!$dokTandaTangan || !$dokTandaTangan->LINK_DOK_KARYAWAN) {
                return ApiResponse::error('Tanda Tangan tidak ditemukan', 404);
            }

            if (!$this->fileUpload->exists($dokTandaTangan->LINK_DOK_KARYAWAN)) {
                return ApiResponse::error('File fisik Tanda Tangan tidak dapat direlokasi di server', 404);
            }

            // Dekripsi konten file
            $fileContent = $this->fileUpload->getDecrypted($dokTandaTangan->LINK_DOK_KARYAWAN);

            $extension = pathinfo($dokTandaTangan->LINK_DOK_KARYAWAN, PATHINFO_EXTENSION);
            $fileName = $dokTandaTangan->NAMA_DOK_KARYAWAN . '.' . $extension;

            return response()->streamDownload(function () use ($fileContent) {
                echo $fileContent;
            }, $fileName);

        } catch (Exception $e) {
            return ApiResponse::error('Gagal memuat tanda tangan: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Hapus record beserta file terenkripsinya di storage (FileSystem Server).
     */
    public function destroy($nip_karyawan): JsonResponse
    {
        try {
            DB::beginTransaction();
            $user = auth()->user();

            if (!$this->isAuthorized($user, $nip_karyawan)) {
                return ApiResponse::error('Akses ditolak', 403);
            }

            $dokTandaTangan = DokumenKaryawan::where('NIP_KARYAWAN', $nip_karyawan)
                ->where('NAMA_DOK_KARYAWAN', 'like', 'ttd_%')
                ->first();

            if (!$dokTandaTangan) {
                return ApiResponse::error('Tanda Tangan tidak ditemukan', 404);
            }

            // Bersihkan physical file jika ada
            if ($dokTandaTangan->LINK_DOK_KARYAWAN && $this->fileUpload->exists($dokTandaTangan->LINK_DOK_KARYAWAN)) {
                $this->fileUpload->delete($dokTandaTangan->LINK_DOK_KARYAWAN);
            }

            $dokTandaTangan->delete();

            DB::commit();

            return ApiResponse::success(null, 'Tanda Tangan berhasil dihapus beserta file fisiknya');

        } catch (Exception $e) {
            DB::rollBack();
            return ApiResponse::error('Gagal menghapus tanda tangan: ' . $e->getMessage(), 500);
        }
    }
}
