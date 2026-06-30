<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\MstInventaris;
use App\Models\Sarpras\RefKategoriBarang;
use App\Models\Sarpras\TrPenempatanInventaris;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use App\Models\Karyawan as MstKaryawan;

class MstInventarisController extends Controller
{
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

    private function resolveUser(Request $request)
    {
        $user = $request->user();
        if (!$user && $request->attributes->get('auth.npp')) {
            $user = MstKaryawan::where('NIP_KARYAWAN', $request->attributes->get('auth.npp'))->first();
        }
        return $user;
    }

    private function resolveRole(Request $request): string
    {
        // 1. Try from token cache (most reliable)
        $token = $request->bearerToken();
        if ($token) {
            $cacheKey = 'api-auth:' . hash('sha256', $token);
            $payload = \Illuminate\Support\Facades\Cache::get($cacheKey);
            if (is_array($payload) && !empty($payload['role'])) {
                return strtolower(trim($payload['role']));
            }
        }

        // 2. Check Sanctum token abilities for role_name
        // Ini penting karena user bisa punya JABATAN_FUNGSIONAL 'Karyawan'
        // tapi merangkap sebagai Bendahara/Guru/Koor Sarpras.
        // Token ability 'role_name:' mencerminkan role yang DIPILIH user saat login.
        $user = $this->resolveUser($request);
        if ($user && $user->currentAccessToken()) {
            $abilities = $user->currentAccessToken()->abilities ?? [];
            foreach ($abilities as $ability) {
                if (str_starts_with($ability, 'role_name:')) {
                    return strtolower(trim(str_replace('role_name:', '', $ability)));
                }
            }
        }

        // 3. Fallback to user object
        return $user ? ($user->ROLE_KARYAWAN ?? $user->JABATAN_FUNGSIONAL ?? 'Karyawan') : 'Admin';
    }

    private function getActorLabel(Request $request): string
    {
        $user = $this->resolveUser($request);
        $nama = $user->NAMA_KARYAWAN ?? 'User';
        $role = $this->resolveRole($request);
        $roleLabel = $this->getRoleLabel($role);
        return "{$nama} ({$roleLabel})";
    }

    private function getActorNip(Request $request): string
    {
        $user = $this->resolveUser($request);
        return $user ? ($user->NIP_KARYAWAN ?? 'Admin') : 'Admin';
    }

    private function getActorRole(Request $request): string
    {
        return $this->resolveRole($request);
    }
    public function index(Request $request)
    {
        $query = MstInventaris::with(['kategoriBarang', 'penempatanInventaris'])
            ->where('IS_DELETE', 0);

        // INV-7: Search
        if ($request->filled('search')) {
            $kw = $request->search;
            $query->where(function ($q) use ($kw) {
                $q->where('NAMA_INVENTARIS', 'like', "%{$kw}%")
                  ->orWhere('KODE_INVENTARIS', 'like', "%{$kw}%")
                  ->orWhere('MEREK_INV', 'like', "%{$kw}%");
            });
        }
        if ($request->filled('kondisi')) {
            $query->where('KONDISI_TERAKHIR_INV', $request->kondisi);
        }
        if ($request->filled('status')) {
            $query->where('STATUS_INV', $request->status);
        }
        if ($request->filled('kategori')) {
            $query->where('ID_KAT_BARANG', $request->kategori);
        }

        $items = $query->get()->map(function ($item) {
            $aktivPenempatan = $item->penempatanInventaris
                ->sortByDesc(fn($p) => ($p->TGL_PENEMPATAN ?? '') . '|' . str_pad((string) $p->ID_PENEMPATAN, 10, '0', STR_PAD_LEFT))
                ->first();
            $item->ID_RUANG_AKTIF = $aktivPenempatan?->ID_RUANG;
            return $item;
        });

        return response()->json($items);
    }

