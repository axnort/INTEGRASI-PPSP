<?php

namespace App\Http\Controllers\Keuangan;

use App\Http\Requests\Keuangan\StoreRefJenisTagihanRequest;
use App\Http\Requests\Keuangan\UpdateRefJenisTagihanRequest;
use App\Http\Resources\Keuangan\RefJenisTagihanResource;
use App\Models\Keuangan\RefJenisTagihan;
use Illuminate\Http\Request;

class RefJenisTagihanController extends Controller
{
    public function index(Request $request)
    {
        $query = RefJenisTagihan::query();

        if ($request->filled('search')) {
            $query->where('DESKRIPSI_JENIS_TAGIHAN', 'like', '%' . $request->search . '%');
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id' => 'ID_JENIS_TAGIHAN',
                'deskripsi' => 'DESKRIPSI_JENIS_TAGIHAN',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderByDesc('ID_JENIS_TAGIHAN');
        }

        $perPage = $this->getPerPage($request);
        $paginated = $query->paginate($perPage);

        return $this->paginated(RefJenisTagihanResource::collection($paginated)->resolve(), $paginated);
    }

    public function store(StoreRefJenisTagihanRequest $request)
    {
        $data = RefJenisTagihan::create($request->validated());

        return $this->created(new RefJenisTagihanResource($data), 'Jenis Tagihan berhasil ditambahkan.');
    }

    public function show($id)
    {
        $data = RefJenisTagihan::find($id);

        if (!$data) {
            return $this->error('Jenis Tagihan tidak ditemukan.', 404);
        }

        return $this->success(new RefJenisTagihanResource($data));
    }

    public function update(UpdateRefJenisTagihanRequest $request, $id)
    {
        $data = RefJenisTagihan::find($id);

        if (!$data) {
            return $this->error('Jenis Tagihan tidak ditemukan.', 404);
        }

        $data->update($request->validated());

        return $this->success(new RefJenisTagihanResource($data), 'Jenis Tagihan berhasil diubah.');
    }

    public function destroy($id)
    {
        $data = RefJenisTagihan::with(['tagihanSiswas'])->find($id);

        if (!$data) {
            return $this->error('Jenis Tagihan tidak ditemukan.', 404);
        }

        if ($data->tagihanSiswas()->count() > 0) {
            return $this->error('Tidak dapat dihapus karena sudah digunakan.', 403);
        }

        $data->delete();

        return $this->success(null, 'Jenis Tagihan berhasil dihapus.');
    }
}
