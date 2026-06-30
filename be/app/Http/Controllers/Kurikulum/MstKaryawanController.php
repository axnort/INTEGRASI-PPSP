<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Models\Kurikulum\Karyawan;
use App\Http\Resources\KaryawanCollection;
use App\Responses\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;

class MstKaryawanController extends Controller
{
    // Menampilkan Daftar Karyawan
    public function index(Request $request): JsonResponse
    {
        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');
        $status = $request->query('status', '');
        $jabatan = $request->query('jabatan');

        $query = Karyawan::where('IS_DELETE', 0)
            ->where(function ($q) use ($filter) {
                $q->where('NAMA_KARYAWAN', 'like', "%$filter%")
                  ->orWhere('NIP_KARYAWAN', 'like', "%$filter%");
            })
            ->whereRaw('LOWER(STATUS_KEPEGAWAIAN) LIKE ?', ["%$status%"]);

        if ($jabatan) {
            $today = now()->toDateString();

            $query->whereHas('jabatanStr', function ($q) use ($jabatan, $today) {
                $q->where('tr_jabatan.TGL_MULAI_JABATAN', '<=', $today)
                  ->where('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $today);

                if (is_numeric($jabatan)) {
                    $q->where('ref_jabatan_str.ID_JABATAN', $jabatan);
                    return;
                }

                $q->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', "%$jabatan%");
            });
        }
        if ($request->boolean('exclude_pembimbing')) {
            $today = now()->toDateString();
            $query->whereNotIn('NIP_KARYAWAN', function ($q) use ($today) {
                $q->select('tr_jabatan.NIP_KARYAWAN')
                  ->from('tr_jabatan')
                  ->join('ref_jabatan_str', 'tr_jabatan.ID_JABATAN', '=', 'ref_jabatan_str.ID_JABATAN')
                  ->whereIn('ref_jabatan_str.DESKRIPSI_JABATAN', ['Guru Pembimbing', 'Koordinator PKL'])
                  ->where('tr_jabatan.TGL_MULAI_JABATAN', '<=', $today)
                  ->where(function ($sub) use ($today) {
                      $sub->where('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $today)
                          ->orWhereNull('tr_jabatan.TGL_SELESAI_JABATAN');
                  });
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

    // Menambah Karyawan Baru
    public function store(Request $request)
    {
        $validated = $request->validate([
            'NIP_KARYAWAN' => 'required|string|max:20|unique:mst_karyawan,NIP_KARYAWAN',
            'NAMA_KARYAWAN' => 'required|string|max:50',
            'EMAIL_KARYAWAN' => 'required|email|unique:mst_karyawan,EMAIL_KARYAWAN',
            'PASSWORD_KARYAWAN' => 'required|string|min:6',
            'JABATAN_FUNGSIONAL' => 'required|string|max:50',
            'NO_HP_KARYAWAN' => 'nullable|string|max:20',
        ]);

        $karyawan = Karyawan::create([
            'NIP_KARYAWAN' => $validated['NIP_KARYAWAN'],
            'NAMA_KARYAWAN' => $validated['NAMA_KARYAWAN'],
            'EMAIL_KARYAWAN' => $validated['EMAIL_KARYAWAN'],
            'PASSWORD_KARYAWAN' => Hash::make($validated['PASSWORD_KARYAWAN']),
            'JABATAN_FUNGSIONAL' => $validated['JABATAN_FUNGSIONAL'],
            'NO_HP_KARYAWAN' => $validated['NO_HP_KARYAWAN'] ?? null,
            'IS_DELETE' => 0
        ]);

        return response()->json([
            'message' => 'Karyawan berhasil dibuat',
            'data' => $karyawan
        ], 201);
    }

    // Menampilkan Karyawan Berdasarkan NIP
    public function show(Karyawan $mstKaryawan)
    {
        if ($mstKaryawan->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data karyawan tidak ditemukan'
            ], 404);
        }

        return response()->json([
            'message' => 'Detail karyawan berhasil diambil',
            'data' => $mstKaryawan
        ], 200);
    }

    // Mengubah Data Karyawan
    public function update(Request $request, Karyawan $mstKaryawan)
    {
        if ($mstKaryawan->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data karyawan sudah dihapus'
            ], 400);
        }

        $validated = $request->validate([
            'NIP_KARYAWAN' => 'sometimes|string|max:20|unique:mst_karyawan,NIP_KARYAWAN,' . $mstKaryawan->ID_KARYAWAN . ',ID_KARYAWAN',
            'NAMA_KARYAWAN' => 'sometimes|string|max:50',
            'EMAIL_KARYAWAN' => 'sometimes|email|unique:mst_karyawan,EMAIL_KARYAWAN,' . $mstKaryawan->ID_KARYAWAN . ',ID_KARYAWAN',
            'PASSWORD_KARYAWAN' => 'sometimes|string|min:6',
            'JABATAN_FUNGSIONAL' => 'sometimes|string|max:50',
            'NO_HP_KARYAWAN' => 'nullable|string|max:20',
        ]);

        if (isset($validated['PASSWORD_KARYAWAN'])) {
            $validated['PASSWORD_KARYAWAN'] = Hash::make($validated['PASSWORD_KARYAWAN']);
        }

        $mstKaryawan->update($validated);

        return response()->json([
            'message' => 'Data karyawan berhasil diubah',
            'data' => $mstKaryawan
        ], 200);
    }

    // Menghapus Data Karyawan
    public function destroy(Karyawan $mstKaryawan)
    {
        if ($mstKaryawan->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data karyawan sudah dihapus'
            ], 200);
        }

        $mstKaryawan->update([
            'IS_DELETE' => 1
        ]);

        return response()->json([
            'message' => 'Data karyawan berhasil dihapus'
        ], 200);
    }
}
