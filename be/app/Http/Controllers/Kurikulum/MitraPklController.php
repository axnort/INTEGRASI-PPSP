<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreMitraPklRequest;
use App\Http\Requests\Kurikulum\SubmitMitraPklRequest;
use App\Http\Requests\Kurikulum\UpdateMitraPklRequest;
use App\Http\Requests\Kurikulum\UpdateSubmissionMitraPklRequest;
use App\Http\Requests\Kurikulum\VerifyMitraPklRequest;
use App\Http\Resources\Kurikulum\MitraPklResource;
use App\Models\Kurikulum\MitraPkl;
use App\Services\AutoIncrementManual;
use Illuminate\Http\Request;

class MitraPklController extends Controller
{
    private const MITRA_RELATIONS = ['siswa'];

    private function getPengajuanSiswaId(Request $request)
    {
        $user = $request->user();

        return $user?->ID_SISWA_TETAP
            ?? $user?->id
            ?? $user?->NISN_SISWA;
    }

    private function ensureSubmissionOwner(Request $request, MitraPkl $mitraPKL)
    {
        $pengajuanSiswaId = $this->getPengajuanSiswaId($request);

        if (!$pengajuanSiswaId) {
            return response()->json([
                'message' => 'User login tidak valid',
            ], 401);
        }

        if ((string) $mitraPKL->ID_SISWA_TETAP !== (string) $pengajuanSiswaId) {
            return response()->json([
                'message' => 'Anda tidak dapat mengakses pengajuan ini',
            ], 403);
        }

        return null;
    }

    // KOORDINATOR

    // Menampilkan Daftar Mitra PKL
    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $MitraPkl = MitraPkl::with(self::MITRA_RELATIONS)->withCount('pklSiswa');

        if ($request->STATUS_MITRA_PKL) {
            $MitraPkl->where('STATUS_MITRA_PKL', $request->STATUS_MITRA_PKL);
        }

        $MitraPkl->orderBy('STATUS_MITRA_PKL', 'asc')->orderBy('ID_MITRA_PKL', 'desc');

        if(!in_array($perPage, $allowedPerPage, true)){
            $perPage = 10; 
        }

