<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreMstKelasRequest;
use App\Http\Requests\Kurikulum\UpdateMstKelasRequest;
use App\Http\Resources\Kurikulum\MstKelasResource;
use App\Models\Kurikulum\MstKelas;
use App\Models\Karyawan;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use App\Models\Kurikulum\TrJabatan;
use Exception;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class MstKelasController extends Controller
{

    // Menampilkan Daftar Kelas
    public function index(Request $request)
    {
        $mstKelas = MstKelas::with(['tingkat', 'programKeahlian', 'waliKelas.currentJabatan.jabatan'])->withCount('siswaKelas as jumlah_siswa')->where('IS_DELETE', 0);

        if ($request->boolean('all')) {
            return response()->json([
                'message' => 'Daftar semua kelas',
                'data' => MstKelasResource::collection($mstKelas->get()),
            ], 200);
        }

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstKelas = $mstKelas->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Daftar semua kelas',
            'data' => MstKelasResource::collection($mstKelas->getCollection()),
            'meta' => [
                'page' => $mstKelas->currentPage(),
                'pages' => $mstKelas->lastPage(),
                'per_page' => $mstKelas->perPage(),
                'total' => $mstKelas->total(),
            ],
        ], 200);
    }

    // Menambah Kelas Baru
    public function store(StoreMstKelasRequest $request)
    {
        $validated = $request->validated();
        $nipKaryawan = trim((string) $validated['NIP_KARYAWAN']);
        $waliRoleData = [
            'TGL_MULAI_JABATAN' => $validated['TGL_MULAI_JABATAN'] ?? now()->toDateString(),
            'TGL_SELESAI_JABATAN' => $validated['TGL_SELESAI_JABATAN'] ?? '9999-12-31',
            'NO_SK_JABATAN' => $validated['NO_SK_JABATAN'] ?? '-',
        ];
        $kelasData = Arr::only($validated, ['ID_TINGKAT', 'ID_PROG_KEAHLIAN', 'KODE_KELAS', 'KUOTA_KELAS']);
        $kelasData['NIP_KARYAWAN'] = $nipKaryawan;
        $kelasData['IS_DELETE'] = 0;

        // cek sudah punya kelas atau belum
        $alreadyHasClass = MstKelas::where('NIP_KARYAWAN', $nipKaryawan)
            ->where('IS_DELETE', 0)
            ->exists();

        if ($alreadyHasClass) {
            return response()->json([
                'message' => 'Wali kelas sudah memiliki kelas'
            ], 400);
        }

        $this->ensureWaliKelasRole($nipKaryawan, $waliRoleData);

        $mstKelas = MstKelas::create($kelasData);
        $mstKelas->load(['tingkat', 'programKeahlian', 'waliKelas.currentJabatan.jabatan'])->loadCount('siswaKelas as jumlah_siswa');

        return response()->json([
            'message' => 'Kelas berhasil ditambahkan',
            'data' => new MstKelasResource($mstKelas)
        ], 201);
    }

    // Menampilkan Kelas Berdasarkan ID
    public function show(MstKelas $mstKelas)
    {
        if ($mstKelas->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Kelas tidak ditemukan'
            ], 404);
        }

        $mstKelas->load(['tingkat', 'programKeahlian', 'waliKelas.currentJabatan.jabatan'])->loadCount('siswaKelas as jumlah_siswa');

        return response()->json([
            'message' => 'Detail kelas ditemukan',
            'data' => new MstKelasResource($mstKelas)
        ], 200);
    }

    // Mengubah Data Kelas
    public function update(UpdateMstKelasRequest $request, MstKelas $mstKelas)
    {
        if ($mstKelas->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus'
            ], 400);
        }

        $validated = $request->validated();
        $nipKaryawan = trim((string) $validated['NIP_KARYAWAN']);
        $targetKelasId = $mstKelas->getKey() ?? $mstKelas->ID_KELAS;

        $waliRoleData = [
            'TGL_MULAI_JABATAN' => $validated['TGL_MULAI_JABATAN'] ?? now()->toDateString(),
            'TGL_SELESAI_JABATAN' => $validated['TGL_SELESAI_JABATAN'] ?? '9999-12-31',
            'NO_SK_JABATAN' => $validated['NO_SK_JABATAN'] ?? '-',
        ];

        // cek kecuali kelas ini sendiri
        $alreadyHasClass = MstKelas::where('NIP_KARYAWAN', $nipKaryawan)
            ->where('ID_KELAS', '!=', $targetKelasId)
            ->where('IS_DELETE', 0)
            ->exists();

        if ($alreadyHasClass) {
            return response()->json([
                'message' => 'Wali kelas sudah memiliki kelas lain'
            ], 400);
        }

        $this->ensureWaliKelasRole($nipKaryawan, $waliRoleData);

        $updateData = Arr::only($validated, ['ID_TINGKAT', 'ID_PROG_KEAHLIAN', 'KODE_KELAS', 'KUOTA_KELAS']);
        $updateData['NIP_KARYAWAN'] = $nipKaryawan;

        $mstKelas->update($updateData);
        $mstKelas->load(['tingkat', 'programKeahlian', 'waliKelas'])->loadCount('siswaKelas as jumlah_siswa');

        return response()->json([
            'message' => 'Kelas berhasil diperbarui',
            'data' => new MstKelasResource($mstKelas)
        ], 200);
    }

    // Menghapus Data Kelas
    public function destroy(MstKelas $mstKelas)
    {
        if ($mstKelas->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Kelas sudah dihapus'
            ], 200);
        }

        try {
        DB::transaction(function () use ($mstKelas) {

            $mstKelas->siswaKelas()->delete();

            $mstKelas->update([
                'IS_DELETE' => 1
            ]);
        });

        return response()->json([
            'status' => true,
            'message' => 'Kelas berhasil dihapus'
        ], 200);

    } catch (Exception $e) {

        // Error foreign key constraint
        if ($e->getCode() == '23000') {
            return response()->json([
                'status' => false,
                'message' => 'Kelas tidak dapat dihapus karena masih memiliki data nilai siswa.'
            ], 422);
        }

        return response()->json([
            'status' => false,
            'message' => 'Terjadi kesalahan database.',
            'errors' => $e->getMessage()
        ], 500);

    }

        return response()->json([
            'message' => 'Kelas berhasil dihapus',
        ], 200);
    }

    // Mencari Data Kelas
    public function search(Request $request)
    {
        $keyword = $request->keyword;

        $mstKelas = MstKelas::with(['tingkat', 'programKeahlian'])
            ->where('IS_DELETE', 0)
            ->where(function ($mstKelas) use ($keyword) {
                $mstKelas->where('KODE_KELAS', 'like', '%' . $keyword . '%');
            });

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstKelas = $mstKelas->paginate($perPage)->appends($request->query());

        if ($mstKelas->isEmpty()) {
            return response()->json([
                'message' => 'Data Kelas tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data Kelas ditemukan',
            'data' => MstKelasResource::collection($mstKelas->getCollection()),
            'meta' => [
                'page' => $mstKelas->currentPage(),
                'pages' => $mstKelas->lastPage(),
                'per_page' => $mstKelas->perPage(),
                'total' => $mstKelas->total(),
            ],
        ], 200);
    }

    // Ambil Wali Kelas yang Kosong
    public function getAvailableWaliKelas(): JsonResponse
    {
        $wali = Karyawan::query()
            ->join('tr_jabatan', 'tr_jabatan.NIP_KARYAWAN', '=', 'mst_karyawan.NIP_KARYAWAN')
            ->where(function ($query) {
                $query->whereNull('mst_karyawan.IS_DELETE')
                    ->orWhere('mst_karyawan.IS_DELETE', 0);
            })
            ->whereHas('jabatanStr', function ($query) {
                $query->where('DESKRIPSI_JABATAN', 'Guru');
            })
            ->where(function ($query) {
                $today = now()->toDateString();
                $query->where('tr_jabatan.TGL_MULAI_JABATAN', '<=', $today)
                    ->where(function ($q) use ($today) {
                        $q->whereNull('tr_jabatan.TGL_SELESAI_JABATAN')
                            ->orWhere('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $today);
                    });
            })
            ->whereNotIn('mst_karyawan.NIP_KARYAWAN', function ($query) {
                $query->select('NIP_KARYAWAN')
                    ->from('mst_kelas')
                    ->where('IS_DELETE', 0)
                    ->whereNotNull('NIP_KARYAWAN');
            })
            ->select('mst_karyawan.NIP_KARYAWAN', 'mst_karyawan.NAMA_KARYAWAN', 'mst_karyawan.JABATAN_FUNGSIONAL')
            ->distinct()
            ->orderBy('mst_karyawan.NAMA_KARYAWAN', 'asc')
            ->get();

        return response()->json([
            'message' => 'Wali kelas tersedia',
            'data' => $wali
        ]);
    }

    public function kelasSaya(Request $request)
    {
        $user = $request->user();

        if (!$user) {
            return response()->json([
                'message' => 'User tidak terautentikasi',
            ], 401);
        }

        $nipKaryawan = $user->NIP_KARYAWAN ?? null;
        $emailKaryawan = $user->EMAIL_KARYAWAN ?? $user->email ?? null;

        if (!$nipKaryawan && $emailKaryawan) {
            $karyawan = Karyawan::where('EMAIL_KARYAWAN', $emailKaryawan)->first();

            if (!$karyawan) {
                return response()->json([
                    'message' => 'Data karyawan tidak ditemukan',
                ], 404);
            }

            $nipKaryawan = $karyawan->NIP_KARYAWAN;
        }

        if (!$nipKaryawan) {
            return response()->json([
                'message' => 'NIP karyawan tidak ditemukan',
            ], 404);
        }

        $kelas = MstKelas::with(['tingkat', 'programKeahlian', 'waliKelas.currentJabatan.jabatan'])
            ->withCount('siswaKelas as jumlah_siswa')
            ->where('NIP_KARYAWAN', $nipKaryawan)
            ->where('IS_DELETE', 0)
            ->first();

        if (!$kelas) {
            return response()->json([
                'message' => 'Kelas wali tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Kelas wali ditemukan',
            'data' => new MstKelasResource($kelas),
        ], 200);
    }

    private function ensureWaliKelasRole(string $nipKaryawan, array $roleData = []): void
    {
        $exists = TrJabatan::where('NIP_KARYAWAN', $nipKaryawan)
            ->whereHas('jabatanStr', function ($query) {
                $query->where('DESKRIPSI_JABATAN', 'Wali Kelas');
            })
            ->exists();

        $request = Request::create('', 'POST', [
            'NIP_KARYAWAN' => $nipKaryawan,
            'NIP_KARYAWAN_BARU' => $nipKaryawan,
            'TGL_MULAI_JABATAN' => $roleData['TGL_MULAI_JABATAN'] ?? now()->toDateString(),
            'TGL_SELESAI_JABATAN' => $roleData['TGL_SELESAI_JABATAN'] ?? '9999-12-31',
            'NO_SK_JABATAN' => $roleData['NO_SK_JABATAN'] ?? '-',
        ]);

        if ($exists) {
            app(TrJabatanController::class)->updateWaliKelas($request, $nipKaryawan);
            return;
        }

        app(TrJabatanController::class)->addWaliKelas($request);
    }
}
