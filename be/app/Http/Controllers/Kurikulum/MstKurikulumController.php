<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreMstKurikulumRequest;
use App\Http\Requests\Kurikulum\UpdateMstKurikulumRequest;
use App\Http\Requests\Kurikulum\ValidateMstKurikulumRequest;
use App\Http\Resources\Kurikulum\MstKurikulumResource;
use App\Models\Kurikulum\MstKurikulum;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\KurikulumExport;
use App\Models\Kurikulum\Karyawan;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;

// 200 Success
// 201 Created
// 400 Bad Request
// 404 Not Found

class MstKurikulumController extends Controller
{
    private function normalizeStatusKurikulum(?string $status): ?string
    {
        return match ($status) {
            'Tidak aktif' => 'Tidak Aktif',
            default => $status,
        };
    }

    private function currentRoleName(Request $request): string
    {
        $tokenRole = collect($request->user()?->currentAccessToken()?->abilities ?? [])
            ->first(fn($ability) => str_starts_with($ability, 'role_name:'));

        if ($tokenRole) {
            return str_replace('role_name:', '', $tokenRole);
        }

        $user = $request->user();

        if (!empty($user?->JABATAN_FUNGSIONAL)) {
            return (string) $user->JABATAN_FUNGSIONAL;
        }

        return (string) ($user?->role ?? '');
    }