    public function store(Request $request)
    {
        $request->validate([
            // 'ID_KAT_BARANG'         => 'required|integer|exists:ref_kategori_barang_data,ID_KAT_BARANG',
            'ID_KAT_BARANG' => 'required|integer|exists:ref_kategori_barang,ID_KAT_BARANG',
            'NAMA_INVENTARIS'       => 'required|string|max:255',
            'NILAI_INVENTARIS'      => 'required|numeric|min:0',
            'KONDISI_TERAKHIR_INV'  => 'required|in:Baik,Rusak,Hilang',
            'STATUS_INV'            => 'required|in:Tersedia,Dipinjam,Dalam Perbaikan,Hilang,Menunggu Konfirmasi,Dikonfirmasi,Dijual,Terjual,Ditolak',
            'TGL_BELI_INV'          => 'nullable|date',
            'TGL_HABIS_GARANSI'     => 'nullable|date',
            'FOTO_BARANG'           => 'nullable|file|mimes:jpg,jpeg,png|max:2048',
            'ID_RUANG'              => 'nullable|integer|exists:mst_ruang,ID_RUANG',
            'ID_PEMBELIAN' => 'nullable|integer|exists:tr_pembelian_inventaris,ID_PEMBELIAN',
        ]);

        // INV-2: Auto-generate kode inventaris sesuai kategori
        $kat = RefKategoriBarang::find($request->ID_KAT_BARANG);
        $prefix = $kat ? strtoupper(substr($kat->NAMA_KAT_BARANG, 0, 3)) : 'INV';
        $count = MstInventaris::where('KODE_INVENTARIS', 'like', "{$prefix}-%")->count();
        $kode = $prefix . '-' . str_pad($count + 1, 4, '0', STR_PAD_LEFT);

        $fotoPath = null;
        if ($request->hasFile('FOTO_BARANG')) {
            $fotoPath = $request->file('FOTO_BARANG')->store('inventaris', 'public');
        }

        $maxId = MstInventaris::max('ID_INVENTARIS') ?? 0;
        $data = MstInventaris::create([
            'ID_INVENTARIS'     => $maxId + 1,
            ...$request->except(['FOTO_BARANG', 'KODE_INVENTARIS', 'ID_RUANG']),
            'KODE_INVENTARIS'   => $kode,
            'LINK_FOTO_BARANG'  => $fotoPath ? url('/api/sarpras/file/' . $fotoPath) : null,
            'IS_DELETE'         => 0,
        ]);

        if ($request->filled('ID_RUANG')) {
            $maxPenempatanId = TrPenempatanInventaris::max('ID_PENEMPATAN') ?? 0;
            TrPenempatanInventaris::create([
                'ID_PENEMPATAN'          => $maxPenempatanId + 1,
                'ID_INVENTARIS'          => $data->ID_INVENTARIS,
                'ID_RUANG'               => $request->ID_RUANG,
                'TGL_PENEMPATAN'         => Carbon::now()->format('Y-m-d H:i:s'),
            ]);
        }

        $actor = $this->getActorLabel($request);

        \App\Models\ActivityLog::create([
            'EVENT_TIME' => now(),
            'ACTOR_USERNAME' => $this->getActorNip($request),
            'ACTOR_ROLE' => $this->getActorRole($request),
            'ACTIVITY_NAME' => 'Tambah Inventaris',
            'RELATED_DATA' => $kode,
            'ACTIVITY_DESCRIPTION' => "{$actor} menambah inventaris: {$request->NAMA_INVENTARIS}",
        ]);

        return response()->json(['message' => 'Data inventaris berhasil ditambahkan', 'data' => $data], 201);
    }

    public function show($id)
    {
        $data = MstInventaris::with(['kategoriBarang'])->findOrFail($id);
        return response()->json($data);
    }

    public function publicDetail($kode)
    {
        $data = MstInventaris::with(['kategoriBarang', 'penempatanInventaris.ruang'])
            ->where('KODE_INVENTARIS', $kode)
            ->where('IS_DELETE', 0)
            ->firstOrFail();

        $kategoriNama = $data->kategoriBarang?->NAMA_KAT_BARANG;
        if (!$kategoriNama) {
            foreach (['ref_kategori_barang_data', 'ref_kategori_barang'] as $table) {
                if (!DB::getSchemaBuilder()->hasTable($table)) {
                    continue;
                }

                $kategori = DB::table($table)
                    ->where('ID_KAT_BARANG', $data->ID_KAT_BARANG)
                    ->first();

                if ($kategori?->NAMA_KAT_BARANG) {
                    $kategoriNama = $kategori->NAMA_KAT_BARANG;
                    break;
                }
            }
        }

        $penempatanAktif = $data->penempatanInventaris
            ->sortByDesc('TGL_PENEMPATAN')
            ->first();

        $data->LOKASI_SAAT_INI = $penempatanAktif?->ruang?->NAMA_RUANG;
        $data->KATEGORI_NAMA = $kategoriNama;
        $data->FOTO_URL = $this->fotoInventarisUrl($data->LINK_FOTO_BARANG);

        return response()->json($data);
    }

    private function fotoInventarisUrl(?string $path): ?string
    {
        if (!$path) {
            return null;
        }

        if (filter_var($path, FILTER_VALIDATE_URL)) {
            return $path;
        }

        $normalizedPath = ltrim($path, '/');

        return Storage::disk('public')->exists($normalizedPath)
            ? url('/api/file/' . $normalizedPath)
            : null;
    }

