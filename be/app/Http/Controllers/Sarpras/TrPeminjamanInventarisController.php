<?php

namespace App\Http\Controllers\Sarpras;

use App\Models\Sarpras\TrPeminjamanInventaris;
use App\Models\Sarpras\DtPeminjamanInventaris;
use App\Models\Sarpras\MstInventaris;
use App\Models\Sarpras\MstRuang;
use App\Models\Karyawan as MstKaryawan;
use App\Services\Sarpras\InventarisSyncService;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class TrPeminjamanInventarisController extends Controller
{
    public function __construct(private InventarisSyncService $inventarisSync)
    {
    }

    private function logActivity(Request $request, $activityName, $relatedData, $description)
    {
        $nip = $this->getLoginNip($request) ?? 'Admin';
        $role = $this->getLoginRole($request) ?? 'Karyawan';

        \App\Models\ActivityLog::create([
            'EVENT_TIME' => now(),
            'ACTOR_USERNAME' => $nip,
            'ACTOR_ROLE' => $role,
            'ACTIVITY_NAME' => $activityName,
            'RELATED_DATA' => $relatedData,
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
        $nip = $this->getLoginNip($request);
        $role = $this->getLoginRole($request);
        $roleLabel = $this->getRoleLabel($role);
        $nama = 'User';
        if ($nip) {
            $karyawan = MstKaryawan::where('NIP_KARYAWAN', $nip)->first();
            $nama = $karyawan->NAMA_KARYAWAN ?? 'User';
        }
        return "{$nama} ({$roleLabel})";
    }
    private function getLoginUser(Request $request)
    {
        $user = $request->user() ?: auth()->user();
        if (!$user) {
            $npp = (string) $request->attributes->get('auth.npp', '');
            if ($npp !== '') {
                $user = MstKaryawan::where('NIP_KARYAWAN', $npp)->first();
            }
        }
        return $user;
    }

    private function getLoginNip(Request $request)
    {
        $user = $this->getLoginUser($request);

        return
            $user->NIP_KARYAWAN ??
            $user->nip ??
            $user->npp ??
            $request->NIP_KARYAWAN ??
            null;
    }

    private function getLoginRole(Request $request)
    {
        // 1. Try from token cache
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
        $user = $this->getLoginUser($request);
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
            foreach (['ROLE_KARYAWAN', 'role', 'ROLE', 'KODE_ROLE', 'JABATAN_FUNGSIONAL'] as $field) {
                $val = $user->{$field} ?? null;
                if (is_string($val) && trim($val) !== '') {
                    return strtolower(trim($val));
                }
            }
        }

        return '';
    }

    private function ensureGuru(Request $request)
    {
        $role = $this->getLoginRole($request);

        if (!in_array($role, ['g', 'guru'])) {
            abort(response()->json([
                'message' => 'Hanya guru yang boleh membuat, mengubah, atau menghapus peminjaman.',
                'role_terbaca' => $role
            ], 403));
        }
    }

    private function canSeeAllPeminjaman(Request $request): bool
    {
        $role = $this->getLoginRole($request);

        return in_array($role, [
            's',
            'koor sarpras',
            'koordinator sarpras',
            'koor.sarpras',
            'koor_sarpras',
            'koorsarpras',
            'a',
            'admin',
            'administrator',
            'sys',
            'super admin',
        ], true);
    }

    private function applyReadScope(Request $request, $query)
    {
        if ($this->canSeeAllPeminjaman($request)) {
            if ($request->filled('nip')) {
                $query->where('NIP_KARYAWAN', $request->nip);
            }

            return;
        }

        $nipLogin = $this->getLoginNip($request);

        if (!$nipLogin) {
            abort(response()->json([
                'message' => 'NIP user login tidak ditemukan.'
            ], 401));
        }

        $query->where('NIP_KARYAWAN', $nipLogin);
    }

    public function index(Request $request)
    {
        $query = TrPeminjamanInventaris::with([
            'karyawan',
            'validator',
            'detailPeminjaman.inventaris',
            'detailPeminjaman.ruang'
        ]);

        $this->applyReadScope($request, $query);

        if ($request->filled('search')) {
            $kw = $request->search;
            $query->where(function ($q) use ($kw) {
                $q->where('ID_TR_PEMINJAMAN_INV', 'like', "%{$kw}%")
                    ->orWhere('STATUS_PEMINJAMAN_INV', 'like', "%{$kw}%")
                    ->orWhere('NIP_KARYAWAN', 'like', "%{$kw}%")
                    ->orWhereHas('karyawan', function ($qk) use ($kw) {
                        $qk->where('NAMA_KARYAWAN', 'like', "%{$kw}%");
                    });
            });
        }

        if ($request->filled('status')) {
            $query->where('STATUS_PEMINJAMAN_INV', $request->status);
        }

        return response()->json(
            $query->orderByDesc('ID_TR_PEMINJAMAN_INV')->get()
        );
    }

    public function store(Request $request)
    {
        $this->ensureGuru($request);

        $nipLogin = $this->getLoginNip($request);

        if (!$nipLogin) {
            return response()->json([
                'message' => 'NIP user login tidak ditemukan.'
            ], 401);
        }

        if ($request->filled('NIP_KARYAWAN') && $request->NIP_KARYAWAN !== $nipLogin) {
            return response()->json([
                'message' => 'Guru hanya boleh membuat peminjaman untuk dirinya sendiri.'
            ], 403);
        }

        $request->merge([
            'NIP_KARYAWAN' => $nipLogin,
        ]);

        $request->validate([
            'NIP_KARYAWAN'              => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
            'TGL_MULAI_PINJAM'          => 'required|date|after_or_equal:now',
            'TGL_SELESAI_PINJAM'        => 'required|date|after_or_equal:TGL_MULAI_PINJAM',
            'KETERANGAN_PEMINJAMAN_INV' => 'required|string',
            'ID_RUANG'                  => 'nullable|integer',
            'ID_INVENTARIS'             => 'nullable|integer',
            'SURAT_PERMOHONAN'          => 'nullable|file|mimes:pdf|max:2048',
            'NIP_VALIDATOR_PEMINJAMAN'  => 'nullable|string|exists:mst_karyawan,NIP_KARYAWAN',
        ]);

        if (!$request->filled('ID_RUANG') && !$request->filled('ID_INVENTARIS')) {
            return response()->json([
                'message' => 'ID_RUANG atau ID_INVENTARIS wajib salah satu diisi.'
            ], 422);
        }

        if ($request->filled('ID_INVENTARIS')) {
            $sedangDipinjam = DtPeminjamanInventaris::where('ID_INVENTARIS', $request->ID_INVENTARIS)
                ->whereHas('headerPeminjaman', function ($q) {
                    $q->whereIn('STATUS_PEMINJAMAN_INV', ['DISETUJUI']);
                })
                ->exists();

            if ($sedangDipinjam) {
                return response()->json([
                    'message' => 'Inventaris ini sedang dipinjam dan belum tersedia.'
                ], 422);
            }
        }

        if ($request->filled('ID_RUANG')) {
            $ruangSedangDipinjam = DtPeminjamanInventaris::where('ID_RUANG', $request->ID_RUANG)
                ->whereHas('headerPeminjaman', function ($q) {
                    $q->where('STATUS_PEMINJAMAN_INV', 'DISETUJUI');
                })
                ->exists();

            if ($ruangSedangDipinjam) {
                return response()->json([
                    'message' => 'Ruangan ini sedang dipinjam dan belum tersedia.'
                ], 422);
            }
        }

        DB::beginTransaction();

        try {
            $suratPath = null;

            if ($request->hasFile('SURAT_PERMOHONAN')) {
                $suratPath = $request->file('SURAT_PERMOHONAN')->store('surat_peminjaman', 'public');
            }

            $nextId = ((int) DB::table('tr_peminjaman_inventaris')->lockForUpdate()->max('ID_TR_PEMINJAMAN_INV')) + 1;

            $header = TrPeminjamanInventaris::create([
                'ID_TR_PEMINJAMAN_INV'     => $nextId,
                'NIP_KARYAWAN'              => $nipLogin,
                'NIP_VALIDATOR_PEMINJAMAN'  => null,
                'TGL_MULAI_PINJAM'          => Carbon::parse($request->TGL_MULAI_PINJAM)->format('Y-m-d H:i:s'),
                'TGL_SELESAI_PINJAM'        => Carbon::parse($request->TGL_SELESAI_PINJAM)->format('Y-m-d H:i:s'),
                'STATUS_PEMINJAMAN_INV'     => 'PENDING',
                'KETERANGAN_PEMINJAMAN_INV' => $request->KETERANGAN_PEMINJAMAN_INV,
                'LINK_SURAT_PERMOHONAN'    => $suratPath,
            ]);

            $nextDetailId = ((int) DB::table('dt_peminjaman_inventaris')->lockForUpdate()->max('ID_DT_PINJAM_INV')) + 1;

            DtPeminjamanInventaris::create([
                'ID_DT_PINJAM_INV'     => $nextDetailId,
                'ID_TR_PEMINJAMAN_INV' => $header->ID_TR_PEMINJAMAN_INV,
                'ID_RUANG'             => $request->filled('ID_RUANG') ? $request->ID_RUANG : null,
                'ID_INVENTARIS'        => $request->filled('ID_INVENTARIS') ? $request->ID_INVENTARIS : null,
                'KONDISI_SEBELUM'      => null,
                'KONDISI_SESUDAH'      => null,
            ]);

            DB::commit();

            $header->load(['detailPeminjaman.inventaris', 'detailPeminjaman.ruang']);
            $detail = $header->detailPeminjaman->first();
            $namaBarang = $detail?->inventaris?->NAMA_INVENTARIS
                ?? $detail?->ruang?->NAMA_RUANG
                ?? 'item';
            $tglPinjam = \Carbon\Carbon::parse($header->TGL_MULAI_PINJAM)->format('d/m/Y');
            $tglKembali = \Carbon\Carbon::parse($header->TGL_SELESAI_PINJAM)->format('d/m/Y');

            $actor = $this->getActorLabel($request);
            $this->logActivity($request, 'Ajukan Peminjaman', $header->ID_TR_PEMINJAMAN_INV,
                "{$actor} mengajukan peminjaman {$namaBarang} dari {$tglPinjam} hingga {$tglKembali}");

            return response()->json([
                'message' => 'Peminjaman berhasil diajukan',
                'data' => $header->load(['detailPeminjaman'])
            ], 201);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal membuat peminjaman',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function show(Request $request, $id)
    {
        $query = TrPeminjamanInventaris::with([
            'karyawan',
            'validator',
            'detailPeminjaman',
            'detailPeminjaman.inventaris',
            'detailPeminjaman.ruang',
        ]);

        $this->applyReadScope($request, $query);

        $data = $query->findOrFail($id);

        return response()->json($data);
    }

    public function update(Request $request, $id)
    {
        $this->ensureGuru($request);

        $nipLogin = $this->getLoginNip($request);

        if (!$nipLogin) {
            return response()->json([
                'message' => 'NIP user login tidak ditemukan.'
            ], 401);
        }

        $data = TrPeminjamanInventaris::findOrFail($id);

        if ($data->NIP_KARYAWAN !== $nipLogin) {
            return response()->json([
                'message' => 'Guru hanya boleh mengubah peminjaman miliknya sendiri.'
            ], 403);
        }

        if (strtoupper($data->STATUS_PEMINJAMAN_INV) !== 'PENDING') {
            return response()->json([
                'message' => 'Peminjaman hanya bisa diubah jika masih berstatus PENDING.'
            ], 422);
        }

        $request->validate([
            'TGL_MULAI_PINJAM'          => 'sometimes|date|after_or_equal:now',
            'TGL_SELESAI_PINJAM'        => 'sometimes|date|after_or_equal:TGL_MULAI_PINJAM',
            'KETERANGAN_PEMINJAMAN_INV' => 'sometimes|string',
            'SURAT_PERMOHONAN'          => 'nullable|file|mimes:pdf|max:2048',
        ]);

        $update = $request->except([
            'SURAT_PERMOHONAN',
            'NIP_KARYAWAN',
            'STATUS_PEMINJAMAN_INV',
            'NIP_VALIDATOR_PEMINJAMAN',
        ]);

        if ($request->filled('TGL_MULAI_PINJAM')) {
            $update['TGL_MULAI_PINJAM'] = Carbon::parse($request->TGL_MULAI_PINJAM)->format('Y-m-d H:i:s');
        }

        if ($request->filled('TGL_SELESAI_PINJAM')) {
            $update['TGL_SELESAI_PINJAM'] = Carbon::parse($request->TGL_SELESAI_PINJAM)->format('Y-m-d H:i:s');
        }

        if ($request->hasFile('SURAT_PERMOHONAN')) {
            $path = $request->file('SURAT_PERMOHONAN')->store('surat_peminjaman', 'public');
            $update['LINK_SURAT_PERMOHONAN'] = $path;
        }

        $data->update($update);

        $data->load(['detailPeminjaman.inventaris', 'detailPeminjaman.ruang']);
        $detail = $data->detailPeminjaman->first();
        $namaBarang = $detail?->inventaris?->NAMA_INVENTARIS
            ?? $detail?->ruang?->NAMA_RUANG
            ?? 'item';

        $actor = $this->getActorLabel($request);
        $this->logActivity($request, 'Ubah Peminjaman', $data->ID_TR_PEMINJAMAN_INV,
            "{$actor} memperbarui data peminjaman {$namaBarang}");

        return response()->json([
            'message' => 'Peminjaman berhasil diupdate',
            'data' => $data
        ]);
    }

    public function destroy(Request $request, $id)
    {
        $this->ensureGuru($request);

        $nipLogin = $this->getLoginNip($request);

        if (!$nipLogin) {
            return response()->json([
                'message' => 'NIP user login tidak ditemukan.'
            ], 401);
        }

        DB::beginTransaction();

        try {
            $data = TrPeminjamanInventaris::findOrFail($id);

            if ($data->NIP_KARYAWAN !== $nipLogin) {
                return response()->json([
                    'message' => 'Guru hanya boleh menghapus peminjaman miliknya sendiri.'
                ], 403);
            }

            if (strtoupper($data->STATUS_PEMINJAMAN_INV) !== 'PENDING') {
                return response()->json([
                    'message' => 'Peminjaman hanya bisa dihapus jika masih berstatus PENDING.'
                ], 422);
            }

            DtPeminjamanInventaris::where('ID_TR_PEMINJAMAN_INV', $id)->delete();
            $data->delete();

            DB::commit();

            $actor = $this->getActorLabel($request);
            $this->logActivity($request, 'Batalkan Peminjaman', $id,
                "{$actor} membatalkan pengajuan peminjaman");

            return response()->json([
                'message' => 'Data peminjaman berhasil dihapus'
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal menghapus data peminjaman',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function konfirmasi(Request $request, $id)
    {
        $request->validate([
            'NIP_VALIDATOR_PEMINJAMAN' => 'required|string|exists:mst_karyawan,NIP_KARYAWAN',
            'STATUS_PEMINJAMAN_INV'    => 'required|in:DISETUJUI,DITOLAK',
        ]);

        DB::beginTransaction();

        try {
            $data = TrPeminjamanInventaris::with('detailPeminjaman')->findOrFail($id);

            if (strtoupper($data->STATUS_PEMINJAMAN_INV) !== 'PENDING') {
                return response()->json([
                    'message' => 'Hanya peminjaman berstatus PENDING yang bisa divalidasi.'
                ], 422);
            }

            $detail = $data->detailPeminjaman->first();

            if (!$detail) {
                return response()->json([
                    'message' => 'Detail peminjaman tidak ditemukan.'
                ], 404);
            }

            if ($request->STATUS_PEMINJAMAN_INV === 'DISETUJUI') {
                if (empty($data->TGL_MULAI_PINJAM) || empty($data->TGL_SELESAI_PINJAM)) {
                    $bentrok = false;
                } else {
                    $bentrok = DtPeminjamanInventaris::where('ID_TR_PEMINJAMAN_INV', '!=', $data->ID_TR_PEMINJAMAN_INV)
                        ->whereHas('headerPeminjaman', function ($q) use ($data) {
                            $q->where('STATUS_PEMINJAMAN_INV', 'DISETUJUI')
                                ->whereNotNull('TGL_MULAI_PINJAM')
                                ->whereNotNull('TGL_SELESAI_PINJAM')
                                ->where('TGL_MULAI_PINJAM', '<', $data->TGL_SELESAI_PINJAM)
                                ->where('TGL_SELESAI_PINJAM', '>', $data->TGL_MULAI_PINJAM);
                        })
                        ->where(function ($q) use ($detail) {
                            if (!empty($detail->ID_INVENTARIS)) {
                                $q->where('ID_INVENTARIS', $detail->ID_INVENTARIS);
                            }

                            if (!empty($detail->ID_RUANG)) {
                                $q->orWhere('ID_RUANG', $detail->ID_RUANG);
                            }
                        })
                        ->exists();
                }

                if ($bentrok) {
                    return response()->json([
                        'message' => 'Tidak bisa disetujui karena barang/ruangan sudah dipinjam pada tanggal tersebut.'
                    ], 422);
                }
            }

            if ($request->STATUS_PEMINJAMAN_INV === 'DISETUJUI' && $detail->ID_INVENTARIS) {
                $inventaris = MstInventaris::where('ID_INVENTARIS', $detail->ID_INVENTARIS)->first();

                if (!$inventaris) {
                    return response()->json([
                        'message' => 'Data inventaris tidak ditemukan.'
                    ], 404);
                }

                if (strtoupper($inventaris->STATUS_INV) === 'DIPINJAM') {
                    return response()->json([
                        'message' => 'Inventaris sedang dipinjam dan belum tersedia.'
                    ], 422);
                }

                $this->inventarisSync->updateStatus((int) $detail->ID_INVENTARIS, 'Dipinjam');
            }

            $data->update([
                'STATUS_PEMINJAMAN_INV'    => $request->STATUS_PEMINJAMAN_INV,
                'NIP_VALIDATOR_PEMINJAMAN' => $request->NIP_VALIDATOR_PEMINJAMAN,
            ]);

            DB::commit();

            $data->load(['karyawan', 'detailPeminjaman.inventaris', 'detailPeminjaman.ruang']);
            $namaGuru = $data->karyawan->NAMA_KARYAWAN ?? 'Guru';
            $detail = $data->detailPeminjaman->first();
            $namaBarang = $detail?->inventaris?->NAMA_INVENTARIS ?? $detail?->ruang?->NAMA_RUANG ?? 'item';
            $actor = $this->getActorLabel($request);
            $statusStr = strtolower($request->STATUS_PEMINJAMAN_INV) === 'disetujui' ? 'menyetujui' : 'menolak';

            $this->logActivity($request, 'Validasi Peminjaman', $data->ID_TR_PEMINJAMAN_INV, "{$actor} {$statusStr} peminjaman {$namaBarang} oleh {$namaGuru}");

            $pesan = $request->STATUS_PEMINJAMAN_INV === 'DISETUJUI'
                ? 'Peminjaman berhasil disetujui dan inventaris menjadi DIPINJAM.'
                : 'Peminjaman berhasil ditolak.';

            return response()->json([
                'message' => $pesan,
                'data' => $data->fresh([
                    'karyawan',
                    'validator',
                    'detailPeminjaman.inventaris',
                    'detailPeminjaman.ruang'
                ])
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal memvalidasi peminjaman.',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    public function downloadSurat($id)
    {
        $data = TrPeminjamanInventaris::findOrFail($id);

        if (!$data->LINK_SURAT_PERMOHONAN) {
            return response()->json([
                'message' => 'Surat permohonan tidak tersedia.'
            ], 404);
        }

        $relativePath = ltrim($data->LINK_SURAT_PERMOHONAN, '/');

        if (!Storage::disk('public')->exists($relativePath)) {
            return response()->json([
                'message' => 'File surat tidak ditemukan di storage.',
                'path' => $relativePath
            ], 404);
        }

        return Storage::disk('public')->download($relativePath);
    }

    public function beritaAcara($id)
    {
        $data = TrPeminjamanInventaris::with([
            'karyawan',
            'validator',
            'detailPeminjaman.inventaris',
            'detailPeminjaman.ruang'
        ])->findOrFail($id);

        if (strtoupper($data->STATUS_PEMINJAMAN_INV) !== 'SELESAI') {
            return response()->json([
                'message' => 'Berita acara hanya untuk peminjaman berstatus SELESAI.'
            ], 422);
        }

        return response()->json([
            'message'      => 'Berita acara berhasil dibuat',
            'berita_acara' => [
                'judul'            => 'BERITA ACARA PEMINJAMAN INVENTARIS',
                'nomor_peminjaman' => $data->ID_TR_PEMINJAMAN_INV,
                'peminjam'         => [
                    'nip'  => $data->karyawan?->NIP_KARYAWAN,
                    'nama' => $data->karyawan?->NAMA_KARYAWAN
                ],
                'validator'        => [
                    'nip'  => $data->validator?->NIP_KARYAWAN,
                    'nama' => $data->validator?->NAMA_KARYAWAN
                ],
                'periode'          => [
                    'tgl_mulai'   => $data->TGL_MULAI_PINJAM,
                    'tgl_selesai' => $data->TGL_SELESAI_PINJAM
                ],
                'keterangan'       => $data->KETERANGAN_PEMINJAMAN_INV,
                'daftar_barang'    => $data->detailPeminjaman->map(fn($dt) => [
                    'nama'            => $dt->inventaris?->NAMA_INVENTARIS ?? $dt->ruang?->NAMA_RUANG,
                    'kode'            => $dt->inventaris?->KODE_INVENTARIS ?? $dt->ruang?->ID_RUANG,
                    'ruang_asal'      => $dt->ruang?->NAMA_RUANG,
                    'kondisi_sebelum' => $dt->KONDISI_SEBELUM,
                    'kondisi_sesudah' => $dt->KONDISI_SESUDAH,
                ]),
                'dibuat_pada' => now()->toDateTimeString(),
            ],
        ]);
    }
}