<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreMapelRequest;
use App\Http\Requests\Kurikulum\UpdateMapelRequest;
use App\Http\Resources\Kurikulum\MapelResource;
use App\Models\Kurikulum\MstMapel;
use App\Responses\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class MstMapelController extends Controller
{
    // Menampilkan Daftar Mata Pelajaran
    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $mstMapel = MstMapel::with([
            'tingkat',
            'kurikulum',
            'programKeahlian',
            'konsentrasiKeahlian',
            'tahunAjaran'
        ]);

        // ambil mapel milik guru tertentu (untuk option lesson plan)
        if ($request->boolean('by_guru')) {
            $user = $request->user();

            if (!$user) {
                return ApiResponse::unauthorized('Unauthenticated');
            }

            $guruMapel = $user->guruMapel();
            $kodeMapel = $guruMapel->pluck('KODE_MAPEL');
            $mstMapel->whereIn('KODE_MAPEL', $kodeMapel);
        }

        $mstMapel = $mstMapel->where('IS_DELETE', 0);

        if ($request->ID_KONSENTRASI_KEAHLIAN) {
            $mstMapel->where('ID_KONSENTRASI_KEAHLIAN', $request->ID_KONSENTRASI_KEAHLIAN);
        }
        if ($request->ID_PROG_KEAHLIAN) {
            $mstMapel->where('ID_PROG_KEAHLIAN', $request->ID_PROG_KEAHLIAN);
        }
        if ($request->ID_KURIKULUM) {
            $mstMapel->where('ID_KURIKULUM', $request->ID_KURIKULUM);
        }
        if ($request->KATEGORI_KEJURUAN) {
            $mstMapel->where('KATEGORI_KEJURUAN', $request->KATEGORI_KEJURUAN);
        }

        if ($request->KODE_TA) {
            $mstMapel->where('KODE_TA', $request->KODE_TA);
        }

        if ($request->filled('SEMESTER')) {
            $semester = match (strtolower(trim((string) $request->SEMESTER))) {
                '1', 'ganjil' => 'Ganjil',
                '2', 'genap' => 'Genap',
                default => null,
            };

            if ($semester) {
                $mstMapel->whereHas('tahunAjaran', function ($query) use ($semester) {
                    $query->where('SEMESTER', $semester);
                });
            }
        }

        if ($request->ID_TINGKAT) {
            $mstMapel->where('ID_TINGKAT', $request->ID_TINGKAT);
        }

        $sort = in_array($request->sort, ['asc', 'desc']) ? $request->sort : 'asc';

        $mstMapel->orderBy('NAMA_MAPEL', $sort);

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstMapel = $mstMapel->paginate($perPage)->appends($request->query());

        return ApiResponse::success([
            'items' => MapelResource::collection($mstMapel->getCollection()),
            'pagination' => [
                'page' => $mstMapel->currentPage(),
                'pages' => $mstMapel->lastPage(),
                'per_page' => $mstMapel->perPage(),
                'total' => $mstMapel->total(),
                'nextPageUrl' => $mstMapel->nextPageUrl(),
                'prevPageUrl' => $mstMapel->previousPageUrl(),
            ],
        ], 'Data Mapel berhasil diambil');
    }

    // Menambah Mata Pelajaran
    public function store(StoreMapelRequest $request)
    {
        $validated = $request->validated();
        $validated['IS_DELETE'] = 0;

        if ($this->hasExactDuplicateMapel($validated)) {
            return ApiResponse::error('Tidak dapat menambahkan data, mapel dengan kombinasi yang sama sudah ada.', 400);
        }
        $mstMapel = MstMapel::create($validated);
        $mstMapel->load('tingkat', 'kurikulum', 'programKeahlian', 'konsentrasiKeahlian', 'tahunAjaran');

        return ApiResponse::success(new MapelResource($mstMapel), 'Data Mapel berhasil ditambahkan', 201);
    }

    // Menampilkan Mata Pelajaran Berdasarkan ID
    public function show(MstMapel $mstMapel)
    {

        if ($mstMapel->IS_DELETE == 1) {
            return ApiResponse::notFound('Data tidak ditemukan');
        }

        $mstMapel->load('tingkat', 'kurikulum', 'programKeahlian', 'konsentrasiKeahlian', 'tahunAjaran');

        return ApiResponse::success(new MapelResource($mstMapel), 'Data Mapel berhasil diambil');
    }

    // Mengubah Mata Pelajaran
    public function update(UpdateMapelRequest $request, MstMapel $mstMapel)
    {

        if ($mstMapel->IS_DELETE == 1) {
            return ApiResponse::error('Data sudah dihapus', 400);
        }

        $validated = $request->validated();

        $mstMapel->update($validated);
        $mstMapel->load('tingkat', 'kurikulum', 'programKeahlian', 'konsentrasiKeahlian', 'tahunAjaran');

        return ApiResponse::success(new MapelResource($mstMapel), 'Data Mapel berhasil diupdate');
    }

    // Menghapus Mata Pelajaran
    public function destroy(MstMapel $mstMapel) // soft delete
    {
        if ($mstMapel->IS_DELETE == 1) {
            return ApiResponse::success(null, 'Data Mapel sudah dihapus');
        }

        $mstMapel->update([
            'IS_DELETE' => 1,
        ]);

        return ApiResponse::success(null, 'Data Mapel berhasil dihapus');
    }

    public function storeAllByTa(Request $request)
    {
        $validated = $request->validate([
            'KODE_TA_ASAL' => ['required', 'integer', 'exists:ref_ta,KODE_TA'],
            'KODE_TA_TUJUAN' => ['required', 'integer', 'exists:ref_ta,KODE_TA', 'different:KODE_TA_ASAL'],
            'ID_KURIKULUM' => ['required', 'integer', 'exists:mst_kurikulum,ID_KURIKULUM'],
            'selected_ids' => ['required', 'array', 'min:1'],
            'selected_ids.*' => ['string', 'exists:mst_mapel,KODE_MAPEL'],
        ], [
            'KODE_TA_ASAL.required' => 'Tahun ajaran asal wajib dipilih.',
            'KODE_TA_TUJUAN.required' => 'Tahun ajaran tujuan wajib dipilih.',
            'KODE_TA_TUJUAN.different' => 'Tahun ajaran tujuan harus berbeda dari tahun ajaran asal.',
            'ID_KURIKULUM.required' => 'Kurikulum wajib dipilih.',
            'selected_ids.required' => 'Pilih minimal satu mata pelajaran.',
            'selected_ids.min' => 'Pilih minimal satu mata pelajaran.',
        ]);

        $sourceRows = MstMapel::query()
            ->with(['tingkat', 'kurikulum', 'programKeahlian', 'konsentrasiKeahlian', 'tahunAjaran'])
            ->where('IS_DELETE', 0)
            ->where('KODE_TA', $validated['KODE_TA_ASAL'])
            ->where('ID_KURIKULUM', $validated['ID_KURIKULUM'])
            ->whereIn('KODE_MAPEL', $validated['selected_ids'])
            ->get();

        if ($sourceRows->isEmpty()) {
            return ApiResponse::notFound('Data mapel yang dipilih tidak ditemukan');
        }

        $createdRows = [];
        $skippedRows = [];

        DB::transaction(function () use ($sourceRows, $validated, &$createdRows, &$skippedRows) {
            foreach ($sourceRows as $sourceRow) {
                $payload = $this->buildDuplicatedMapelPayload($sourceRow, (int) $validated['KODE_TA_TUJUAN']);

                if ($this->hasExactDuplicateMapel($payload)) {
                    $skippedRows[] = $sourceRow->KODE_MAPEL;
                    continue;
                }

                $created = MstMapel::create($payload);
                $created->load('tingkat', 'kurikulum', 'programKeahlian', 'konsentrasiKeahlian', 'tahunAjaran');
                $createdRows[] = $created;
            }
        });

        return ApiResponse::success([
            'created_count' => count($createdRows),
            'skipped_count' => count($skippedRows),
            'items' => MapelResource::collection(collect($createdRows)),
        ], 'Data mapel berhasil diduplikasi');
    }

    // Mencari Mata Pelajaran
    public function search(Request $request)
    {
        $keyword = $request->keyword;

        $mstMapel = MstMapel::with('tingkat', 'kurikulum', 'programKeahlian', 'konsentrasiKeahlian', 'tahunAjaran')
            ->where('IS_DELETE', 0)
            ->when($keyword, function ($mstMapel) use ($keyword) {
                $mstMapel->where('NAMA_MAPEL', 'like', '%' . $keyword . '%');
            });

        if ($request->KATEGORI_KEJURUAN) {
            $mstMapel->where('KATEGORI_KEJURUAN', $request->KATEGORI_KEJURUAN);
        }

        if ($request->ID_KURIKULUM) {
            $mstMapel->where('ID_KURIKULUM', $request->ID_KURIKULUM);
        }

        if ($request->KODE_TA) {
            $mstMapel->where('KODE_TA', $request->KODE_TA);
        }

        if ($request->filled('SEMESTER')) {
            $semester = match (strtolower(trim((string) $request->SEMESTER))) {
                '1', 'ganjil' => 'Ganjil',
                '2', 'genap' => 'Genap',
                default => null,
            };

            if ($semester) {
                $mstMapel->whereHas('tahunAjaran', function ($query) use ($semester) {
                    $query->where('SEMESTER', $semester);
                });
            }
        }

        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);
        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstMapel = $mstMapel->orderBy('NAMA_MAPEL', 'asc')->paginate($perPage)->appends($request->query());

        if ($mstMapel->isEmpty()) {
            return ApiResponse::notFound('Data Mapel tidak ditemukan');
        }

        return ApiResponse::success([
            'items' => MapelResource::collection($mstMapel->getCollection()),
            'pagination' => [
                'page' => $mstMapel->currentPage(),
                'pages' => $mstMapel->lastPage(),
                'per_page' => $mstMapel->perPage(),
                'total' => $mstMapel->total(),
                'nextPageUrl' => $mstMapel->nextPageUrl(),
                'prevPageUrl' => $mstMapel->previousPageUrl(),
            ],
        ], 'Data Mapel ditemukan');
    }

    private function hasExactDuplicateMapel(array $data): bool
    {
        return MstMapel::query()
            ->where('NAMA_MAPEL', $data['NAMA_MAPEL'])
            ->where('KODE_TA', $data['KODE_TA'])
            ->where('ID_TINGKAT', $data['ID_TINGKAT'])
            ->where('ID_KURIKULUM', $data['ID_KURIKULUM'])
            ->where('ID_PROG_KEAHLIAN', $data['ID_PROG_KEAHLIAN'])
            ->where('ID_KONSENTRASI_KEAHLIAN', $data['ID_KONSENTRASI_KEAHLIAN'])
            ->where('KATEGORI_KEJURUAN', $data['KATEGORI_KEJURUAN'])
            ->where('JP', $data['JP'])
            ->where('TOTAL_JP', $data['TOTAL_JP'])
            ->where('FASE', $data['FASE'])
            ->where('IS_DELETE', 0)
            ->exists();
    }

    private function buildDuplicatedMapelPayload(MstMapel $sourceRow, int $targetKodeTa): array
    {
        return array_merge(
            Arr::only($sourceRow->getAttributes(), [
                'ID_TINGKAT',
                'ID_KURIKULUM',
                'ID_PROG_KEAHLIAN',
                'ID_KONSENTRASI_KEAHLIAN',
                'KATEGORI_KEJURUAN',
                'NAMA_MAPEL',
                'JP',
                'TOTAL_JP',
                'FASE',
            ]),
            [
                'KODE_TA' => $targetKodeTa,
                'IS_DELETE' => 0,
            ],
        );
    }
}
