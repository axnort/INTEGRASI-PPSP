<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\TrPenempatanInventaris;
use App\Models\ActivityLog;
use App\Services\Sarpras\InventarisSyncService;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class TrPenempatanInventarisController extends Controller
{
    public function __construct(private InventarisSyncService $inventarisSync)
    {
    }

    private function closeActivePlacements(int $inventarisId, ?int $exceptPenempatanId = null): void
    {
        // Kolom TGL_PENEMPATAN tidak memiliki tanggal selesai, 
        // jadi penempatan dianggap selalu aktif. Tidak perlu close.
    }

    /**
     * Daftar status yang sedang dalam proses penjualan — tidak boleh di-mutasi.
     */
    private function statusPenjualan(): array
    {
        return ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Dijual', 'Terjual'];
    }

    public function index()
    {
        $data = TrPenempatanInventaris::with(['inventaris.kategoriBarang', 'ruang'])
            ->orderByDesc('ID_PENEMPATAN')
            ->get()
            ->unique('ID_INVENTARIS')
            ->values()
            ->map(function ($penempatan) {
                $penempatan->LAST_EDIT_AT = ActivityLog::where('RELATED_DATA', $penempatan->ID_PENEMPATAN)
                    ->where('ACTIVITY_NAME', 'Ubah Penempatan')
                    ->max('EVENT_TIME');
                return $penempatan;
            });
        
        return response()->json($data);
    }

    public function store(Request $request)
    {
        $request->validate([
            'ID_INVENTARIS'        => 'required|integer',
            'ID_RUANG'             => 'required|integer',
            'TGL_PENEMPATAN' => 'required|date',
        ]);

        $alreadyExists = TrPenempatanInventaris::where('ID_INVENTARIS', $request->ID_INVENTARIS)->exists();
        if ($alreadyExists) {
            return response()->json([
                'message' => 'Kode inventaris sudah ada di data mutasi. Silakan gunakan fitur Edit pada data yang sudah ada.',
            ], 422);
        }

        $inventarisAktif = $this->inventarisSync->baseQuery()
            ->where('ID_INVENTARIS', $request->ID_INVENTARIS)
            ->first();

        if (!$inventarisAktif) {
            return response()->json([
                'message' => 'Inventaris tidak ditemukan atau sudah nonaktif.',
            ], 422);
        }

        if (in_array($inventarisAktif->STATUS_INV, $this->statusPenjualan(), true)) {
            return response()->json([
                'message' => 'Aset yang sedang dalam proses penjualan tidak bisa di-mutasi'
            ], 400);
        }

        $maxId = TrPenempatanInventaris::max('ID_PENEMPATAN') ?? 0;
        $data = TrPenempatanInventaris::create([
            'ID_PENEMPATAN'         => $maxId + 1,
            'ID_INVENTARIS'         => $request->ID_INVENTARIS,
            'ID_RUANG'              => $request->ID_RUANG,
            'TGL_PENEMPATAN'        => $request->TGL_PENEMPATAN,
        ]);

        return response()->json([
            'message' => 'Data penempatan inventaris berhasil ditambahkan',
            'data' => $data
        ], 201);
    }

    public function show($id)
    {
        $data = TrPenempatanInventaris::with(['inventaris.kategoriBarang', 'ruang'])
            ->findOrFail($id);

        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = TrPenempatanInventaris::findOrFail($id);
        $request->validate([
            'ID_INVENTARIS'         => 'nullable|integer',
            'ID_RUANG'              => 'nullable|integer',
            'TGL_PENEMPATAN'        => 'nullable|date',
        ]);

        $targetInventarisId = (int) $request->input('ID_INVENTARIS', $data->ID_INVENTARIS);

        $inventarisAktif = $this->inventarisSync->baseQuery()
            ->where('ID_INVENTARIS', $targetInventarisId)
            ->first();

        if (!$inventarisAktif) {
            return response()->json([
                'message' => 'Inventaris tujuan tidak ditemukan atau sudah nonaktif.',
            ], 422);
        }

        if (in_array($inventarisAktif->STATUS_INV, $this->statusPenjualan(), true)) {
            return response()->json([
                'message' => 'Aset yang sedang dalam proses penjualan tidak bisa di-mutasi'
            ], 400);
        }

        $duplicateInventaris = TrPenempatanInventaris::where('ID_INVENTARIS', $targetInventarisId)
            ->where('ID_PENEMPATAN', '!=', $data->ID_PENEMPATAN)
            ->exists();
        if ($duplicateInventaris) {
            return response()->json([
                'message' => 'Kode inventaris sudah dipakai pada data mutasi lain. Tidak bisa duplikat.',
            ], 422);
        }

        $updatePayload = $request->only([
            'ID_INVENTARIS',
            'ID_RUANG',
            'TGL_PENEMPATAN',
        ]);

        $data->update($updatePayload);

        return response()->json([
            'message' => 'Data penempatan inventaris berhasil diupdate',
            'data' => $data
        ]);
    }

    public function destroy($id)
    {
        $data = TrPenempatanInventaris::findOrFail($id);
        $data->delete();

        return response()->json([
            'message' => 'Data penempatan inventaris berhasil dihapus'
        ]);
    }
}


