<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\TrStockOpname;
use App\Models\Sarpras\MstInventaris;
use App\Models\Karyawan as MstKaryawan;
use App\Services\Sarpras\InventarisSyncService;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TrStockOpnameController extends Controller
{
    public function __construct(private InventarisSyncService $inventarisSync)
    {
    }

    private function getRoleLabel(?string $roleCode): string
    {
        $code = strtolower(trim($roleCode ?? ''));
        return match ($code) {
            'g', 'guru' => 'Guru',
            's', 'koor sarpras', 'koordinator sarpras', 'koor.sarpras', 'koor_sarpras', 'koorsarpras' => 'Koor Sarpras',
            'ks', 'kepala sekolah' => 'Kepala Sekolah',
            'b', 'bendahara' => 'Bendahara',
            'sys', 'admin', 'a', 'administrator' => 'Admin',
            default => 'Karyawan',
        };
    }

    private function getActorInfo(Request $request): array
    {
        $user = $request->user();
        if (!$user && $request->attributes->get('auth.npp')) {
            $user = MstKaryawan::where('NIP_KARYAWAN', $request->attributes->get('auth.npp'))->first();
        }
        $nip = $user->NIP_KARYAWAN ?? 'Admin';
        $nama = $user->NAMA_KARYAWAN ?? 'User';

        // Get role from token cache first (most reliable)
        $role = '';
        $token = $request->bearerToken();
        if ($token) {
            $cacheKey = 'api-auth:' . hash('sha256', $token);
            $payload = \Illuminate\Support\Facades\Cache::get($cacheKey);
            if (is_array($payload) && !empty($payload['role'])) {
                $role = strtolower(trim($payload['role']));
            }
        }

        // Check Sanctum token abilities for role_name
        // Ini penting karena user bisa punya JABATAN_FUNGSIONAL 'Karyawan'
        // tapi merangkap sebagai Bendahara/Guru/Koor Sarpras.
        if (!$role && $user && $user->currentAccessToken()) {
            $abilities = $user->currentAccessToken()->abilities ?? [];
            foreach ($abilities as $ability) {
                if (str_starts_with($ability, 'role_name:')) {
                    $role = strtolower(trim(str_replace('role_name:', '', $ability)));
                    break;
                }
            }
        }

        if (!$role) {
            $role = $user->ROLE_KARYAWAN ?? $user->JABATAN_FUNGSIONAL ?? 'Karyawan';
        }

        $roleLabel = $this->getRoleLabel($role);
        return ['nip' => $nip, 'role' => $role, 'label' => "{$nama} ({$roleLabel})"];
    }

    /**
     * Daftar status yang sedang dalam proses penjualan — tidak boleh di-stock opname.
     */
    private function statusPenjualan(): array
    {
        return ['Menunggu Konfirmasi', 'Dikonfirmasi', 'Dijual', 'Terjual'];
    }

    public function index(Request $request)
    {
        $query = TrStockOpname::with(['inventaris.kategoriBarang']);

        if ($request->filled('search')) {
            $kw = $request->search;
            $query->whereHas('inventaris', fn($q) => $q->where('NAMA_INVENTARIS', 'like', "%{$kw}%")
                ->orWhere('KODE_INVENTARIS', 'like', "%{$kw}%"));
        }
        if ($request->filled('tgl_mulai')) {
            $query->whereDate('TGL_STOCK_OPNAME', '>=', $request->tgl_mulai);
        }
        if ($request->filled('tgl_akhir')) {
            $query->whereDate('TGL_STOCK_OPNAME', '<=', $request->tgl_akhir);
        }

        return response()->json($query->orderByDesc('ID_STOCK_OPNAME')->get());
    }

    public function store(Request $request)
    {
        $request->validate([
            'ID_INVENTARIS'    => 'required|integer|exists:mst_inventaris,ID_INVENTARIS',
            'TGL_STOCK_OPNAME' => 'required|date|before_or_equal:today',
            'KONDISI_AKTUAL'   => 'required|in:Baik,Rusak,Hilang',
            'KONDISI_DI_SISTEM'=> 'nullable|string',
            'TINDAK_LANJUT'    => 'required|string',
            'NAMA_RUANG'       => 'nullable|string',
        ]);

        // STO-1: Ambil kondisi di sistem otomatis
        $inv = MstInventaris::find($request->ID_INVENTARIS);

        // Cegah stock opname untuk aset yang sedang dalam proses penjualan
        if ($inv && in_array($inv->STATUS_INV, $this->statusPenjualan(), true)) {
            return response()->json([
                'message' => 'Aset yang sedang dalam proses penjualan tidak bisa di-stock opname'
            ], 400);
        }

        $kondisiSistem = $inv?->KONDISI_TERAKHIR_INV ?? $request->KONDISI_DI_SISTEM;

        $result = DB::transaction(function () use ($request, $inv, $kondisiSistem) {
            $nextId = ((int) DB::table('tr_stock_opname')->lockForUpdate()->max('ID_STOCK_OPNAME')) + 1;

            $data = TrStockOpname::create([
                'ID_STOCK_OPNAME'  => $nextId,
                'ID_INVENTARIS'    => $request->ID_INVENTARIS,
                'TGL_STOCK_OPNAME' => $request->TGL_STOCK_OPNAME,
                'KONDISI_AKTUAL'   => $request->KONDISI_AKTUAL,
                'KONDISI_DI_SISTEM'=> $kondisiSistem,
                'TINDAK_LANJUT'    => $request->TINDAK_LANJUT,
            ]);

            if ($inv) {
                // Stock Opname hanya update kondisi, tidak mengubah status
                MstInventaris::where('ID_INVENTARIS', $inv->ID_INVENTARIS)->update([
                    'KONDISI_TERAKHIR_INV' => $request->KONDISI_AKTUAL,
                ]);
                $inv->refresh();
            }

            $actor = $this->getActorInfo($request);
            $namaBarang = $inv?->NAMA_INVENTARIS ?? 'inventaris';
            $namaRuang = $request->NAMA_RUANG ?? 'ruangan';

            \App\Models\ActivityLog::create([
                'EVENT_TIME' => now(),
                'ACTOR_USERNAME' => $actor['nip'],
                'ACTOR_ROLE' => $actor['role'],
                'ACTIVITY_NAME' => 'Stock Opname',
                'RELATED_DATA' => $data->ID_STOCK_OPNAME,
                'ACTIVITY_DESCRIPTION' => "{$actor['label']} melakukan stock opname {$namaBarang} di {$namaRuang}",
            ]);

            return [$data, $inv];
        });

        [$data, $inventaris] = $result;

        return response()->json([
            'message'    => 'Stock opname berhasil dicatat',
            'data'       => $data,
            'inventaris' => $inventaris,
        ], 201);
    }

    public function show($id)
    {
        return response()->json(TrStockOpname::with(['inventaris'])->findOrFail($id));
    }

    public function update(Request $request, $id)
    {
        $data = TrStockOpname::findOrFail($id);

        $request->validate([
            'KONDISI_AKTUAL' => 'nullable|in:Baik,Rusak,Hilang',
            'TINDAK_LANJUT'  => 'nullable|string',
        ]);

        // Cegah update stock opname untuk aset yang sedang dalam proses penjualan
        $inventaris = $data->inventaris;
        if ($inventaris && in_array($inventaris->STATUS_INV, $this->statusPenjualan(), true)) {
            return response()->json([
                'message' => 'Aset yang sedang dalam proses penjualan tidak bisa di-stock opname'
            ], 400);
        }

        $data->update($request->only(['KONDISI_AKTUAL', 'TINDAK_LANJUT']));

        if ($request->filled('KONDISI_AKTUAL')) {
            if ($inventaris) {
                // Stock Opname hanya update kondisi, tidak mengubah status
                MstInventaris::where('ID_INVENTARIS', $inventaris->ID_INVENTARIS)->update([
                    'KONDISI_TERAKHIR_INV' => $request->KONDISI_AKTUAL,
                ]);
            }
        }

        return response()->json(['message' => 'Stock opname berhasil diupdate', 'data' => $data]);
    }

    public function destroy($id)
    {
        TrStockOpname::findOrFail($id)->delete();
        return response()->json(['message' => 'Data stock opname berhasil dihapus']);
    }

    // LAP-5: Laporan stock opname per periode
    public function laporan(Request $request)
    {
        $request->validate([
            'tgl_mulai' => 'nullable|date',
            'tgl_akhir' => 'nullable|date|after_or_equal:tgl_mulai',
        ]);

        $query = TrStockOpname::with(['inventaris.kategoriBarang']);

        if ($request->filled('tgl_mulai')) {
            $query->whereDate('TGL_STOCK_OPNAME', '>=', $request->tgl_mulai);
        }
        if ($request->filled('tgl_akhir')) {
            $query->whereDate('TGL_STOCK_OPNAME', '<=', $request->tgl_akhir);
        }

        $data = $query->get();

        $perKondisi = $data->groupBy('KONDISI_AKTUAL')->map(fn($g) => $g->count());
        $selisih    = $data->filter(fn($d) => $d->KONDISI_AKTUAL !== $d->KONDISI_DI_SISTEM)->count();

        return response()->json([
            'message'     => 'Laporan stock opname berhasil ditampilkan',
            'periode'     => ['tgl_mulai' => $request->tgl_mulai ?? 'Semua', 'tgl_akhir' => $request->tgl_akhir ?? 'Semua'],
            'total'       => $data->count(),
            'selisih'     => $selisih,
            'per_kondisi' => $perKondisi,
            'data'        => $data,
        ]);
    }
}

