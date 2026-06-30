<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\MstRuang;
use App\Models\Sarpras\TrPenempatanInventaris;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class MstRuangController extends Controller
{
    private const KONDISI_RUANGAN_OPT = [
        'Baik',
        'Rusak',
    ];

    private function normalizeKondisiRuangan(?string $value): string
    {
        return strtolower(trim((string) $value)) === 'baik' ? 'Baik' : 'Rusak';
    }

    public function index(Request $request)
    {
        $query = MstRuang::query()->where('IS_DELETE', 0);
        // RUA-5: Search
        if ($request->filled('search')) {
            $kw = $request->search;
            $query->where(function ($q) use ($kw) {
                $q->where('NAMA_RUANG', 'like', "%{$kw}%")
                  ->orWhere('ID_RUANG', $kw);
            });
        }

        if ($request->filled('kondisi')) {
            $query->where('KONDISI_RUANGAN', $this->normalizeKondisiRuangan($request->kondisi));
        }

        return response()->json($query->get()->map(function ($room) {
            $room->KONDISI_RUANGAN = $this->normalizeKondisiRuangan($room->KONDISI_RUANGAN);
            return $room;
        }));
    }

    public function store(Request $request)
    {
        $request->validate([
            'NAMA_RUANG'       => 'required|string|max:20',
            'LUAS'             => 'nullable|integer|min:1',
            'KAPASITAS'        => 'nullable|integer|min:1',
            'KONDISI_RUANGAN'  => 'nullable|in:' . implode(',', self::KONDISI_RUANGAN_OPT),
        ]);
        $maxId = MstRuang::max('ID_RUANG') ?? 0;
        $data = MstRuang::create(array_merge($request->all(), [
            'ID_RUANG' => $maxId + 1,
            'KONDISI_RUANGAN' => $this->normalizeKondisiRuangan($request->KONDISI_RUANGAN),
            'IS_DELETE' => 0,
        ]));
        return response()->json(['message' => 'Ruangan berhasil ditambahkan', 'data' => $data], 201);
    }

    // RUA-2: Detail ruangan + daftar inventaris di dalamnya
    public function detail($id)
    {
        $ruang = MstRuang::with(['penempatanInventaris.inventaris'])->where('IS_DELETE', 0)->findOrFail($id);
        $ruang->KONDISI_RUANGAN = $this->normalizeKondisiRuangan($ruang->KONDISI_RUANGAN);
        $aktifInventaris = $ruang->penempatanInventaris
            ->map(fn($p) => $p->inventaris)
            ->filter()
            ->values();
        return response()->json([
            'ruang'      => $ruang,
            'inventaris' => $aktifInventaris,
        ]);
    }

    public function show($id)
    {
        $data = MstRuang::where('IS_DELETE', 0)->findOrFail($id);
        $data->KONDISI_RUANGAN = $this->normalizeKondisiRuangan($data->KONDISI_RUANGAN);

        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = MstRuang::findOrFail($id);
        $request->validate([
            'NAMA_RUANG'       => 'sometimes|string|max:20',
            'LUAS'             => 'nullable|integer|min:1',
            'KAPASITAS'        => 'nullable|integer|min:1',
            'KONDISI_RUANGAN'  => 'nullable|in:' . implode(',', self::KONDISI_RUANGAN_OPT),
        ]);
        $update = $request->all();
        if ($request->has('KONDISI_RUANGAN')) {
            $update['KONDISI_RUANGAN'] = $this->normalizeKondisiRuangan($request->KONDISI_RUANGAN);
        }
        $data->update($update);
        $data->KONDISI_RUANGAN = $this->normalizeKondisiRuangan($data->KONDISI_RUANGAN);

        return response()->json(['message' => 'Ruangan berhasil diupdate', 'data' => $data]);
    }

    public function destroy($id)
    {
        $data = MstRuang::findOrFail($id);
        // RUA-4: Soft delete
        $data->update(['IS_DELETE' => 1]);
        return response()->json(['message' => 'Ruangan berhasil dinonaktifkan']);
    }

    /**
     * Daftar Fasilitas — returns all active rooms with their currently-placed inventory items.
     */
    public function fasilitas(Request $request)
    {
        $query = MstRuang::query()->where('IS_DELETE', 0);

        if ($request->filled('search')) {
            $kw = $request->search;
            $query->where(function ($q) use ($kw) {
                $q->where('NAMA_RUANG', 'like', "%{$kw}%")
                  ->orWhere('ID_RUANG', $kw);
            });
        }

        if ($request->filled('kondisi')) {
            $query->where('KONDISI_RUANGAN', $request->kondisi);
        }

        $rooms = $query->get();

        $activePlacements = TrPenempatanInventaris::with('inventaris')
            ->get()
            ->filter(fn($p) => $p->inventaris && (int) $p->inventaris->IS_DELETE === 0)
            ->groupBy('ID_INVENTARIS')
            ->map(function ($placements) {
                return $placements
                    ->sortByDesc(fn($p) => ($p->TGL_PENEMPATAN ?? '') . '|' . str_pad((string) $p->ID_PENEMPATAN, 10, '0', STR_PAD_LEFT))
                    ->first();
            })
            ->values()
            ->groupBy('ID_RUANG');

        $rooms = $rooms->map(function ($room) use ($activePlacements) {
            $kondisiRuang = $this->normalizeKondisiRuangan($room->KONDISI_RUANGAN);
            $inventaris = ($activePlacements->get($room->ID_RUANG) ?? collect())
                ->map(fn($p) => $p->inventaris)
                ->values();

            return [
                'ID_RUANG'         => $room->ID_RUANG,
                'NAMA_RUANG'       => $room->NAMA_RUANG,
                'LUAS'             => $room->LUAS,
                'KAPASITAS'        => $room->KAPASITAS,
                'KONDISI_RUANGAN'  => $kondisiRuang,
                'jumlah_inventaris' => $inventaris->count(),
                'inventaris'       => $inventaris,
            ];
        });

        return response()->json($rooms);
    }
}