    public function update(Request $request, $id)
    {
        $data = MstInventaris::findOrFail($id);

        // Cegah ubah data aset yang sudah terjual
        if ($data->STATUS_INV === 'Terjual') {
            return response()->json([
                'message' => 'Aset yang sudah terjual tidak bisa diubah'
            ], 400);
        }

        $request->validate([
            'KONDISI_TERAKHIR_INV'  => 'nullable|string',
            'STATUS_INV'            => 'nullable|string',
            'NILAI_INVENTARIS'      => 'nullable|numeric|min:0',
            'TGL_BELI_INV'          => 'nullable|date',
            'TGL_HABIS_GARANSI'     => 'nullable|date',
            'FOTO_BARANG'           => 'nullable|file|mimes:jpg,jpeg,png|max:2048',
            'ID_RUANG'              => 'nullable|integer|exists:mst_ruang,ID_RUANG',
        ]);

        $update = $request->except(['FOTO_BARANG', 'KODE_INVENTARIS', 'ID_RUANG']);

        // INV-13/14: Upload/edit foto
        if ($request->hasFile('FOTO_BARANG')) {
            // Hapus foto lama jika ada
            if ($data->LINK_FOTO_BARANG) {
                $oldPath = str_replace(url('/api/file/'), '', $data->LINK_FOTO_BARANG);
                // fallback: also try old asset('storage/') format
                if ($oldPath === $data->LINK_FOTO_BARANG) {
                    $oldPath = str_replace(asset('storage/'), '', $data->LINK_FOTO_BARANG);
                }
                Storage::disk('public')->delete($oldPath);
            }
            $path = $request->file('FOTO_BARANG')->store('inventaris', 'public');
            $update['LINK_FOTO_BARANG'] = url('/api/sarpras/file/' . $path);
        }

        $data->update($update);

        // Log activity
        $actor = $this->getActorLabel($request);
        \App\Models\ActivityLog::create([
            'EVENT_TIME' => now(),
            'ACTOR_USERNAME' => $this->getActorNip($request),
            'ACTOR_ROLE' => $this->getActorRole($request),
            'ACTIVITY_NAME' => 'Edit Inventaris',
            'RELATED_DATA' => $data->KODE_INVENTARIS,
            'ACTIVITY_DESCRIPTION' => "{$actor} mengubah data inventaris: {$data->NAMA_INVENTARIS}",
        ]);

        // Sinkronisasi lokasi dengan mutasi: 1 inventaris cukup 1 baris mutasi aktif.
        if ($request->filled('ID_RUANG')) {
            $existingPenempatan = TrPenempatanInventaris::where('ID_INVENTARIS', $data->ID_INVENTARIS)
                ->orderByDesc('ID_PENEMPATAN')
                ->first();

            if ($existingPenempatan) {
                $existingPenempatan->update([
                    'ID_RUANG'               => $request->ID_RUANG,
                    'TGL_PENEMPATAN'         => Carbon::now()->format('Y-m-d H:i:s'),
                ]);
            } else {
                $maxPenempatanId = TrPenempatanInventaris::max('ID_PENEMPATAN') ?? 0;
                TrPenempatanInventaris::create([
                    'ID_PENEMPATAN'          => $maxPenempatanId + 1,
                    'ID_INVENTARIS'          => $data->ID_INVENTARIS,
                    'ID_RUANG'               => $request->ID_RUANG,
                    'TGL_PENEMPATAN'         => Carbon::now()->format('Y-m-d H:i:s'),
                ]);
            }
        }

        return response()->json(['message' => 'Data inventaris berhasil diupdate', 'data' => $data]);
    }

    public function destroy(Request $request, $id)
    {
        try {
            $data = MstInventaris::find($id);

            if (!$data) {
                return response()->json([
                    'message' => 'Data inventaris tidak ditemukan.'
                ], 404);
            }

            $updateData = [
                'IS_DELETE' => 1,
                'STATUS_INV' => 'Tidak Tersedia',
            ];

            if ($request->filled('KETERANGAN_HAPUS_INV')) {
                $updateData['KETERANGAN_INV'] = $request->KETERANGAN_HAPUS_INV;
            }

            $data->update($updateData);

            // Log activity
            $actor = $this->getActorLabel($request);
            \App\Models\ActivityLog::create([
                'EVENT_TIME' => now(),
                'ACTOR_USERNAME' => $this->getActorNip($request),
                'ACTOR_ROLE' => $this->getActorRole($request),
                'ACTIVITY_NAME' => 'Hapus Inventaris',
                'RELATED_DATA' => $data->KODE_INVENTARIS,
                'ACTIVITY_DESCRIPTION' => "{$actor} menghapus inventaris: {$data->NAMA_INVENTARIS} - {$request->KETERANGAN_HAPUS_INV}",
            ]);

            return response()->json([
                'message' => 'Inventaris berhasil dinonaktifkan.'
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'message' => 'Gagal menghapus inventaris.',
                'error' => $e->getMessage(),
                'line' => $e->getLine(),
            ], 500);
        }
    }

    // INV-15: Hapus foto aset
    public function hapusFoto($id)
    {
        $data = MstInventaris::findOrFail($id);
        if (!$data->LINK_FOTO_BARANG) {
            return response()->json(['message' => 'Tidak ada foto untuk dihapus.'], 422);
        }
        $path = str_replace(url('/api/file/'), '', $data->LINK_FOTO_BARANG);
        // fallback: also try old asset('storage/') format
        if ($path === $data->LINK_FOTO_BARANG) {
            $path = str_replace(asset('storage/'), '', $data->LINK_FOTO_BARANG);
        }
        Storage::disk('public')->delete($path);
        $data->update(['LINK_FOTO_BARANG' => null]);
        return response()->json(['message' => 'Foto berhasil dihapus.']);
    }

    // INV-9: Penjualan barang
    public function jual(Request $request, $id)
    {
        $data = MstInventaris::findOrFail($id);
        $data->update(['STATUS_INV' => 'Terjual']);
        return response()->json(['message' => 'Status inventaris diubah menjadi Terjual.', 'data' => $data]);
    }
}


