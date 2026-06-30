<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Models\JabatanStr;
use App\Models\Kurikulum\PklSiswa;
use App\Models\Kurikulum\TrJabatan;
use App\Models\Karyawan;
use Illuminate\Http\Request;

class TrJabatanController extends Controller
{
    private const DESC_GURU = 'Guru';
    private const DESC_GURU_PEMBIMBING = 'Guru Pembimbing';
    private const DESC_WALI_KELAS = 'Wali Kelas';

    public function addGuruPembimbing(Request $request)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU_PEMBIMBING]);

        $response = $this->addRole($request);

        if ($response->getStatusCode() === 200 || $response->getStatusCode() === 201) {
            $nip = $request->input('NIP_KARYAWAN');
            $karyawan = Karyawan::where('NIP_KARYAWAN', $nip)->first();
            if ($karyawan) {
                $karyawan->tokens()->delete();
            }
        }

        return $response;
    }

    public function addGuruMapel(Request $request)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU]);
        return $this->addRole($request);
    }

    public function addWaliKelas(Request $request)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_WALI_KELAS]);
        return $this->addRole($request);
    }

    public function getGuruPembimbing(Request $request)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU_PEMBIMBING]);
        return $this->getRole($request);
    }

    public function getGuruMapel(Request $request)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU]);
        return $this->getRole($request);
    }

    public function getWaliKelas(Request $request)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_WALI_KELAS]);
        return $this->getRole($request);
    }

    public function removeGuruPembimbing(Request $request, $nip)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU_PEMBIMBING]);
        return $this->removeRole($request, $nip);
    }

    public function removeGuruMapel(Request $request, $nip)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU]);
        return $this->removeRole($request, $nip);
    }

    public function removeWaliKelas(Request $request, $nip)
    {
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_WALI_KELAS]);
        return $this->removeRole($request, $nip);
    }

    public function updateGuruPembimbing(Request $request, $nip_lama)
    {
        $request->request->remove('ID_JABATAN');
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU_PEMBIMBING]);
        return $this->updateRole($request, $nip_lama);
    }

    public function updateGuruMapel(Request $request, $nip_lama)
    {
        $request->request->remove('ID_JABATAN');
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU]);
        return $this->updateRole($request, $nip_lama);
    }

    public function updateWaliKelas(Request $request, $nip_lama)
    {
        $request->request->remove('ID_JABATAN');
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_WALI_KELAS]);
        return $this->updateRole($request, $nip_lama);
    }

    public function searchGuruPembimbing(Request $request)
    {
        $request->request->remove('ID_JABATAN');
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU_PEMBIMBING]);
        return $this->searchRole($request);
    }

    public function searchGuruMapel(Request $request)
    {
        $request->request->remove('ID_JABATAN');
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_GURU]);
        return $this->searchRole($request);
    }

    public function searchWaliKelas(Request $request)
    {
        $request->request->remove('ID_JABATAN');
        $request->merge(['JABATAN_DESKRIPSI' => self::DESC_WALI_KELAS]);
        return $this->searchRole($request);
    }

    public function addRole(Request $request)
    {
        $validated = $request->validate([
            'NIP_KARYAWAN' => 'required|exists:mst_karyawan,NIP_KARYAWAN',
            'JABATAN_DESKRIPSI' => 'required|string',
            'TGL_MULAI_JABATAN' => 'nullable|date',
            'TGL_SELESAI_JABATAN' => 'nullable|date',
            'NO_SK_JABATAN' => 'nullable|string|max:100',
        ]);

        $nip = $validated['NIP_KARYAWAN'];
        $roleId = $this->resolveRoleIdByDescription($validated['JABATAN_DESKRIPSI']);

        if (!$roleId) {
            return response()->json(['message' => 'Jabatan tidak ditemukan'], 404);
        }

        $payload = [
            'ID_JABATAN' => $roleId,
            'NIP_KARYAWAN' => $nip,
            'TGL_MULAI_JABATAN' => $validated['TGL_MULAI_JABATAN'] ?? now()->toDateString(),
            'TGL_SELESAI_JABATAN' => $validated['TGL_SELESAI_JABATAN'] ?? '9999-12-31',
            'NO_SK_JABATAN' => $validated['NO_SK_JABATAN'] ?? '-',
        ];

        $exists = TrJabatan::where('NIP_KARYAWAN', $nip)
            ->where('ID_JABATAN', $roleId)
            ->first();

        if ($exists) {
            $exists->update($payload);

            return response()->json([
                'message' => 'Role berhasil diperbarui',
                'data' => $exists->fresh(['jabatanStr', 'karyawan']),
            ]);
        }

        $data = TrJabatan::create($payload);

        return response()->json([
            'message' => 'Berhasil menambahkan role',
            'data' => $data->load(['jabatanStr', 'karyawan']),
        ], 201);
    }

    public function getRole(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $query = TrJabatan::with(['karyawan', 'jabatanStr']);

        if ($request->filled('JABATAN_DESKRIPSI')) {
            $query->whereHas('jabatanStr', function ($jabatan) use ($request) {
                $jabatan->where('DESKRIPSI_JABATAN', $request->JABATAN_DESKRIPSI);
            });
        }

        $query->orderBy('NIP_KARYAWAN', 'asc');
        $data = $query->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data role berhasil diambil',
            'data' => $data->items(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
        ], 200);
    }

    public function removeRole(Request $request, $nip)
    {
        $validated = $request->validate([
            'JABATAN_DESKRIPSI' => 'required|string',
        ]);

        $roleId = $this->resolveRoleIdByDescription($validated['JABATAN_DESKRIPSI']);

        if (!$roleId) {
            return response()->json(['message' => 'Role tidak ditemukan'], 404);
        }

        $role = TrJabatan::where('NIP_KARYAWAN', $nip)
            ->where('ID_JABATAN', $roleId)
            ->first();

        if (!$role) {
            return response()->json(['message' => 'Role tidak ditemukan'], 404);
        }

        if ($validated['JABATAN_DESKRIPSI'] === self::DESC_GURU_PEMBIMBING) {
            PklSiswa::where('NIP_KARYAWAN', $nip)->update(['NIP_KARYAWAN' => null]);
        }

        $role->delete();

        return response()->json(['message' => 'Role berhasil dihapus']);
    }

    public function updateRole(Request $request, $nip_lama)
    {
        $validated = $request->validate([
            'NIP_KARYAWAN_BARU' => 'required|exists:mst_karyawan,NIP_KARYAWAN',
            'JABATAN_DESKRIPSI' => 'required|string',
            'TGL_MULAI_JABATAN' => 'nullable|date',
            'TGL_SELESAI_JABATAN' => 'nullable|date',
            'NO_SK_JABATAN' => 'nullable|string|max:100',
        ]);

        $roleId = $this->resolveRoleIdByDescription($validated['JABATAN_DESKRIPSI']);
        if (!$roleId) {
            return response()->json(['message' => 'Role tidak ditemukan'], 404);
        }

        $role = TrJabatan::where('NIP_KARYAWAN', $nip_lama)
            ->where('ID_JABATAN', $roleId)
            ->first();

        if (!$role) {
            return response()->json(['message' => 'Role lama tidak ditemukan'], 404);
        }

        $exists = TrJabatan::where('NIP_KARYAWAN', $validated['NIP_KARYAWAN_BARU'])
            ->where('ID_JABATAN', $roleId)
            ->first();

        if ($exists && $validated['NIP_KARYAWAN_BARU'] !== $nip_lama) {
            return response()->json(['message' => 'Karyawan baru sudah memiliki role ini'], 400);
        }

        try {
            $role->update([
                'NIP_KARYAWAN' => $validated['NIP_KARYAWAN_BARU'],
                'TGL_MULAI_JABATAN' => $validated['TGL_MULAI_JABATAN'] ?? $role->TGL_MULAI_JABATAN,
                'TGL_SELESAI_JABATAN' => $validated['TGL_SELESAI_JABATAN'] ?? $role->TGL_SELESAI_JABATAN ?? '9999-12-31',
                'NO_SK_JABATAN' => $validated['NO_SK_JABATAN'] ?? $role->NO_SK_JABATAN ?? '-',
            ]);

            if ($validated['JABATAN_DESKRIPSI'] === self::DESC_GURU_PEMBIMBING) {
                PklSiswa::where('NIP_KARYAWAN', $nip_lama)->update(['NIP_KARYAWAN' => $validated['NIP_KARYAWAN_BARU']]);
            }

            return response()->json(['message' => 'Role berhasil dipindahkan']);
        } catch (\Exception $e) {
            return response()->json([
                'message' => 'Gagal update role',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    public function searchRole(Request $request)
    {
        $keyword = $request->query('keyword');
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $query = TrJabatan::with(['karyawan', 'jabatanStr']);

        if ($request->filled('JABATAN_DESKRIPSI')) {
            $query->whereHas('jabatanStr', function ($jabatan) use ($request) {
                $jabatan->where('DESKRIPSI_JABATAN', $request->JABATAN_DESKRIPSI);
            });
        }

        if ($keyword) {
            $query->whereHas('karyawan', function ($q) use ($keyword) {
                $q->where('NAMA_KARYAWAN', 'like', "%{$keyword}%")
                    ->orWhere('NIP_KARYAWAN', 'like', "%{$keyword}%");
            });
        }

        $query->orderBy('NIP_KARYAWAN', 'asc');
        $data = $query->paginate($perPage)->appends($request->query());

        $message = 'Hasil pencarian role';
        if ($request->filled('JABATAN_DESKRIPSI')) {
            $message = 'Hasil pencarian ' . $request->JABATAN_DESKRIPSI;
        }

        return response()->json([
            'message' => $message,
            'data' => $data->items(),
            'meta' => [
                'page' => $data->currentPage(),
                'pages' => $data->lastPage(),
                'per_page' => $data->perPage(),
                'total' => $data->total(),
            ],
        ]);
    }

    private function resolveRoleIdByDescription(string $description): ?int
    {
        $jabatan = JabatanStr::where('DESKRIPSI_JABATAN', $description)
            ->where('IS_VALID_JABATAN', 1)
            ->first();

        return $jabatan?->ID_JABATAN ? (int) $jabatan->ID_JABATAN : null;
    }
}
