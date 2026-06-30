<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\DtPeminjamanInventaris;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Sarpras\TrPeminjamanInventaris;
use App\Models\Sarpras\MstInventaris;
use App\Models\Sarpras\MstRuang;
use App\Services\Sarpras\InventarisSyncService;
use Illuminate\Support\Facades\DB;
use Carbon\Carbon;

class DtPeminjamanInventarisController extends Controller
{
    public function __construct(private InventarisSyncService $inventarisSync)
    {
    }

    public function index()
    {
        return response()->json(DtPeminjamanInventaris::all());
    }

    public function store(Request $request)
    {
        $data = DtPeminjamanInventaris::create($request->all());

        return response()->json([
            'message' => 'Detail peminjaman inventaris berhasil ditambahkan',
            'data' => $data
        ], 201);
    }

    public function show($id)
    {
        $data = DtPeminjamanInventaris::findOrFail($id);
        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $data = DtPeminjamanInventaris::findOrFail($id);
        $data->update($request->all());

        return response()->json([
            'message' => 'Detail peminjaman inventaris berhasil diupdate',
            'data' => $data
        ]);
    }

    public function destroy($id)
    {
        $data = DtPeminjamanInventaris::findOrFail($id);
        $data->delete();

        return response()->json([
            'message' => 'Detail peminjaman inventaris berhasil dihapus'
        ]);
    }

    public function updateKondisiSebelum(Request $request, $id)
    {
        $request->validate([
            'KONDISI_SEBELUM' => 'required|string',
        ]);

        DB::beginTransaction();

        try {
            $detail = DtPeminjamanInventaris::where('ID_TR_PEMINJAMAN_INV', $id)->first();

            if (!$detail) {
                return response()->json([
                    'message' => 'Detail peminjaman tidak ditemukan.'
                ], 404);
            }

            if (!empty($detail->KONDISI_SEBELUM)) {
                return response()->json([
                    'message' => 'Kondisi sebelum sudah pernah diisi.'
                ], 422);
            }

            $detail->update([
                'KONDISI_SEBELUM' => $request->KONDISI_SEBELUM,
            ]);

            if (!empty($detail->ID_INVENTARIS)) {
                $this->inventarisSync->updateKondisiDanStatus(
                    (int) $detail->ID_INVENTARIS,
                    $request->KONDISI_SEBELUM,
                    null
                );
            }

            if (!empty($detail->ID_RUANG)) {
                MstRuang::where('ID_RUANG', $detail->ID_RUANG)
                    ->update([
                        'KONDISI_RUANGAN' => $request->KONDISI_SEBELUM,
                    ]);
            }

            DB::commit();

            return response()->json([
                'message' => 'Kondisi sebelum berhasil disimpan dan kondisi inventaris diperbarui.',
                'data' => $detail
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal menyimpan kondisi sebelum.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function updateKondisiSesudah(Request $request, $id)
    {
        $request->validate([
            'KONDISI_SESUDAH' => 'required|string',
        ]);

        DB::beginTransaction();

        try {
            $header = TrPeminjamanInventaris::find($id);

            if (!$header) {
                return response()->json([
                    'message' => 'Data header peminjaman tidak ditemukan.'
                ], 404);
            }

            $detail = DtPeminjamanInventaris::where('ID_TR_PEMINJAMAN_INV', $id)->first();

            if (!$detail) {
                return response()->json([
                    'message' => 'Detail peminjaman tidak ditemukan.'
                ], 404);
            }

            if (empty($detail->KONDISI_SEBELUM)) {
                return response()->json([
                    'message' => 'Kondisi sebelum belum diisi.'
                ], 422);
            }

            if (!empty($detail->KONDISI_SESUDAH)) {
                return response()->json([
                    'message' => 'Kondisi setelah sudah pernah diisi.'
                ], 422);
            }

            $now = Carbon::now();
            $tanggalKembali = Carbon::parse($header->TGL_SELESAI_PINJAM);

            if ($now->lt($tanggalKembali)) {
                return response()->json([
                    'message' => 'Kondisi setelah belum bisa diisi karena belum mencapai tanggal kembali.'
                ], 422);
            }

            $detail->update([
                'KONDISI_SESUDAH' => $request->KONDISI_SESUDAH,
            ]);

            if (!empty($detail->ID_INVENTARIS)) {
                $inventaris = MstInventaris::where('ID_INVENTARIS', $detail->ID_INVENTARIS)->first();

                if ($inventaris) {
                    $this->inventarisSync->updateKondisiDanStatus(
                        (int) $detail->ID_INVENTARIS,
                        $request->KONDISI_SESUDAH,
                        null
                    );
                }
            }

            if (!empty($detail->ID_RUANG)) {
                MstRuang::where('ID_RUANG', $detail->ID_RUANG)
                    ->update([
                        'KONDISI_RUANGAN' => $request->KONDISI_SESUDAH,
                    ]);
            }

            $header->update([
                'STATUS_PEMINJAMAN_INV' => 'SELESAI',
            ]);

            DB::commit();

            return response()->json([
                'message' => 'Kondisi setelah berhasil disimpan.',
                'data' => $detail
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal menyimpan kondisi setelah.',
                'error' => $e->getMessage()
            ], 500);
        }
    }
}