    // Menampilkan Daftar Kurikulum
    public function index(Request $request)
    {
        // supaya ga ada yang iseng ?=per_page9999
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $mstKurikulum = MstKurikulum::withCount([
            'mapel as jumlah_mapel',
            'programKeahlian as jumlah_program_keahlian'
        ])->where('IS_DELETE', 0);

        // Sort by Status (Aktif/Non-aktif)
        if ($request->STATUS_KURIKULUM) {
            $mstKurikulum->where('STATUS_KURIKULUM', $this->normalizeStatusKurikulum($request->STATUS_KURIKULUM));
        }

        $mstKurikulum->orderBy('STATUS_KURIKULUM', 'asc')->orderBy('ID_KURIKULUM', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstKurikulum = $mstKurikulum->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Kurikulum berhasil diambil',
            'data' => MstKurikulumResource::collection($mstKurikulum->getCollection()),
            'meta' => [
                'page' => $mstKurikulum->currentPage(),
                'pages' => $mstKurikulum->lastPage(),
                'per_page' => $mstKurikulum->perPage(),
                'total' => $mstKurikulum->total(),
            ],
        ], 200);
    }

    // Menambah Kurikulum Baru
    public function store(StoreMstKurikulumRequest $request)
    {
        $validated = $request->validated();
        $validated['IS_DELETE'] = 0;
        unset($validated['STATUS_PENGAJUAN']);
        $validated['STATUS_KURIKULUM'] = $this->normalizeStatusKurikulum(
            $validated['STATUS_KURIKULUM'] ?? 'Menunggu Verifikasi'
        );

        $mstKurikulum = DB::transaction(function () use ($validated) {
            $validated['ID_KURIKULUM'] = $this->generateNextId();
            $mstKurikulum = MstKurikulum::create($validated);

            if ($validated['STATUS_KURIKULUM'] === 'Aktif') {
                MstKurikulum::where('IS_DELETE', 0)
                    ->where('ID_KURIKULUM', '!=', $mstKurikulum->ID_KURIKULUM)
                    ->update(['STATUS_KURIKULUM' => 'Tidak Aktif']);
            }

            return $mstKurikulum;
        });

        return response()->json([
            'message' => 'Data Kurikulum berhasil ditambahkan',
            'data' => new MstKurikulumResource($mstKurikulum),
        ], 201);
    }

    // Menampilkan Kurikulum Berdasarkan ID
    public function show(MstKurikulum $mstKurikulum) // show 1 kurikulum
    {
        if ($mstKurikulum->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data tidak ditemukan'
            ], 404);
        }

        $mstKurikulum->loadCount('mapel as jumlah_mapel', 'programKeahlian as jumlah_program_keahlian');

        return response()->json([
            'message' => 'Data Kurikulum berhasil diambil',
            'data' => new MstKurikulumResource($mstKurikulum),
        ], 200);
    }

    // Mengubah Data Kurikulum
    public function update(UpdateMstKurikulumRequest $request, MstKurikulum $mstKurikulum)
    {
        if ($mstKurikulum->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus'
            ], 400);
        }

        $validated = $request->validated();
        if (array_key_exists('STATUS_KURIKULUM', $validated)) {
            $validated['STATUS_KURIKULUM'] = $this->normalizeStatusKurikulum($validated['STATUS_KURIKULUM']);
        }

        DB::transaction(function () use ($validated, $mstKurikulum) {
            $mstKurikulum->update($validated);

            if (array_key_exists('STATUS_KURIKULUM', $validated) && $validated['STATUS_KURIKULUM'] === 'Aktif') {
                MstKurikulum::where('IS_DELETE', 0)
                    ->where('ID_KURIKULUM', '!=', $mstKurikulum->ID_KURIKULUM)
                    ->update(['STATUS_KURIKULUM' => 'Tidak Aktif']);
            }
        });

        $mstKurikulum->refresh()->loadCount('mapel as jumlah_mapel', 'programKeahlian as jumlah_program_keahlian');

        return response()->json([
            'message' => 'Data Kurikulum berhasil diupdate',
            'data' => new MstKurikulumResource($mstKurikulum)
        ], 200);
    }

    // Menghapus Kurikulum
    public function destroy(MstKurikulum $mstKurikulum) // soft delete
    {
        if ($mstKurikulum->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data Kurikulum sudah dihapus'
            ], 200);
        }

        $mstKurikulum->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Data Kurikulum berhasil dihapus'
        ], 200);
    }

    // Mencari Kurikulum
    public function search(Request $request)
    {
        $keyword = $request->keyword;
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $mstKurikulum = MstKurikulum::withCount([
            'mapel as jumlah_mapel',
            'programKeahlian as jumlah_program_keahlian'
        ])->where('IS_DELETE', 0)
            ->when($keyword, function ($query) use ($keyword) {
                $query->where('NAMA_KURIKULUM', 'like', '%' . $keyword . '%');
            });

        if ($request->STATUS_KURIKULUM) {
            $mstKurikulum->where('STATUS_KURIKULUM', $this->normalizeStatusKurikulum($request->STATUS_KURIKULUM));
        }

        $mstKurikulum->orderBy('STATUS_KURIKULUM', 'asc')->orderBy('ID_KURIKULUM', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstKurikulum = $mstKurikulum->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Kurikulum ditemukan',
            'data' => MstKurikulumResource::collection($mstKurikulum->getCollection()),
            'meta' => [
                'page' => $mstKurikulum->currentPage(),
                'pages' => $mstKurikulum->lastPage(),
                'per_page' => $mstKurikulum->perPage(),
                'total' => $mstKurikulum->total(),
            ],
        ], 200);
    }

    // Export kurikulum ke format Excel
    public function export(Request $request)
    {
        $validated = $request->validate([
            'ID_KURIKULUM' => 'nullable|integer|exists:mst_kurikulum,ID_KURIKULUM',
            'NAMA_KURIKULUM' => 'nullable|string|max:100',
            'STATUS_KURIKULUM' => 'nullable|in:Menunggu Verifikasi,Tidak Aktif,Aktif,Ditolak,Terverifikasi',
        ]);

        $idKurikulum = $validated['ID_KURIKULUM'] ?? null;
        $nama = $validated['NAMA_KURIKULUM'] ?? null;
        $status = $this->normalizeStatusKurikulum($validated['STATUS_KURIKULUM'] ?? null);

        $kurikulumName = $nama ?: 'semua_kurikulum';
        $statusName = $status ?: 'semua_status';
        $filename = "Struktur Kurikulum_{$kurikulumName}_{$statusName}_BOKPRI 2.xlsx";

        $kepalaSekolah = Karyawan::query()
            ->where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
            ->orderBy('NAMA_KARYAWAN')
            ->first();

        $kepalaSekolahName = $kepalaSekolah?->NAMA_LENGKAP_GELAR
            ?? $kepalaSekolah?->NAMA_KARYAWAN
            ?? 'Kepala Sekolah';
        $nipKepalaSekolah = $kepalaSekolah?->NIP_KARYAWAN ?? '-';
        Carbon::setLocale('id');
        $waktuCetak = Carbon::now('Asia/Jakarta')->format('d-m-Y H:i:s');
        $tanggalCetak = Carbon::now('Asia/Jakarta')->translatedFormat('d F Y');

        $qrCodeContent = "Ditandatangani secara digital oleh:\nNama: {$kepalaSekolahName}\nNIP: {$nipKepalaSekolah}\nJabatan: Kepala Sekolah\nWaktu Cetak: {$waktuCetak}";

        // Generate QR code locally (no internet required)
        $tempQrFile = tempnam(sys_get_temp_dir(), 'qr_') . '.png';

        try {
            $qr = new \Endroid\QrCode\QrCode($qrCodeContent);
            $writer = new \Endroid\QrCode\Writer\PngWriter();
            $res = $writer->write($qr);
            $res->saveToFile($tempQrFile);
        } catch (\Exception $e) {
            $tempQrFile = null;
        }

        return Excel::download(new KurikulumExport(
            $idKurikulum,
            $status,
            $tempQrFile,
            $kepalaSekolahName,
            $nipKepalaSekolah,
            $tanggalCetak
        ), $filename);
    }

    public function validateKurikulum(ValidateMstKurikulumRequest $request, MstKurikulum $mstKurikulum)
    {
        if (! str_contains(strtolower($this->currentRoleName($request)), 'kepala sekolah')) {
            return response()->json([
                'message' => 'Hanya kepala sekolah yang dapat memverifikasi kurikulum.',
            ], 403);
        }

        if ($mstKurikulum->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data Kurikulum sudah dihapus',
            ], 400);
        }

        $statusKurikulum = $this->normalizeStatusKurikulum(
            $request->input('STATUS_KURIKULUM', 'Terverifikasi')
        );

        if ($mstKurikulum->STATUS_KURIKULUM === $statusKurikulum) {
            return response()->json([
                'message' => "Kurikulum sudah berstatus {$statusKurikulum} sebelumnya!",
                'data'    => $mstKurikulum,
            ], 400);
        }

        $mstKurikulum->update([
            'STATUS_KURIKULUM' => $statusKurikulum,
        ]);

        return response()->json([
            'message' => $statusKurikulum === 'Ditolak'
                ? 'Kurikulum berhasil ditolak'
                : 'Kurikulum berhasil diverifikasi',
            'data'    => new MstKurikulumResource($mstKurikulum->refresh()->loadCount('mapel as jumlah_mapel', 'programKeahlian as jumlah_program_keahlian')),
        ], 200);
    }

    private function generateNextId(): int
    {
        return ((int) (MstKurikulum::max('ID_KURIKULUM') ?? 0)) + 1;
    }
}
