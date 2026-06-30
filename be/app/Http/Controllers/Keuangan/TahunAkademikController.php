<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Requests\Keuangan\StoreTahunAkademikRequest;
use App\Http\Requests\Keuangan\UpdateTahunAkademikRequest;
use App\Http\Resources\Keuangan\TahunAkademikResource;
use App\Models\Keuangan\RefTa;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TahunAkademikController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $query = RefTa::query();

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            
            $sortMap = [
                'kode_ta' => 'KODE_TA',
                'ta' => 'TA',
                'semester' => 'SEMESTER',
                'is_current' => 'IS_CURRENT',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('KODE_TA', 'desc');
        }

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->where('TA', 'like', $search)
                  ->orWhere('SEMESTER', 'like', $search);
            });
        }

        if ($request->filled('ta')) {
            $query->where('TA', 'like', '%' . $request->ta . '%');
        }

        if ($request->filled('semester')) {
            $query->where('SEMESTER', 'like', '%' . $request->semester . '%');
        }

        if ($request->filled('is_current')) {
            $query->where('IS_CURRENT', $request->is_current);
        }

        $data = $query->paginate($perPage);
        $data->getCollection()->transform(fn ($item) => $this->appendUsage($item));

        return $this->paginated(TahunAkademikResource::collection($data)->resolve(), $data);
    }

    public function show($id)
    {
        $refTa = RefTa::find($id);

        if (!$refTa) {
            return $this->error('Tahun akademik tidak ditemukan.', 404);
        }

        $refTa->has_usage = $refTa->hasUsage();

        return $this->success(new TahunAkademikResource($refTa));
    }

    public function store(StoreTahunAkademikRequest $request)
    {
        $validated = $request->validated();

        return DB::transaction(function () use ($validated) {
            $isCurrent = !empty($validated['IS_CURRENT']) && $validated['IS_CURRENT'];

            if ($isCurrent) {
                RefTa::query()->update(['IS_CURRENT' => 0]);
            }

            $refTa = RefTa::create($validated);
            $refTa->has_usage = false;

            return $this->created(new TahunAkademikResource($refTa), 'Tahun akademik berhasil ditambahkan.');
        });
    }

    public function update(UpdateTahunAkademikRequest $request, $id)
    {
        $refTa = RefTa::lockForUpdate()->find($id);

        if (!$refTa) {
            return $this->error('Tahun akademik tidak ditemukan.', 404);
        }

        $validated = $request->validated();

        if ($refTa->hasUsage()) {
            $newTa = $validated['TA'] ?? $refTa->TA;
            $newSemester = $validated['SEMESTER'] ?? $refTa->SEMESTER;

            if ($newTa !== $refTa->TA || $newSemester !== $refTa->SEMESTER) {
                return $this->error('Tahun akademik dan semester tidak dapat diubah karena sudah dipakai pada pembayaran.', 403);
            }
        }

        return DB::transaction(function () use ($refTa, $validated) {
            $newIsCurrent = $validated['IS_CURRENT'] ?? null;

            if ($refTa->IS_CURRENT == 1 && $newIsCurrent == 0) {
                return $this->error('Tidak dapat menonaktifkan tahun akademik yang sedang aktif.', 403);
            }

            if ($newIsCurrent == 1 && $refTa->IS_CURRENT != 1) {
                RefTa::query()->update(['IS_CURRENT' => 0]);
            }

            $refTa->update($validated);
            $refTa->refresh();
            $refTa->has_usage = $refTa->hasUsage();

            return $this->success(new TahunAkademikResource($refTa), 'Tahun akademik berhasil diubah.');
        });
    }

    public function destroy($id)
    {
        $refTa = RefTa::find($id);

        if (!$refTa) {
            return $this->error('Tahun akademik tidak ditemukan.', 404);
        }

        if ($refTa->IS_CURRENT == 1) {
            return $this->error('Tidak dapat menghapus tahun akademik yang sedang aktif.', 403);
        }

        if ($refTa->hasUsage()) {
            return $this->error('Tahun akademik tidak dapat dihapus karena sudah dipakai pada pembayaran.', 403);
        }

        $refTa->delete();

        return $this->success(null, 'Tahun akademik berhasil dihapus.');
    }

    private function appendUsage(RefTa $refTa): RefTa
    {
        $refTa->has_usage = $refTa->hasUsage();

        return $refTa;
    }
}
