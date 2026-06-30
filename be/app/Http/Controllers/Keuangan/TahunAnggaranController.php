<?php

namespace App\Http\Controllers\Keuangan;

use App\Models\Keuangan\RefTahunAnggaran;
use App\Http\Requests\Keuangan\StoreTahunAnggaranRequest;
use App\Http\Requests\Keuangan\UpdateTahunAnggaranRequest;
use App\Http\Resources\Keuangan\TahunAnggaranResource;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TahunAnggaranController extends Controller
{
    public function index(Request $request)
    {
        $query = RefTahunAnggaran::query();

        if ($request->filled('search')) {
            $query->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            
            $sortMap = [
                'id' => 'ID_TA_ANGGARAN',
                'tahun' => 'DESKRIPSI_TAHUN_ANGGARAN',
                'is_current' => 'IS_CURRENT'
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('ID_TA_ANGGARAN', 'desc');
        }

        $perPage = $this->getPerPage($request);
        $paginated = $query->paginate($perPage);

        return $this->paginated(TahunAnggaranResource::collection($paginated)->resolve(), $paginated);
    }

    public function store(StoreTahunAnggaranRequest $request)
    {
        $validated = $request->validated();

        return DB::transaction(function () use ($validated) {
            $isCurrent = !empty($validated['IS_CURRENT']) && $validated['IS_CURRENT'];

            if ($isCurrent) {
                RefTahunAnggaran::query()->update(['IS_CURRENT' => 0]);
            }

            $data = RefTahunAnggaran::create($validated);

            return $this->created(new TahunAnggaranResource($data), 'Tahun Anggaran berhasil ditambahkan.');
        });
    }

    public function show($id)
    {
        $data = RefTahunAnggaran::find($id);

        if (!$data) {
            return $this->error('Tahun Anggaran tidak ditemukan.', 404);
        }

        return $this->success(new TahunAnggaranResource($data));
    }

    public function update(UpdateTahunAnggaranRequest $request, $id)
    {
        $data = RefTahunAnggaran::lockForUpdate()->find($id);

        if (!$data) {
            return $this->error('Tahun Anggaran tidak ditemukan.', 404);
        }

        $validated = $request->validated();

        return DB::transaction(function () use ($data, $validated) {
            $newIsCurrent = $validated['IS_CURRENT'] ?? null;

            // Cegah menonaktifkan satu-satunya tahun anggaran aktif
            if ($data->IS_CURRENT == 1 && $newIsCurrent == 0) {
                return $this->error('Tidak dapat menonaktifkan tahun anggaran yang sedang aktif.', 403);
            }

            // Jika mengaktifkan tahun anggaran baru, nonaktifkan yang lain
            if ($newIsCurrent == 1 && $data->IS_CURRENT != 1) {
                RefTahunAnggaran::query()->update(['IS_CURRENT' => 0]);
            }

            $data->update($validated);

            return $this->success(new TahunAnggaranResource($data), 'Tahun Anggaran berhasil diubah.');
        });
    }

    public function destroy($id)
    {
        $data = RefTahunAnggaran::with(['programKerjas', 'tarifs'])->find($id);

        if (!$data) {
            return $this->error('Tahun Anggaran tidak ditemukan.', 404);
        }

        if ($data->IS_CURRENT == 1) {
            return $this->error('Tidak dapat menghapus tahun anggaran yang sedang aktif.', 403);
        }

        if ($data->programKerjas()->count() > 0 || $data->tarifs()->count() > 0) {
            return $this->error('Tidak dapat dihapus karena sudah digunakan.', 403);
        }

        $data->delete();

        return $this->success(null, 'Tahun Anggaran berhasil dihapus.');
    }
}
