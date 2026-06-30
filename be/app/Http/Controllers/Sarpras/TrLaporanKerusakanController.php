<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\TrLaporanKerusakan;
use App\Models\Karyawan as MstKaryawan;
use App\Services\Sarpras\InventarisSyncService;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class TrLaporanKerusakanController extends Controller
{
    public function __construct(private InventarisSyncService $inventarisSync)
    {
    }

    private function normalizeKondisi(?string $value): string
    {
        if (! $value) return 'Rusak';
        $v = strtolower(trim($value));
        if ($v === 'baik' || $v === 'tersedia') return 'Baik';
        if ($v === 'rusak' || $v === 'dalam perbaikan' || $v === 'dalam_perbaikan') return 'Rusak';
        return 'Rusak';
    }

    private function normalizeStatusInventaris(?string $statusLaporan): ?string
    {
        if (! $statusLaporan) return null;
        $status = strtolower(trim($statusLaporan));
        if ($status === 'menunggu' || $status === '') return null;
        if ($status === 'tersedia') return 'Tersedia';
        if ($status === 'dalam perbaikan' || $status === 'dalam_perbaikan') return 'Dalam Perbaikan';
        return null;
    }

    private function syncInventarisKerusakan(int $idLaporan, int $idInventaris, string $statusLaporan): void
    {
        $status = strtolower(trim($statusLaporan));

        if ($status === 'menunggu') {
            // Untuk status Menunggu, set ID_TR_LAPORAN saja tanpa mengubah kondisi/status inventaris
            if ($idLaporan > 0) {
                \DB::table('mst_inventaris')
                    ->where('ID_INVENTARIS', $idInventaris)
                    ->update(['ID_TR_LAPORAN' => $idLaporan]);
            }
            return;
        }

        $kondisi = match ($status) {
            'tersedia' => 'Baik',
            'dalam perbaikan', 'dalam_perbaikan' => 'Rusak',
            default => 'Rusak',
        };

        $statusInventaris = $this->normalizeStatusInventaris($statusLaporan);

        $this->inventarisSync->clearLaporanLinkByLaporan($idLaporan, $idInventaris);

        $this->inventarisSync->updateKondisiDanStatus(
            $idInventaris,
            $kondisi,
            $statusInventaris,
            ['ID_TR_LAPORAN' => $idLaporan]
        );
    }

    private function authNpp(Request $request): ?string
    {
        $npp = (string) $request->attributes->get('auth.npp', '');
        return $npp !== '' ? $npp : null;
    }

    private function logActivity(Request $request, $activityName, $relatedData, $description)
    {
        $nip  = $this->authNpp($request) ?? 'Admin';
        $role = $this->resolveUserRole($request) ?? 'Karyawan';

        \App\Models\ActivityLog::create([
            'EVENT_TIME'           => now(),
            'ACTOR_USERNAME'       => $nip,
            'ACTOR_ROLE'           => $role,
            'ACTIVITY_NAME'        => $activityName,
            'RELATED_DATA'         => $relatedData,
            'ACTIVITY_DESCRIPTION' => $description,
        ]);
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

    private function getActorLabel(Request $request): string
    {
        $nip = $this->authNpp($request);
        $role = $this->resolveUserRole($request);
        $roleLabel = $this->getRoleLabel($role);
        $nama = 'User';
        if ($nip) {
            $karyawan = MstKaryawan::where('NIP_KARYAWAN', $nip)->first();
            $nama = $karyawan->NAMA_KARYAWAN ?? 'User';
        }
        return "{$nama} ({$roleLabel})";
    }

    public function index(Request $request)
    {
        $query = TrLaporanKerusakan::with(['karyawan', 'inventaris']);

        if ($request->filled('nip')) {
            $query->where('NIP_KARYAWAN', $request->nip);
        }

        if ($request->filled('search')) {
            $kw = $request->search;
            $query->where(function ($q) use ($kw) {
                $q->where('TGL_LAPORAN_KERUSAKAN', 'like', "%{$kw}%")
                  ->orWhere('KETERANGAN_LAPORAN', 'like', "%{$kw}%")
                  ->orWhereHas('inventaris', function ($qi) use ($kw) {
                      $qi->where('KODE_INVENTARIS', 'like', "%{$kw}%")
                         ->orWhere('NAMA_INVENTARIS', 'like', "%{$kw}%");
                  });
            });
        }

        if ($request->filled('status')) {
            $query->where('STATUS_LAPORAN_KERUSAKAN', $request->status);
        }

        return response()->json($query->orderByDesc('ID_TR_LAPORAN')->get());
    }

    public function store(Request $request)
    {
        if (! $this->canCreate($request)) {
            return response()->json([
                'message' => 'Anda tidak memiliki akses untuk membuat laporan kerusakan.'
            ], 403);
        }

        if ($this->isGuru($request) && $this->authNpp($request) !== null) {
            $request->merge(['NIP_KARYAWAN' => $this->authNpp($request)]);
        }

        $request->validate([
            'NIP_KARYAWAN'          => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
            'TGL_LAPORAN_KERUSAKAN' => 'required|date|before_or_equal:today',
            'KETERANGAN_LAPORAN'    => 'required|string',
            'ID_INVENTARIS'         => 'required|integer|exists:mst_inventaris,ID_INVENTARIS',
            'STATUS_LAPORAN_KERUSAKAN' => 'required|in:Menunggu,Tersedia,Dalam Perbaikan',
        ]);

        $nextId = ((int) \DB::table('tr_laporan_kerusakan')->lockForUpdate()->max('ID_TR_LAPORAN')) + 1;

        $data = TrLaporanKerusakan::create([
            'ID_TR_LAPORAN'            => $nextId,
            'NIP_KARYAWAN'             => $request->NIP_KARYAWAN,
            'TGL_LAPORAN_KERUSAKAN'    => $request->TGL_LAPORAN_KERUSAKAN,
            'STATUS_LAPORAN_KERUSAKAN' => $request->STATUS_LAPORAN_KERUSAKAN,
            'KETERANGAN_LAPORAN'       => $request->KETERANGAN_LAPORAN,
        ]);

        $this->syncInventarisKerusakan(
            (int) $data->ID_TR_LAPORAN,
            (int) $request->ID_INVENTARIS,
            $request->STATUS_LAPORAN_KERUSAKAN
        );

        $data->load(['inventaris', 'karyawan']);
        $namaBarang = $data->inventaris?->NAMA_INVENTARIS ?? 'inventaris';

        $actor = $this->getActorLabel($request);

        $this->logActivity($request, 'Lapor Kerusakan', $data->ID_TR_LAPORAN, "{$actor} melaporkan kerusakan {$namaBarang}");

        return response()->json([
            'message' => 'Laporan kerusakan berhasil ditambahkan',
            'data'    => $data,
        ], 201);
    }



    private function resolveUserRole(Request $request): ?string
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
        $user = $request->user();
        if ($user && $user->currentAccessToken()) {
            $abilities = $user->currentAccessToken()->abilities ?? [];
            foreach ($abilities as $ability) {
                if (str_starts_with($ability, 'role_name:')) {
                    return strtolower(trim(str_replace('role_name:', '', $ability)));
                }
            }
        }

        // 3. Try from user object
        if ($user) {
            foreach (['ROLE_KARYAWAN', 'JABATAN_FUNGSIONAL', 'STATUS_KEPEGAWAIAN', 'role', 'ROLE'] as $field) {
                if (isset($user->{$field}) && is_string($user->{$field}) && trim($user->{$field}) !== '') {
                    return strtolower(trim($user->{$field}));
                }
            }
        }

        // 4. Fallback: lookup from database
        $npp = (string) $request->attributes->get('auth.npp', '');
        if ($npp === '') {
            return null;
        }

        $karyawan = MstKaryawan::query()->where('NIP_KARYAWAN', $npp)->first();
        if (!$karyawan) {
            return null;
        }

        foreach (['ROLE_KARYAWAN', 'JABATAN_FUNGSIONAL', 'STATUS_KEPEGAWAIAN', 'role', 'ROLE'] as $field) {
            if (isset($karyawan->{$field}) && is_string($karyawan->{$field}) && trim($karyawan->{$field}) !== '') {
                return strtolower(trim($karyawan->{$field}));
            }
        }

        return null;
    }

    private function isAdmin(Request $request): bool
    {
        $role = $this->resolveUserRole($request);
        if ($role === null) return false;
        return in_array($role, ['a', 'admin', 'administrator'], true);
    }

    private function isKoorSarpras(Request $request): bool
    {
        $role = $this->resolveUserRole($request);
        return in_array($role, ['s', 'ks', 'koor sarpras', 'koordinator sarpras', 'koor.sarpras', 'koor_sarpras', 'koorsarpras'], true);
    }

    private function isGuru(Request $request): bool
    {
        $role = $this->resolveUserRole($request);
        return in_array($role, ['g', 'guru', 'b', 'bendahara'], true);
    }

    private function canCreate(Request $request): bool
    {
        return $this->isGuru($request) || $this->isKoorSarpras($request) || $this->isAdmin($request);
    }

    private function canUpdate(Request $request): bool
    {
        return $this->isGuru($request) || $this->isKoorSarpras($request) || $this->isAdmin($request);
    }

    private function canDelete(Request $request): bool
    {
        return $this->isKoorSarpras($request) || $this->isAdmin($request);
    }

    private function ensureCanAccessLaporan(Request $request, TrLaporanKerusakan $laporan): ?\Illuminate\Http\JsonResponse
    {
        if ($this->isAdmin($request)) return null;

        if ($this->isGuru($request)) {
            $npp = $this->authNpp($request);
            if ($npp !== null && (string) $laporan->NIP_KARYAWAN !== $npp) {
                return response()->json([
                    'message' => 'Anda tidak memiliki akses ke laporan ini.'
                ], 403);
            }
        }

        return null;
    }

    public function show($id)
    {
        $laporan   = TrLaporanKerusakan::with(['karyawan', 'inventaris.kategoriBarang'])->findOrFail($id);
        $forbidden = $this->ensureCanAccessLaporan(request(), $laporan);
        if ($forbidden) return $forbidden;

        return response()->json($laporan);
    }

    public function update(Request $request, $id)
    {
        if (! $this->canUpdate($request)) {
            return response()->json([
                'message' => 'Anda tidak memiliki akses untuk mengubah laporan kerusakan.'
            ], 403);
        }

        $laporan   = TrLaporanKerusakan::findOrFail($id);
        $forbidden = $this->ensureCanAccessLaporan($request, $laporan);
        if ($forbidden) return $forbidden;

        $request->validate([
            'STATUS_LAPORAN_KERUSAKAN' => 'required|in:Menunggu,Tersedia,Dalam Perbaikan',
            'KETERANGAN_LAPORAN'       => 'required|string',
            'ID_INVENTARIS'            => 'nullable|integer|exists:mst_inventaris,ID_INVENTARIS',
        ]);

        $updateData = [
            'STATUS_LAPORAN_KERUSAKAN' => $request->STATUS_LAPORAN_KERUSAKAN,
            'KETERANGAN_LAPORAN'       => $request->KETERANGAN_LAPORAN,
        ];

        $laporan->update($updateData);

        $inventarisId = $request->filled('ID_INVENTARIS')
            ? (int) $request->ID_INVENTARIS
            : $this->inventarisSync->baseQuery()
                ->where('ID_TR_LAPORAN', $laporan->ID_TR_LAPORAN)
                ->value('ID_INVENTARIS');

        if ($inventarisId > 0) {
            $this->syncInventarisKerusakan(
                (int) $laporan->ID_TR_LAPORAN,
                (int) $inventarisId,
                $request->STATUS_LAPORAN_KERUSAKAN
            );
        }

        $laporan->load(['inventaris', 'karyawan']);
        $namaBarang = $laporan->inventaris?->NAMA_INVENTARIS ?? 'inventaris';
        $namaGuru   = $laporan->karyawan?->NAMA_KARYAWAN ?? 'Guru';
        $statusBaru = $request->STATUS_LAPORAN_KERUSAKAN;

        $actor = $this->getActorLabel($request);

        if ($this->isKoorSarpras($request) || $this->isAdmin($request)) {
            $desc = "{$actor} mengubah status laporan kerusakan {$namaBarang} milik {$namaGuru} menjadi '{$statusBaru}'";
        } else {
            $desc = "{$actor} memperbarui laporan kerusakan {$namaBarang}";
        }

        $this->logActivity($request, 'Ubah Laporan Kerusakan', $laporan->ID_TR_LAPORAN, $desc);

        return response()->json([
            'message' => 'Laporan berhasil diupdate',
            'data'    => $laporan,
        ]);
    }

    public function destroy(Request $request, $id)
    {
        if (! $this->canDelete($request)) {
            return response()->json([
                'message' => 'Anda tidak memiliki akses untuk menghapus laporan kerusakan.'
            ], 403);
        }

        $laporan   = TrLaporanKerusakan::findOrFail($id);
        $forbidden = $this->ensureCanAccessLaporan($request, $laporan);
        if ($forbidden) return $forbidden;

        $this->inventarisSync->clearLaporanLinkByLaporan((int) $laporan->ID_TR_LAPORAN);

        $laporan->load(['inventaris', 'karyawan']);
        $namaBarang = $laporan->inventaris?->NAMA_INVENTARIS ?? 'inventaris';
        $namaGuru   = $laporan->karyawan?->NAMA_KARYAWAN ?? 'Guru';

        $actor = $this->getActorLabel($request);

        $laporan->delete();

        $this->logActivity($request, 'Hapus Laporan Kerusakan', $id,
            "{$actor} menghapus laporan kerusakan {$namaBarang} milik {$namaGuru}");

        return response()->json(['message' => 'Laporan kerusakan berhasil dihapus']);
    }

    public function konfirmasiKerusakan(Request $request, $id)
    {
        return response()->json([
            'message' => 'Fitur konfirmasi status lama tidak digunakan. Gunakan update laporan dengan kondisi aset Baik/Rusak.'
        ], 422);
    }

    public function selesai($id)
    {
        return response()->json([
            'message' => 'Status selesai sudah tidak digunakan. Gunakan kondisi aset pada update laporan.'
        ], 422);
    }

    public function beritaAcaraKerusakan($id)
    {
        $laporan = TrLaporanKerusakan::with([
            'karyawan',
            'inventaris',
            'inventaris.kategoriBarang',
        ])->findOrFail($id);

        return response()->json([
            'message' => 'Berita acara berhasil dibuat',
            'data'    => $laporan,
        ]);
    }
}

