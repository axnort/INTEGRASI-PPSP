<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreSiswaRequest;
use App\Http\Requests\Kurikulum\UpdateSiswaRequest;
use App\Http\Resources\Kurikulum\SiswaResource;
use App\Models\Kurikulum\RefProgramKeahlian;
use App\Models\Kurikulum\RefTa;
use App\Models\Kurikulum\Siswa;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Hash;

class SiswaController extends Controller
{
    private function baseQuery(Request $request): Builder
    {
        $query = Siswa::with(['tahunAjaran', 'programKeahlian'])
            ->withCount('siswaKelas as jumlah_penempatan')
            ->where('IS_DELETE', 0);

        $keyword = trim((string) $request->query('keyword', ''));

        if ($keyword !== '') {
            $query->where(function ($subQuery) use ($keyword) {
                $subQuery->where('NAMA_SISWA_TETAP', 'like', '%' . $keyword . '%')
                    ->orWhere('NISN_SISWA', 'like', '%' . $keyword . '%')
                    ->orWhere('NIK_SISWA', 'like', '%' . $keyword . '%')
                    ->orWhere('EMAIL_SISWA', 'like', '%' . $keyword . '%')
                    ->orWhere('KODE_CALON_SISWA', 'like', '%' . $keyword . '%');
            });
        }

        if ($request->filled('KODE_TA')) {
            $query->where('KODE_TA', $request->KODE_TA);
        }

        if ($request->filled('ID_PROG_KEAHLIAN')) {
            $query->where('ID_PROG_KEAHLIAN', $request->ID_PROG_KEAHLIAN);
        }

        if ($request->filled('TAHUN_LULUS')) {
            $query->where('TAHUN_LULUS', $request->TAHUN_LULUS);
        }

        return $query->orderBy('NAMA_SISWA_TETAP', 'asc');
    }

    public function formOptions()
    {
        return response()->json([
            'message' => 'Opsi form siswa berhasil diambil',
            'data' => [
                'tahun_ajaran_aktif' => RefTa::where('IS_CURRENT', 1)->first(),
                'tahun_ajaran' => RefTa::select('KODE_TA', 'TA', 'SEMESTER', 'IS_CURRENT')
                    ->orderByDesc('KODE_TA')
                    ->get(),
                'program_keahlian' => RefProgramKeahlian::select('ID_PROG_KEAHLIAN', 'NAMA_PROG_KEAHLIAN')
                    ->orderBy('NAMA_PROG_KEAHLIAN', 'asc')
                    ->get(),
            ],
        ], 200);
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $query = $this->baseQuery($request);

        if ($request->boolean('all')) {
            return response()->json([
                'message' => 'Daftar siswa berhasil diambil',
                'data' => SiswaResource::collection($query->get()),
            ], 200);
        }

        $allowedPerPage = [10, 25, 50, 100, 250];
        $perPage = $request->integer('per_page', 10);

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $paginated = $query->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Daftar siswa berhasil diambil',
            'data' => SiswaResource::collection($paginated->getCollection()),
            'meta' => [
                'page' => $paginated->currentPage(),
                'pages' => $paginated->lastPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ], 200);
    }

    public function search(Request $request)
    {
        $query = $this->baseQuery($request);
        $allowedPerPage = [10, 25, 50, 100, 250];
        $perPage = $request->integer('per_page', 10);

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $paginated = $query->paginate($perPage)->appends($request->query());

        if ($paginated->isEmpty()) {
            return response()->json([
                'message' => 'Data siswa tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data siswa ditemukan',
            'data' => SiswaResource::collection($paginated->getCollection()),
            'meta' => [
                'page' => $paginated->currentPage(),
                'pages' => $paginated->lastPage(),
                'per_page' => $paginated->perPage(),
                'total' => $paginated->total(),
            ],
        ], 200);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StoreSiswaRequest $request)
    {
        $validated = $request->validated();

        $siswa = Siswa::create($this->mapPayload($validated, true));
        $siswa->load(['tahunAjaran', 'programKeahlian'])->loadCount('siswaKelas as jumlah_penempatan');

        return response()->json([
            'message' => 'Data siswa berhasil ditambahkan',
            'data' => new SiswaResource($siswa),
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(Siswa $siswa)
    {
        $siswa->load(['tahunAjaran', 'programKeahlian'])->loadCount('siswaKelas as jumlah_penempatan');

        return response()->json([
            'message' => 'Detail siswa berhasil diambil',
            'data' => new SiswaResource($siswa),
        ], 200);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateSiswaRequest $request, Siswa $siswa)
    {
        $validated = $request->validated();

        $siswa->update($this->mapPayload($validated, false));
        $siswa->load(['tahunAjaran', 'programKeahlian'])->loadCount('siswaKelas as jumlah_penempatan');

        return response()->json([
            'message' => 'Data siswa berhasil diperbarui',
            'data' => new SiswaResource($siswa),
        ], 200);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Siswa $siswa)
    {
        $siswa->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Data siswa berhasil dihapus',
        ], 200);
    }

    private function mapPayload(array $validated, bool $isCreate): array
    {
        $payload = Arr::only($validated, [
            'ID_PENDAFTARAN',
            'KODE_TA',
            'KODE_CALON_SISWA',
            'NISN_SISWA',
            'NAMA_SISWA_TETAP',
            'TGL_LAHIR_SISWA',
            'TEMPAT_LAHIR_SISWA',
            'GENDER_SISWA',
            'GOLDAR_SISWA',
            'NO_HP_SISWA',
            'EMAIL_SISWA',
            'ALAMAT_JALAN_SISWA',
            'RT_SISWA',
            'RW_SISWA',
            'KELURAHAN_SISWA',
            'KECAMATAN_SISWA',
            'KOTA_KAB_SISWA',
            'PROVINSI_SISWA',
            'KODE_POS_SISWA',
            'NIK_SISWA',
            'TAHUN_LULUS',
            'PASSWORD_SISWA',
            'NAMA_AYAH_SISWA',
            'NAMA_IBU_SISWA',
            'NAMA_WALI_SISWA',
            'PEKERJAAN_AYAH_SISWA',
            'PEKERJAAN_IBU_SISWA',
            'PEKERJAAN_WALI_SISWA',
            'ID_PROG_KEAHLIAN',
        ]);

        if ($isCreate) {
            $payload['IS_DELETE'] = 0;
        }

        if (array_key_exists('PASSWORD_SISWA', $payload) && filled($payload['PASSWORD_SISWA'])) {
            $payload['PASSWORD_SISWA'] = Hash::make($payload['PASSWORD_SISWA']);
        } else {
            unset($payload['PASSWORD_SISWA']);
        }

        return $payload;
    }
}
