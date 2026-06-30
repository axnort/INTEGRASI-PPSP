<?php

namespace App\Http\Controllers;

use App\Http\Requests\AssignJabatanRequest;
use App\Http\Requests\StoreKaryawanRequest;
use App\Http\Requests\UpdateKaryawanRequest;
use App\Http\Requests\UnassignJabatanRequest;
use App\Http\Resources\KaryawanCollection;
use App\Http\Resources\KaryawanResource;
use App\Models\Karyawan;
use App\Models\JabatanStr;
use App\Responses\ApiResponse;
use App\Services\FileUploadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;

class KaryawanController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');
        $status = $request->query('status', '');
        $jabatan = $request->query('jabatan');

        $query = Karyawan::where('IS_DELETE', 0)
            ->where(function($q) use ($filter) {
                $q->where('NAMA_KARYAWAN', 'like', "%$filter%")
                ->orWhere('NIP_KARYAWAN', 'like', "%$filter%");
            })
            ->whereRaw('LOWER(STATUS_KEPEGAWAIAN) LIKE ?', ["%$status%"]);

        if ($jabatan) {
            $today = now()->toDateString();
            $query->whereHas('jabatanStr', function ($q) use ($jabatan, $today) {
                $q->where('ref_jabatan_str.ID_JABATAN', $jabatan)
                  ->where('tr_jabatan.TGL_MULAI_JABATAN', '<=', $today)
                  ->where('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $today);
            });
        }

        $query->with(['unit', 'jabatanStr'])
            ->orderBy('NAMA_KARYAWAN', 'asc');

        if ($request->has('per_page')) {
            $karyawans = $query->paginate($perPage);
            $list = new KaryawanCollection($karyawans);
            
            $paginationData = [
                'current_page'  => $karyawans->currentPage(),
                'last_page'     => $karyawans->lastPage(),
                'per_page'      => $karyawans->perPage(),
                'total'         => $karyawans->total(),
                'next_page_url' => $karyawans->nextPageUrl(),
                'prev_page_url' => $karyawans->previousPageUrl(),
            ];
        } else {
            $karyawans = $query->get();
            $list = new KaryawanCollection($karyawans);
            $paginationData = null;
        }

        if ($karyawans->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([
            $list,
            $paginationData
        ], 'Data karyawan berhasil diambil');
    }

    public function show($nip_karyawan): JsonResponse
    {
        $karyawan = Karyawan::where('NIP_KARYAWAN', $nip_karyawan)->where('IS_DELETE', 0)
            ->firstOrFail();

        return ApiResponse::success(new KaryawanResource($karyawan), 'Data karyawan berhasil diambil');
    }

    public function update(UpdateKaryawanRequest $request, $nip_karyawan, FileUploadService $fileUploadService): JsonResponse
    {
        $karyawan = Karyawan::where('NIP_KARYAWAN', $nip_karyawan)->where('IS_DELETE', 0)->firstOrFail();
        $oldJabatanFungsional = $karyawan->JABATAN_FUNGSIONAL;

        $data = $request->validated();

        $mappedData = [];
        $keyMap = [
            'nip_karyawan' => 'NIP_KARYAWAN',
            'nama_karyawan' => 'NAMA_KARYAWAN',
            'nama_lengkap_gelar' => 'NAMA_LENGKAP_GELAR',
            'golongan_karyawan' => 'GOLONGAN_KARYAWAN',
            'jabatan_fungsional' => 'JABATAN_FUNGSIONAL',
            'tgl_masuk' => 'TANGGAL_MASUK',
            'status_kepegawaian' => 'STATUS_KEPEGAWAIAN',
            'nik_karyawan' => 'NIK_KARYAWAN',
            'tempat_lahir_karyawan' => 'TEMPAT_LAHIR_KARYAWAN',
            'gender_karyawan' => 'GENDER_KARYAWAN',
            'tgl_lahir_karyawan' => 'TGL_LAHIR_KARYAWAN',
            'alamat_karyawan' => 'ALAMAT_KARYAWAN',
            'no_hp_karyawan' => 'NO_HP_KARYAWAN',
            'email_karyawan' => 'EMAIL_KARYAWAN',
            'password_karyawan' => 'PASSWORD_KARYAWAN',
            'pendidikan_terakhir_karyawan' => 'PEND_TERAKHIR_KARYAWAN',
            'prodi_karyawan' => 'PRODI_KARYAWAN',
            'sertifikat_pendidik' => 'SERTIFIKAT_PENDIDIK',
            'link_foto_karyawan' => 'LINK_FOTO_KARYAWAN',
            'id_unit' => 'ID_UNIT',
        ];

        if ($request->hasFile('foto_karyawan')) {
            $filePath = $fileUploadService->save(
                $request->file('foto_karyawan'),
                'karyawan'
            );
            $mappedData['LINK_FOTO_KARYAWAN'] = $filePath;
        }

        foreach ($data as $key => $val) {
            if (isset($keyMap[$key])) {
                $mappedData[$keyMap[$key]] = $val;
            }
        }

        $karyawan->update($mappedData);

        // Handle assignment/unassignment in tr_jabatan based on jabatan_fungsional
        if (array_key_exists('jabatan_fungsional', $data) && $oldJabatanFungsional !== $mappedData['JABATAN_FUNGSIONAL']) {
            if ($oldJabatanFungsional) {
                $oldJabatanStr = JabatanStr::where('DESKRIPSI_JABATAN', $oldJabatanFungsional)->first();
                if ($oldJabatanStr) {
                    $karyawan->jabatanStr()->detach($oldJabatanStr->ID_JABATAN);
                }
            }

            if (!empty($mappedData['JABATAN_FUNGSIONAL'])) {
                $newJabatanStr = JabatanStr::where('DESKRIPSI_JABATAN', $mappedData['JABATAN_FUNGSIONAL'])->first();
                if ($newJabatanStr) {
                    $exists = $karyawan->jabatanStr()->where('tr_jabatan.ID_JABATAN', $newJabatanStr->ID_JABATAN)->exists();
                    if (!$exists) {
                        $karyawan->jabatanStr()->attach($newJabatanStr->ID_JABATAN, [
                            'TGL_MULAI_JABATAN' => $mappedData['TANGGAL_MASUK'] ?? date('Y-m-d'),
                            'TGL_SELESAI_JABATAN' => '9999-12-31',
                            'NO_SK_JABATAN' => '-',
                        ]);
                    }
                }
            }
        }

        return ApiResponse::success(new KaryawanResource($karyawan), 'Data karyawan berhasil diperbarui');
    }

    public function destroy($nip_karyawan): JsonResponse
    {
        $karyawan = Karyawan::where('NIP_KARYAWAN', $nip_karyawan)->where('IS_DELETE', 0)->firstOrFail();

        $karyawan->IS_DELETE = 1;
        $karyawan->save();

        return ApiResponse::success(null, 'Data karyawan berhasil dihapus');
    }

    public function store(StoreKaryawanRequest $request, FileUploadService $fileUploadService): JsonResponse
    {
        $data = $request->validated();

        $mappedData = [];
        $keyMap = [
            'nip_karyawan' => 'NIP_KARYAWAN',
            'nama_karyawan' => 'NAMA_KARYAWAN',
            'nama_lengkap_gelar' => 'NAMA_LENGKAP_GELAR',
            'golongan_karyawan' => 'GOLONGAN_KARYAWAN',
            'jabatan_fungsional' => 'JABATAN_FUNGSIONAL',
            'tgl_masuk' => 'TANGGAL_MASUK',
            'status_kepegawaian' => 'STATUS_KEPEGAWAIAN',
            'nik_karyawan' => 'NIK_KARYAWAN',
            'tempat_lahir_karyawan' => 'TEMPAT_LAHIR_KARYAWAN',
            'gender_karyawan' => 'GENDER_KARYAWAN',
            'tgl_lahir_karyawan' => 'TGL_LAHIR_KARYAWAN',
            'alamat_karyawan' => 'ALAMAT_KARYAWAN',
            'no_hp_karyawan' => 'NO_HP_KARYAWAN',
            'email_karyawan' => 'EMAIL_KARYAWAN',
            'password_karyawan' => 'PASSWORD_KARYAWAN',
            'pendidikan_terakhir_karyawan' => 'PEND_TERAKHIR_KARYAWAN',
            'prodi_karyawan' => 'PRODI_KARYAWAN',
            'sertifikat_pendidik' => 'SERTIFIKAT_PENDIDIK',
            'link_foto_karyawan' => 'LINK_FOTO_KARYAWAN',
            'id_unit' => 'ID_UNIT',
        ];

        if ($request->hasFile('foto_karyawan')) {
            $filePath = $fileUploadService->save(
                $request->file('foto_karyawan'),
                'karyawan'
            );
            $mappedData['LINK_FOTO_KARYAWAN'] = $filePath;
        }

        foreach ($data as $key => $val) {
            if (isset($keyMap[$key])) {
                $mappedData[$keyMap[$key]] = $val;
            }
        }

        $newKaryawan = new Karyawan();
        $newKaryawan->fill($mappedData);
        $newKaryawan->save();

        if (!empty($mappedData['JABATAN_FUNGSIONAL'])) {
            $jabatanStr = JabatanStr::where('DESKRIPSI_JABATAN', $mappedData['JABATAN_FUNGSIONAL'])->first();
            if ($jabatanStr) {
                $newKaryawan->jabatanStr()->attach($jabatanStr->ID_JABATAN, [
                    'TGL_MULAI_JABATAN' => $mappedData['TANGGAL_MASUK'] ?? date('Y-m-d'),
                    'TGL_SELESAI_JABATAN' => '9999-12-31',
                    'NO_SK_JABATAN' => '-',
                ]);
            }
        }

        return ApiResponse::success(new KaryawanResource($newKaryawan), 'Data karyawan berhasil disimpan', 201);
    }

    public function showCurrent(): JsonResponse
    {
        $user = Auth::user()->load('jabatanStr');

        return ApiResponse::success(new KaryawanResource($user), 'Data karyawan berhasil diambil');
    }

    public function assignJabatan(AssignJabatanRequest $request): JsonResponse
    {
        $karyawan = Karyawan::where('NIP_KARYAWAN', $request->nip_karyawan)->where('IS_DELETE', 0)->firstOrFail();

        $payload = [];
        foreach ($request->data_jabatan as $item) {
            $payload[$item['id_jabatan']] = [
                'TGL_MULAI_JABATAN'   => $item['tgl_mulai_jabatan'],
                'TGL_SELESAI_JABATAN' => $item['tgl_selesai_jabatan'] ?? '9999-12-31',
                'NO_SK_JABATAN'       => $item['no_sk_jabatan'],
            ];
        }

        $karyawan->jabatanStr()->sync($payload);

        return ApiResponse::success(null, 'Jabatan berhasil di-assign');
    }

    public function unassignJabatan(UnassignJabatanRequest $request): JsonResponse
    {
        $karyawan = Karyawan::where('NIP_KARYAWAN', $request->nip_karyawan)->where('IS_DELETE', 0)->firstOrFail();

        $karyawan->jabatanStr()->detach($request->id_jabatan);

        return ApiResponse::success(null, 'Jabatan berhasil di-unassign');
    }

    /**
     * Attach a single jabatan to multiple karyawan.
     * Uses syncWithoutDetaching so existing jabatan per karyawan are preserved.
     */
    public function batchAttachJabatan(Request $request): JsonResponse
    {
        $request->validate([
            'id_jabatan' => 'required|integer|exists:ref_jabatan_str,ID_JABATAN',
            'data_karyawan' => 'required|array|min:1',
            'data_karyawan.*.nip_karyawan' => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
            'data_karyawan.*.tgl_mulai_jabatan' => 'required|date',
            'data_karyawan.*.tgl_selesai_jabatan' => 'nullable|date|after_or_equal:data_karyawan.*.tgl_mulai_jabatan',
            'data_karyawan.*.no_sk_jabatan' => 'required|string|max:100',
        ]);

        $idJabatan = $request->id_jabatan;

        foreach ($request->data_karyawan as $item) {
            $karyawan = Karyawan::where('NIP_KARYAWAN', $item['nip_karyawan'])
                ->where('IS_DELETE', 0)
                ->first();

            if ($karyawan) {
                $karyawan->jabatanStr()->syncWithoutDetaching([
                    $idJabatan => [
                        'TGL_MULAI_JABATAN'   => $item['tgl_mulai_jabatan'],
                        'TGL_SELESAI_JABATAN' => $item['tgl_selesai_jabatan'] ?? '9999-12-31',
                        'NO_SK_JABATAN'       => $item['no_sk_jabatan'],
                    ]
                ]);
            }
        }

        return ApiResponse::success(null, 'Jabatan berhasil di-assign ke karyawan terpilih');
    }
}