        $MitraPkl = $MitraPkl->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Mitra PKL berhasil diambil',
            'data' => MitraPklResource::collection($MitraPkl->items()),
            'meta' => [
                'page' => $MitraPkl->currentPage(),
                'pages' => $MitraPkl->lastPage(),
                'per_page' => $MitraPkl->perPage(),
                'total' => $MitraPkl->total(),
            ],
        ], 200);
    }

    // Menambah Data Mitra PKL
    public function store(StoreMitraPklRequest $request)
    {
        $validated = $request->validated();

        $MitraPkl = new MitraPkl($validated);
        $MitraPkl->ID_MITRA_PKL = AutoIncrementManual::generateId('mitra_pkl', 'ID_MITRA_PKL');
        $MitraPkl->save();
        $MitraPkl->load(self::MITRA_RELATIONS);
        $MitraPkl->loadCount('pklSiswa');

        return response()->json([
            'message' => 'Data Mitra PKL berhasil ditambahkan',
            'data' => new MitraPklResource($MitraPkl),
        ], 201);
    }

    // Menampilkan Data Mitra PKL Berdasarkan ID
    public function show(MitraPkl $mitraPKL)
    {
        $mitraPKL->load(array_merge(self::MITRA_RELATIONS, ['pklSiswa']));
        $mitraPKL->loadCount('pklSiswa');

        return response()->json([
            'message' => 'Data Mitra PKL berhasil diambil',
            'data' => new MitraPklResource($mitraPKL),
        ], 200);
    }
    
    // Mengubah Data Mitra PKL
    public function update(UpdateMitraPklRequest $request, MitraPkl $mitraPKL)
    {
        $validated = $request->validated();

        $mitraPKL->update($validated);
        $mitraPKL->load(self::MITRA_RELATIONS);
        $mitraPKL->loadCount('pklSiswa');

        return response()->json([
            'message' => 'Data Mitra PKL berhasil diupdate',
            'data' => new MitraPklResource($mitraPKL),
        ], 200);
    }

    // Menghapus Data Mitra PKL
    public function destroy(MitraPkl $mitraPKL)
    {
        if ($mitraPKL->pklSiswa()->exists()) {
            return response()->json([
                'message' => 'Data tidak bisa dihapus karena masih digunakan oleh siswa PKL'
            ], 422);
        }

        $mitraPKL->delete(); 

        return response()->json([
            'message' => 'Data Mitra PKL berhasil dihapus'
        ], 200);

    }

    // Verifikasi Mitra PKL
    public function verify(VerifyMitraPklRequest $request, MitraPkl $mitraPKL)
    {
        $validated = $request->validated();

        $updateData = [
            'STATUS_MITRA_PKL' => $validated['STATUS_MITRA_PKL']
        ];

        if (isset($validated['KUOTA_PKL'])) {
            $updateData['KUOTA_PKL'] = $validated['KUOTA_PKL'];
        }

        $mitraPKL->update($updateData);
        $mitraPKL->load(self::MITRA_RELATIONS);
        $mitraPKL->loadCount('pklSiswa');

        return response()->json([
            'message' => 'Status berhasil diperbarui',
            'data' => new MitraPklResource($mitraPKL),
        ], 200);
    }

    // SISWA

    // Menambah Pengajuan Mitra PKL
    public function submit(SubmitMitraPklRequest $request)
    {
        $validated = $request->validated();

        $pengajuanSiswaId = $this->getPengajuanSiswaId($request);

        if (!$pengajuanSiswaId) {
            return response()->json([
                'message' => 'ID siswa pengaju tidak ditemukan',
            ], 422);
        }

        $validated['STATUS_MITRA_PKL'] = 'Pengajuan';
        $validated['ID_SISWA_TETAP'] = $pengajuanSiswaId;

        $MitraPkl = new MitraPkl($validated);
        $MitraPkl->ID_MITRA_PKL = AutoIncrementManual::generateId('mitra_pkl', 'ID_MITRA_PKL');
        $MitraPkl->save();
        $MitraPkl->load(self::MITRA_RELATIONS);

        return response()->json([
            'message' => 'Pengajuan berhasil dikirim',
            'data' => new MitraPklResource($MitraPkl),
        ], 201);
    }

    // Menampilkan Status Pengajuan Mitra PKL
    public function status(Request $request)
    {
        $pengajuanSiswaId = $this->getPengajuanSiswaId($request);

        if (!$pengajuanSiswaId) {
            return response()->json([
                'message' => 'ID siswa pengajuan tidak ditemukan',
            ], 422);
        }

        $MitraPkl = MitraPkl::with(self::MITRA_RELATIONS)
            ->where('ID_SISWA_TETAP', $pengajuanSiswaId);

        if ($request->STATUS_MITRA_PKL) {
            $MitraPkl->where('STATUS_MITRA_PKL', $request->STATUS_MITRA_PKL);
        }

        $MitraPkl->orderByDesc('ID_MITRA_PKL');

        return response()->json([
            'message' => 'Status pengajuan berhasil diambil',
            'data' => MitraPklResource::collection($MitraPkl->get()),
        ], 200);
    }
    
    // Mengubah Data Pengajuan Mitra PKL
    public function updateSubmission(UpdateSubmissionMitraPklRequest $request, MitraPkl $mitraPKL)
    {
        $ownershipCheck = $this->ensureSubmissionOwner($request, $mitraPKL);
        if ($ownershipCheck) {
            return $ownershipCheck;
        }

        if ($mitraPKL->STATUS_MITRA_PKL !== 'Pengajuan') {
            return response()->json([
                'message' => 'Data tidak bisa diubah'
            ], 400);
        }

        $validated = $request->validated();

        $mitraPKL->update($validated);
        $mitraPKL->load(self::MITRA_RELATIONS);

        return response()->json([
            'message' => 'Pengajuan berhasil diupdate',
            'data' => new MitraPklResource($mitraPKL),
        ], 200);
    }

    // Menghapus Pengajuan Mitra PKL
    public function cancel(Request $request, MitraPkl $mitraPKL)
    {
        $ownershipCheck = $this->ensureSubmissionOwner($request, $mitraPKL);
        if ($ownershipCheck) {
            return $ownershipCheck;
        }

        if ($mitraPKL->STATUS_MITRA_PKL !== 'Pengajuan') {
            return response()->json([
                'message' => 'Pengajuan hanya bisa dihapus saat status masih Menunggu Verifikasi'
            ], 400);
        }

        $updated = $mitraPKL->update([
            'STATUS_MITRA_PKL' => 'Tidak Relevan'
        ]);

        return response()->json([
            'message' => 'Pengajuan berhasil dihapus',
            'affected_rows' => $updated
        ], 200);
    }

    // Mencari Mitra PKL
    public function search(Request $request)
    {
        $keyword = trim((string) $request->keyword);

        if (!$keyword) {
            return response()->json([
                'message' => 'Keyword wajib diisi'
            ], 400);
        }

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $MitraPkl = MitraPkl::with(self::MITRA_RELATIONS)
            ->withCount('pklSiswa')
            ->where(function ($query) use ($keyword) {
            $query->where('NAMA_MITRA_PKL', 'like', "%" . $keyword . "%")
                  ->orWhere('ALAMAT_MITRA_PKL', 'like', "%" . $keyword . "%")
                  ->orWhereHas('siswa', function ($siswaQuery) use ($keyword) {
                      $siswaQuery->where('NAMA_SISWA_TETAP', 'like', "%{$keyword}%")
                          ->orWhere('NISN_SISWA', 'like', "%{$keyword}%");
                  });
        });

        if ($request->STATUS_MITRA_PKL) {
            $MitraPkl->where('STATUS_MITRA_PKL', $request->STATUS_MITRA_PKL);
        }

        $MitraPkl->orderBy('STATUS_MITRA_PKL', 'asc')->orderBy('ID_MITRA_PKL', 'desc');
        $MitraPkl = $MitraPkl->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => $MitraPkl->total() > 0 ? 'Data ditemukan' : 'Data tidak ditemukan',
            'data' => MitraPklResource::collection($MitraPkl->items()),
            'meta' => [
                'page' => $MitraPkl->currentPage(),
                'pages' => $MitraPkl->lastPage(),
                'per_page' => $MitraPkl->perPage(),
                'total' => $MitraPkl->total(),
            ],
        ], 200);
    }
}
