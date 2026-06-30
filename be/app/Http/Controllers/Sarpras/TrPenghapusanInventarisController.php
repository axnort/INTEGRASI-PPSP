<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\TrPenghapusanInventaris;
use App\Models\Sarpras\MstInventaris;
use App\Services\Sarpras\InventarisSyncService;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TrPenghapusanInventarisController extends Controller
{
    public function __construct(private InventarisSyncService $inventarisSync)
    {
    }

    public function index()
    {
        return response()->json(
            TrPenghapusanInventaris::with(['inventaris', 'validator'])->get()
        );
    }

    public function store(Request $request)
    {
        $request->validate([
            'ID_INVENTARIS'       => 'required|integer|exists:mst_inventaris,ID_INVENTARIS',
            'TGL_PENGHAPUSAN_INV' => 'required|date_format:Y-m-d H:i:s',
            'KET_PENGHAPUSAN_INV' => 'required|string|min:3',
            'NOMINAL_PENJUALAN'   => 'required|numeric|min:1',
        ]);

        return DB::transaction(function () use ($request) {
            $lastId = DB::table('tr_penghapusan_inventaris')
                ->lockForUpdate()
                ->max('ID_PENGHAPUSAN_INV');

            $newId = $lastId ? $lastId + 1 : 1;

            $data = TrPenghapusanInventaris::create([
                'ID_PENGHAPUSAN_INV'        => $newId,
                'ID_INVENTARIS'             => $request->ID_INVENTARIS,
                'TGL_PENGHAPUSAN_INV'       => $request->TGL_PENGHAPUSAN_INV,
                'KET_PENGHAPUSAN_INV'       => $request->KET_PENGHAPUSAN_INV,
                'NOMINAL_PENJUALAN'         => $request->NOMINAL_PENJUALAN,
                'TGL_PENJUALAN_INV'         => null,
                'NIP_VALIDATOR_PENGHAPUSAN' => null,
            ]);

            $this->inventarisSync->updateStatus((int) $request->ID_INVENTARIS, 'Menunggu Konfirmasi', [
                'IS_DELETE' => 0,
            ]);

            return response()->json([
                'message' => 'Permohonan penjualan berhasil dibuat.',
                'data'    => $data->fresh(['inventaris', 'validator']),
            ]);
        });
    }

    public function show($id)
    {
        $data = TrPenghapusanInventaris::with(['inventaris', 'validator'])->findOrFail($id);
        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = TrPenghapusanInventaris::findOrFail($id);

        $inventaris = MstInventaris::find($data->ID_INVENTARIS);
        if ($inventaris && $inventaris->STATUS_INV === 'Terjual') {
            return response()->json([
                'message' => 'Aset yang sudah terjual tidak bisa diubah'
            ], 400);
        }

        $request->validate([
            'ID_INVENTARIS'       => 'sometimes|integer|exists:mst_inventaris,ID_INVENTARIS',
            'TGL_PENGHAPUSAN_INV' => 'sometimes|date_format:Y-m-d H:i:s',
            'KET_PENGHAPUSAN_INV' => 'sometimes|string|min:3',
            'NOMINAL_PENJUALAN'   => 'sometimes|numeric|min:1',
        ]);

        return DB::transaction(function () use ($request, $data) {
            $oldInventarisId = $data->ID_INVENTARIS;

            $data->update($request->only([
                'ID_INVENTARIS',
                'TGL_PENGHAPUSAN_INV',
                'KET_PENGHAPUSAN_INV',
                'NOMINAL_PENJUALAN',
            ]));

            if ($request->filled('ID_INVENTARIS') && (int) $request->ID_INVENTARIS !== (int) $oldInventarisId) {
                $this->inventarisSync->updateStatus((int) $oldInventarisId, 'Dalam Perbaikan');
                $this->inventarisSync->updateStatus((int) $request->ID_INVENTARIS, 'Menunggu Konfirmasi');
            }

            return response()->json([
                'message' => 'Data penghapusan inventaris berhasil diupdate',
                'data'    => $data->fresh(['inventaris', 'validator']),
            ]);
        });
    }

    public function destroy($id)
    {
        $data = TrPenghapusanInventaris::find($id);

        if (!$data) {
            return response()->json([
                'message' => 'Data tidak ditemukan'
            ], 404);
        }

        // ✅ reset status inventaris
        $inventaris = MstInventaris::find($data->ID_INVENTARIS);
        if ($inventaris) {
            $this->inventarisSync->updateStatus((int) $inventaris->ID_INVENTARIS, 'Tersedia');
        }

        if ($inventaris && $inventaris->STATUS_INV === 'Terjual') {
            return response()->json([
                'message' => 'Aset yang sudah terjual tidak bisa dihapus'
            ], 400);
        }

        $data->delete();

        return response()->json([
            'message' => 'Data penghapusan berhasil dihapus'
        ]);
    }

    /**
     * KS: konfirmasi / tolak
     */
    public function konfirmasi(Request $request, $id)
    {
        $data = TrPenghapusanInventaris::findOrFail($id);

        $inventaris = MstInventaris::find($data->ID_INVENTARIS);
        if ($inventaris && $inventaris->STATUS_INV === 'Terjual') {
            return response()->json([
                'message' => 'Aset yang sudah terjual tidak bisa dikonfirmasi ulang'
            ], 400);
        }

        $request->validate([
            'NIP_VALIDATOR_PENGHAPUSAN' => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
            'STATUS'                    => 'required|in:DIKONFIRMASI,DITOLAK',
        ]);

        return DB::transaction(function () use ($request, $data) {
            $status = $request->STATUS;

            $data->update([
                'NIP_VALIDATOR_PENGHAPUSAN' => $request->NIP_VALIDATOR_PENGHAPUSAN,
            ]);

            if ($status === 'DIKONFIRMASI') {
                $this->inventarisSync->updateStatus((int) $data->ID_INVENTARIS, 'Dikonfirmasi', [
                    'IS_DELETE' => 0,
                ]);

                return response()->json([
                    'message' => 'Penjualan inventaris berhasil dikonfirmasi.',
                    'data'    => $data->fresh(['inventaris', 'validator']),
                ]);
            }

            $this->inventarisSync->updateStatus((int) $data->ID_INVENTARIS, 'Ditolak', [
                'IS_DELETE' => 0,
            ]);

            return response()->json([
                'message' => 'Penjualan inventaris ditolak.',
                'data'    => $data->fresh(['inventaris', 'validator']),
            ]);
        });
    }

    /**
     * Sarpras: barang mulai dijual
     */
    public function jualBarang($id)
    {
        $data = TrPenghapusanInventaris::findOrFail($id);

        $inventaris = MstInventaris::find($data->ID_INVENTARIS);
        if ($inventaris && $inventaris->STATUS_INV === 'Terjual') {
            return response()->json([
                'message' => 'Aset yang sudah terjual tidak bisa dijual lagi'
            ], 400);
        }

        $this->inventarisSync->updateStatus((int) $data->ID_INVENTARIS, 'Dijual', [
            'IS_DELETE' => 0,
        ]);

        return response()->json([
            'message' => 'Barang berhasil ditandai dijual.',
            'data'    => $data->fresh(['inventaris', 'validator']),
        ]);
    }

    /**
     * Sarpras: barang sudah terjual
     */
    public function tandaiTerjual(Request $request, $id)
    {
        $request->validate([
            'NOMINAL_PENJUALAN' => 'required|numeric|min:1',
            'FOTO_NOTA'         => 'nullable|image|mimes:jpg,jpeg,png|max:2048',
        ]);

        $data = TrPenghapusanInventaris::findOrFail($id);

        $inventaris = MstInventaris::find($data->ID_INVENTARIS);
        if ($inventaris && $inventaris->STATUS_INV === 'Terjual') {
            return response()->json([
                'message' => 'Aset sudah terjual sebelumnya'
            ], 400);
        }
        $now = now()->format('Y-m-d H:i:s');

        DB::transaction(function () use ($data, $now, $request) {
            $updateData = [
                'NOMINAL_PENJUALAN' => $request->NOMINAL_PENJUALAN,
                'TGL_PENJUALAN_INV' => $now,
            ];

            // Handle foto nota — simpan path di KET_PENGHAPUSAN_INV sebagai JSON
            if ($request->hasFile('FOTO_NOTA')) {
                $fotoPath = $request->file('FOTO_NOTA')->store('inventaris', 'public');

                // Parse existing KET_PENGHAPUSAN_INV (bisa JSON atau plain text)
                $existingKet = $data->KET_PENGHAPUSAN_INV;
                $parsed = json_decode($existingKet, true);
                $text = is_array($parsed) ? ($parsed['text'] ?? '') : $existingKet;

                $fotoUrl = url('/api/sarpras/file/' . $fotoPath);

                $updateData['KET_PENGHAPUSAN_INV'] = json_encode([
                    'text' => $text,
                    'foto' => $fotoUrl,
                ]);
            }

            $data->update($updateData);

            $this->inventarisSync->updateStatus((int) $data->ID_INVENTARIS, 'Terjual', [
                'IS_DELETE' => 0,
            ]);
        });

        return response()->json([
            'message' => 'Barang berhasil ditandai terjual.',
            'data' => $data->fresh(['inventaris', 'validator']),
        ]);
    }

    public function laporan(Request $request)
    {
        $request->validate([
            'tgl_mulai' => 'nullable|date',
            'tgl_akhir' => 'nullable|date|after_or_equal:tgl_mulai',
        ]);

        $query = TrPenghapusanInventaris::with(['inventaris.kategoriBarang', 'validator'])
            ->whereNotNull('TGL_PENJUALAN_INV');

        if ($request->filled('tgl_mulai')) {
            $query->whereDate('TGL_PENJUALAN_INV', '>=', $request->tgl_mulai);
        }

        if ($request->filled('tgl_akhir')) {
            $query->whereDate('TGL_PENJUALAN_INV', '<=', $request->tgl_akhir);
        }

        $data = $query->get();

        $totalNominal = $data->sum('NOMINAL_PENJUALAN');

        $perKategori = $data->groupBy(fn ($item) =>
            $item->inventaris?->kategoriBarang?->NAMA_KAT_BARANG ?? 'Tidak Berkategori'
        )->map(fn ($group) => [
            'jumlah'  => $group->count(),
            'nominal' => $group->sum('NOMINAL_PENJUALAN'),
        ]);

        return response()->json([
            'message'       => 'Laporan penjualan berhasil ditampilkan',
            'periode'       => [
                'tgl_mulai' => $request->tgl_mulai ?? 'Semua',
                'tgl_akhir' => $request->tgl_akhir ?? 'Semua',
            ],
            'total_nominal' => $totalNominal,
            'per_kategori'  => $perKategori,
            'data'          => $data,
        ]);
    }
}

