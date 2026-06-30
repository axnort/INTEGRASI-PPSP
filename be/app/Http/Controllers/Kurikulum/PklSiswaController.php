<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StorePklSiswaRequest;
use App\Http\Requests\Kurikulum\UpdatePklSiswaRequest;
use App\Http\Resources\Kurikulum\PklSiswaResource;
use App\Exports\FormatPenilaianPklSiswa;
use App\Exports\LaporanTerverifikasiPKLExport;
use App\Exports\LaporanPenempatanPdf;
use App\Models\Kurikulum\MitraPkl;
use App\Models\Kurikulum\Karyawan;
use App\Models\Siswa;
use App\Models\Kurikulum\PklSiswa;
use App\Models\Kurikulum\RefProgramKeahlian;
use App\Models\Kurikulum\RefTa;
use App\Services\AutoIncrementManual;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Facades\Excel;

class PklSiswaController extends Controller
{
    private const STATUS_PKL_SISWA = [
        'Pengajuan',
        'Aktif',
        'Ditolak',
        'Dibatalkan',
        'Pengumpulan Laporan',
        'Laporan Terverifikasi',
        'Laporan Menunggu Validasi',
        'Laporan Menunggu Verifikasi',
        'Laporan Direvisi',
    ];

    private const PKL_RELATIONS = [
        'siswa',
        'siswa.programKeahlian',
        'karyawan',
        'mitra_pkl',
        'tahunAjaran',
        'koleksiLaporan',
    ];

    private function getAuthenticatedStudentId(Request $request)
    {
        $user = $request->user();

        return $user?->ID_SISWA_TETAP
            ?? $user?->id
            ?? null;
    }

    private function getActive()
    {
        return RefTa::where('IS_CURRENT', 1)
            ->orderByDesc('KODE_TA')
            ->first();
    }

    private function getStudentActiveSubmission(Request $request)
    {
        $studentId = $this->getAuthenticatedStudentId($request);

        if (!$studentId) {
            return null;
        }

        $activeTa = $this->getActive();

        $query = PklSiswa::with(array_merge(self::PKL_RELATIONS, ['koleksiLaporan']))
            ->where('ID_SISWA_TETAP', $studentId);

        if ($activeTa) {
            $query->where('KODE_TA', $activeTa->KODE_TA);
        }

        return $query->orderByDesc('ID_PKL_SISWA')->first();
    }

    private function ensureStudentOwnsPKL(Request $request, PklSiswa $PklSiswa)
    {
        $studentId = $this->getAuthenticatedStudentId($request);

        if (!$studentId) {
            return response()->json([
                'message' => 'Identitas siswa tidak ditemukan',
            ], 401);
        }

        if ((string) $PklSiswa->ID_SISWA_TETAP !== (string) $studentId) {
            return response()->json([
                'message' => 'Anda tidak dapat mengakses data PKL ini',
            ], 403);
        }

        return null;
    }

    private function normalizeStatusFilter($statusFilter): array
    {
        $statuses = is_array($statusFilter) ? $statusFilter : explode(',', (string) $statusFilter);

        return array_values(array_filter(array_map('trim', $statuses)));
    }

    private function applyProgramKeahlianFilter($query, Request $request)
    {
        if (!$request->filled('ID_PROG_KEAHLIAN')) {
            return $query;
        }

        return $query->whereHas('siswa.programKeahlian', function ($q) use ($request) {
            $q->where('ID_PROG_KEAHLIAN', $request->ID_PROG_KEAHLIAN);
        });
    }

    private function applyMitraFilter($query, Request $request)
    {
        if (!$request->filled('ID_MITRA_PKL')) {
            return $query;
        }

        return $query->where('ID_MITRA_PKL', $request->ID_MITRA_PKL);
    }

    private function applyTahunAjaranFilter($query, Request $request)
    {
        if ($request->filled('KODE_TA')) {
            return $query->where('KODE_TA', $request->KODE_TA);
        }

        if ($request->boolean('IS_CURRENT')) {
            $activeTa = $this->getActive();

            if ($activeTa) {
                return $query->where('KODE_TA', $activeTa->KODE_TA);
            }
        }

        return $query;
    }

    private function validateGuruPembimbing(?string $nip)
    {
        if (!$nip) {
            return null;
        }

        $isGuruPembimbing = Karyawan::where('NIP_KARYAWAN', $nip)
            ->aktif()
            ->whereHas('jabatanStr', function ($query) {
                $query->where('DESKRIPSI_JABATAN', 'Guru Pembimbing');
            })
            ->exists();

        if (!$isGuruPembimbing) {
            return response()->json([
                'message' => 'Karyawan yang dipilih bukan Guru Pembimbing',
            ], 422);
        }

        return null;
    }

    private function validateMitraAktif(int $idMitra)
    {
        $mitra = MitraPkl::where('ID_MITRA_PKL', $idMitra)
            ->whereIn('STATUS_MITRA_PKL', ['Aktif', 'Terverifikasi'])
            ->first();

        if (!$mitra) {
            return response()->json([
                'message' => 'Mitra PKL yang dipilih tidak aktif atau tidak tersedia',
            ], 422);
        }

        return null;
    }

    private function decrementMitraKuota(int $idMitra): ?\Illuminate\Http\JsonResponse
    {
        $mitra = MitraPkl::where('ID_MITRA_PKL', $idMitra)->first();

        if (!$mitra) {
            return response()->json([
                'message' => 'Mitra PKL tidak ditemukan',
            ], 404);
        }

        if ($mitra->KUOTA_PKL !== null && $mitra->KUOTA_PKL <= 0) {
            return response()->json([
                'message' => 'Kuota mitra PKL sudah penuh',
            ], 422);
        }

        if ($mitra->KUOTA_PKL !== null) {
            $mitra->decrement('KUOTA_PKL');
        }

        return null;
    }

    private function incrementMitraKuota(int $idMitra): void
    {
        $mitra = MitraPkl::where('ID_MITRA_PKL', $idMitra)->first();

        if ($mitra && $mitra->KUOTA_PKL !== null) {
            $mitra->increment('KUOTA_PKL');
        }
    }

    private function syncPengumpulanLaporanStatus(): void
    {
        PklSiswa::where('STATUS_PKL_SISWA', 'Aktif')
            ->whereNotNull('TGL_SELESAI_PKL_SISWA')
            ->whereDate('TGL_SELESAI_PKL_SISWA', '<=', Carbon::now('Asia/Jakarta')->toDateString())
            ->update(['STATUS_PKL_SISWA' => 'Pengumpulan Laporan']);
    }

    private function resolveStatusAfterDateCheck(PklSiswa $PklSiswa, string $status): string
    {
        if ($status !== 'Aktif' || !$PklSiswa->TGL_SELESAI_PKL_SISWA) {
            return $status;
        }

        $endDate = Carbon::parse($PklSiswa->TGL_SELESAI_PKL_SISWA, 'Asia/Jakarta')->startOfDay();
        $today = Carbon::now('Asia/Jakarta')->startOfDay();

        return $endDate->lessThanOrEqualTo($today) ? 'Pengumpulan Laporan' : $status;
    }


    public function index(Request $request)
    {
        $this->syncPengumpulanLaporanStatus();

        $allowedPerPage = [10, 25, 50, 100, 9999];
        $perPage = $request->integer('per_page', 10);

        $PklSiswa = PklSiswa::with(self::PKL_RELATIONS);

        if ($request->filled('STATUS_PKL_SISWA')) {
            $statuses = $this->normalizeStatusFilter($request->STATUS_PKL_SISWA);
            $PklSiswa->whereIn('STATUS_PKL_SISWA', $statuses);
        }

        $this->applyTahunAjaranFilter($PklSiswa, $request);
        $this->applyProgramKeahlianFilter($PklSiswa, $request);
        $this->applyMitraFilter($PklSiswa, $request);

        if ($request->boolean('by_guru')) {
            $PklSiswa->where('NIP_KARYAWAN', Auth::user()?->NIP_KARYAWAN);
        }

        $PklSiswa->orderBy('STATUS_PKL_SISWA', 'asc')
            ->orderByDesc('ID_PKL_SISWA');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $PklSiswa = $PklSiswa->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Nilai PKL berhasil diambil',
            'data' => PklSiswaResource::collection($PklSiswa->items()),
            'meta' => [
                'page' => $PklSiswa->currentPage(),
                'pages' => $PklSiswa->lastPage(),
                'per_page' => $PklSiswa->perPage(),
                'total' => $PklSiswa->total(),
            ],
        ], 200);
    }

    public function formOptions()
    {
        $activeTa = $this->getActive();

        $siswa = Siswa::where('IS_DELETE', 0)
            ->when($activeTa, function ($query) use ($activeTa) {
                $query->whereNotIn('ID_SISWA_TETAP', function ($subQuery) use ($activeTa) {
                    $subQuery->select('ID_SISWA_TETAP')
                        ->from('pkl_siswa')
                        ->where('KODE_TA', $activeTa->KODE_TA)
                        ->whereIn('STATUS_PKL_SISWA', ['Aktif', 'Pengajuan', 'Pengumpulan Laporan', 'Laporan Menunggu Validasi', 'Laporan Menunggu Verifikasi', 'Laporan Terverifikasi', 'Laporan Direvisi']);
                });
            })
            ->orderBy('NAMA_SISWA_TETAP', 'asc')
            ->get();

        $mitra = MitraPkl::whereIn('STATUS_MITRA_PKL', ['Aktif', 'Terverifikasi'])
            ->orderBy('NAMA_MITRA_PKL', 'asc')
            ->get();

        $tahunAjaran = RefTa::orderByDesc('KODE_TA')->get();

        $today = now()->toDateString();
        $karyawan = Karyawan::aktif()
            ->whereHas('jabatanStr', function ($query) use ($today) {
                $query->where('DESKRIPSI_JABATAN', 'Guru Pembimbing')
                    ->where('ref_jabatan_str.IS_VALID_JABATAN', true)
                    ->where('tr_jabatan.TGL_MULAI_JABATAN', '<=', $today)
                    ->where('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $today);
            })
            ->orderBy('NAMA_KARYAWAN', 'asc')
            ->get();

        return response()->json([
            'message' => 'Data pilihan tambah PKL siswa berhasil diambil',
            'data' => [
                'siswa' => $siswa,
                'mitra' => $mitra,
                'tahun_ajaran' => $tahunAjaran,
                'tahun_ajaran_aktif' => $activeTa,
                'karyawan' => $karyawan,
            ],
        ], 200);
    }

    public function programOptions()
    {
        $programKeahlian = RefProgramKeahlian::orderBy('NAMA_PROG_KEAHLIAN', 'asc')->get();

        return response()->json([
            'message' => 'Data pilihan program keahlian berhasil diambil',
            'data' => $programKeahlian,
        ], 200);
    }

    public function exportLaporanTerverifikasi(Request $request)
    {
        $filters = $request->only([
            'keyword',
            'ID_PROG_KEAHLIAN',
            'KODE_TA',
            'sort_nilai',
        ]);

        if ($request->boolean('IS_CURRENT')) {
            $filters['IS_CURRENT'] = true;
        }

        if ($request->boolean('by_guru')) {
            $filters['NIP_KARYAWAN'] = Auth::user()?->NIP_KARYAWAN;
        }

        return Excel::download(
            new LaporanTerverifikasiPKLExport($filters),
            'laporan-pkl-terverifikasi.xlsx'
        );
    }

    public function exportFormatPenilaian()
    {
        return Excel::download(
            new FormatPenilaianPklSiswa(),
            'format-penilaian-pkl-siswa.xlsx'
        );  
    }

    public function exportMyLaporan(Request $request)
    {
        $user = Auth::user();
        if (!$user || !isset($user->ID_SISWA_TETAP)) {
            return response()->json(['message' => 'Unauthorized access'], 403);
        }

        return Excel::download(
            new LaporanTerverifikasiPKLExport([
                'ID_SISWA_TETAP' => $user->ID_SISWA_TETAP,
            ]),
            'nilai-pkl-saya.xlsx'
        );
    }

    public function mySubmission(Request $request)
    {
        $this->syncPengumpulanLaporanStatus();

        $studentId = $this->getAuthenticatedStudentId($request);

        if (!$studentId) {
            return response()->json([
                'message' => 'Identitas siswa tidak ditemukan',
            ], 401);
        }

        $PklSiswa = $this->getStudentActiveSubmission($request);

        return response()->json([
            'message' => $PklSiswa
                ? 'Data PKL siswa berhasil diambil'
                : 'Data PKL siswa belum tersedia',
            'data' => $PklSiswa ? new PklSiswaResource($PklSiswa) : null,
        ], 200);
    }

    public function submitLaporanBySiswa(Request $request)
    {
        $validated = $request->validate([
            'JUDUL_LAPORAN_PKL' => 'required|string|max:255',
            'LINK_LAPORAN_PKL' => 'required|string|max:255',
        ]);

        $studentId = $this->getAuthenticatedStudentId($request);

        if (!$studentId) {
            return response()->json([
                'message' => 'Identitas siswa tidak ditemukan',
            ], 401);
        }

        $PklSiswa = $this->getStudentActiveSubmission($request);

        if (!$PklSiswa) {
            return response()->json([
                'message' => 'Data PKL siswa pada tahun ajaran aktif belum tersedia',
            ], 404);
        }

        if (!in_array($PklSiswa->STATUS_PKL_SISWA, ['Aktif', 'Pengumpulan Laporan'], true)) {
            return response()->json([
                'message' => 'Laporan PKL hanya dapat dikumpulkan saat status PKL siswa sudah Aktif atau Pengumpulan Laporan',
                'data' => new PklSiswaResource($PklSiswa),
            ], 422);
        }

        $PklSiswa->update([
            'JUDUL_LAPORAN_PKL' => $validated['JUDUL_LAPORAN_PKL'] ?? $PklSiswa->JUDUL_LAPORAN_PKL,
            'LINK_LAPORAN_PKL' => $validated['LINK_LAPORAN_PKL'],
            'STATUS_PKL_SISWA' => 'Laporan Menunggu Validasi',
        ]);

        $PklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Laporan PKL berhasil dikirim',
            'data' => new PklSiswaResource($PklSiswa),
        ], 200);
    }

    public function updateLaporanBySiswa(Request $request, PklSiswa $pklSiswa)
    {
        $ownershipCheck = $this->ensureStudentOwnsPKL($request, $pklSiswa);
        if ($ownershipCheck) {
            return $ownershipCheck;
        }

        if (!in_array($pklSiswa->STATUS_PKL_SISWA, ['Laporan Menunggu Validasi', 'Laporan Direvisi'], true)) {
            return response()->json([
                'message' => 'Laporan PKL hanya dapat diubah saat status masih Laporan Menunggu Validasi atau Laporan Direvisi',
            ], 400);
        }

        $validated = $request->validate([
            'JUDUL_LAPORAN_PKL' => 'required|string|max:255',
            'LINK_LAPORAN_PKL' => 'required|string|max:255',
        ]);

        $updateData = [
            'JUDUL_LAPORAN_PKL' => $validated['JUDUL_LAPORAN_PKL'] ?? $pklSiswa->JUDUL_LAPORAN_PKL,
            'LINK_LAPORAN_PKL' => $validated['LINK_LAPORAN_PKL'],
        ];

        if ($pklSiswa->STATUS_PKL_SISWA === 'Laporan Direvisi') {
            $updateData['STATUS_PKL_SISWA'] = 'Laporan Menunggu Validasi';
        }

        $pklSiswa->update($updateData);
        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Laporan PKL berhasil diupdate',
            'data' => new PklSiswaResource($pklSiswa),
        ], 200);
    }

    public function submitBySiswa(Request $request)
    {
        $validated = $request->validate([
            'ID_MITRA_PKL' => 'required|integer|exists:mitra_pkl,ID_MITRA_PKL',
            'LINK_GAMBAR_MAP' => 'required|string|max:255',
            'TGL_MULAI_PKL_SISWA' => 'required|date',
            'TGL_SELESAI_PKL_SISWA' => 'required|date|after_or_equal:TGL_MULAI_PKL_SISWA',
            'JARAK_KE_MITRA' => 'required|numeric',
        ]);

        $studentId = $this->getAuthenticatedStudentId($request);

        if (!$studentId) {
            return response()->json([
                'message' => 'Identitas siswa tidak ditemukan',
            ], 401);
        }

        $activeTa = $this->getActive();

        if (!$activeTa) {
            return response()->json([
                'message' => 'Belum ada tahun ajaran aktif',
            ], 422);
        }

        $mitraCheck = $this->validateMitraAktif((int) $validated['ID_MITRA_PKL']);
        if ($mitraCheck) {
            return $mitraCheck;
        }

        $existingSubmission = PklSiswa::where('ID_SISWA_TETAP', $studentId)
            ->where('KODE_TA', $activeTa->KODE_TA)
            ->first();

        if ($existingSubmission) {
            if ($existingSubmission->STATUS_PKL_SISWA === 'Ditolak' || $existingSubmission->STATUS_PKL_SISWA === 'Dibatalkan') {
                $existingSubmission->update([
                    'ID_MITRA_PKL' => $validated['ID_MITRA_PKL'],
                    'STATUS_PKL_SISWA' => 'Pengajuan',
                    'LINK_GAMBAR_MAP' => $validated['LINK_GAMBAR_MAP'] ?? null,
                    'TGL_MULAI_PKL_SISWA' => $validated['TGL_MULAI_PKL_SISWA'],
                    'JARAK_KE_MITRA' => $validated['JARAK_KE_MITRA'] ?? null,
                    'TGL_SELESAI_PKL_SISWA' => $validated['TGL_SELESAI_PKL_SISWA'],
                ]);
                $existingSubmission->load(self::PKL_RELATIONS);

                return response()->json([
                    'message' => 'Pendaftaran PKL siswa berhasil diajukan kembali',
                    'data' => new PklSiswaResource($existingSubmission),
                ], 200);
            }

            return response()->json([
                'message' => $existingSubmission->STATUS_PKL_SISWA === 'Pengajuan'
                    ? 'Data PKL untuk tahun ajaran aktif sudah ada. Gunakan update untuk mengubah data.'
                    : 'Anda sudah mendaftarkan PKL pada tahun ajaran aktif ini',
                'data' => new PklSiswaResource($existingSubmission),
            ], 422);
        }

        $PklSiswa = new PklSiswa([
            'KODE_TA' => $activeTa->KODE_TA,
            'ID_SISWA_TETAP' => $studentId,
            'ID_MITRA_PKL' => $validated['ID_MITRA_PKL'],
            'STATUS_PKL_SISWA' => 'Pengajuan',
            'LINK_GAMBAR_MAP' => $validated['LINK_GAMBAR_MAP'] ?? null,
            'TGL_MULAI_PKL_SISWA' => $validated['TGL_MULAI_PKL_SISWA'],
            'TGL_SELESAI_PKL_SISWA' => $validated['TGL_SELESAI_PKL_SISWA'],
            'JARAK_KE_MITRA' => $validated['JARAK_KE_MITRA'] ?? null,
        ]);
        $PklSiswa->ID_PKL_SISWA = AutoIncrementManual::generateId('pkl_siswa', 'ID_PKL_SISWA');
        $PklSiswa->save();

        $PklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Pendaftaran PKL siswa berhasil dikirim',
            'data' => new PklSiswaResource($PklSiswa),
        ], 201);
    }

    public function updateBySiswa(Request $request, PklSiswa $pklSiswa)
    {
        $ownershipCheck = $this->ensureStudentOwnsPKL($request, $pklSiswa);
        if ($ownershipCheck) {
            return $ownershipCheck;
        }

        if ($pklSiswa->STATUS_PKL_SISWA !== 'Pengajuan') {
            return response()->json([
                'message' => 'Data PKL siswa hanya dapat diubah saat status masih Pengajuan',
            ], 400);
        }

        $validated = $request->validate([
            'ID_MITRA_PKL' => 'sometimes|integer|exists:mitra_pkl,ID_MITRA_PKL',
            'LINK_GAMBAR_MAP' => 'required|string|max:255',
            'TGL_MULAI_PKL_SISWA' => 'required|date',
            'TGL_SELESAI_PKL_SISWA' => 'required|date|after_or_equal:TGL_MULAI_PKL_SISWA',
            'JARAK_KE_MITRA' => 'required|numeric',
        ]);

        if (array_key_exists('ID_MITRA_PKL', $validated)) {
            $mitraCheck = $this->validateMitraAktif((int) $validated['ID_MITRA_PKL']);
            if ($mitraCheck) {
                return $mitraCheck;
            }
        }

        $pklSiswa->update($validated);
        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Data PKL siswa berhasil diupdate',
            'data' => new PklSiswaResource($pklSiswa),
        ], 200);
    }

    public function destroyBySiswa(Request $request, PklSiswa $pklSiswa)
    {
        $ownershipCheck = $this->ensureStudentOwnsPKL($request, $pklSiswa);
        if ($ownershipCheck) {
            return $ownershipCheck;
        }

        if ($pklSiswa->STATUS_PKL_SISWA !== 'Pengajuan') {
            return response()->json([
                'message' => 'Data PKL siswa hanya dapat dihapus saat status masih Pengajuan',
            ], 400);
        }

        $pklSiswa->update([
            'STATUS_PKL_SISWA' => 'Dibatalkan',
        ]);

        return response()->json([
            'message' => 'Pendaftaran PKL berhasil dibatalkan',
        ], 200);
    }

    public function store(StorePklSiswaRequest $request)
    {
        $validated = $request->validated();

        if (empty($validated['KODE_TA'])) {
            $activeTa = $this->getActive();

            if (!$activeTa) {
                return response()->json([
                    'message' => 'KODE_TA wajib diisi karena belum ada tahun ajaran aktif',
                ], 422);
            }

            $validated['KODE_TA'] = $activeTa->KODE_TA;
        }

        $validated['ID_PKL_SISWA'] = AutoIncrementManual::generateId('pkl_siswa', 'ID_PKL_SISWA');

        if (!empty($validated['ID_SISWA_TETAP']) && !empty($validated['KODE_TA'])) {
            $alreadyExists = PklSiswa::where('ID_SISWA_TETAP', $validated['ID_SISWA_TETAP'])
                ->where('KODE_TA', $validated['KODE_TA'])
                ->exists();

            if ($alreadyExists) {
                return response()->json([
                    'message' => 'Siswa sudah terdaftar pada tahun ajaran ini',
                ], 422);
            }
        }

        if (!empty($validated['ID_MITRA_PKL'])) {
            $mitraCheck = $this->validateMitraAktif((int) $validated['ID_MITRA_PKL']);
            if ($mitraCheck) {
                return $mitraCheck;
            }
        }

        $guruCheck = $this->validateGuruPembimbing($validated['NIP_KARYAWAN'] ?? null);
        if ($guruCheck) {
            return $guruCheck;
        }

        $PklSiswa = new PklSiswa($validated);
        $PklSiswa->ID_PKL_SISWA = $validated['ID_PKL_SISWA'];
        $PklSiswa->save();

        if (in_array($validated['STATUS_PKL_SISWA'], ['Aktif', 'Pengumpulan Laporan'], true)) {
            $kuotaCheck = $this->decrementMitraKuota((int) $validated['ID_MITRA_PKL']);
            if ($kuotaCheck) {
                $PklSiswa->delete();
                return $kuotaCheck;
            }
        }

        $PklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Data PKL Siswa berhasil ditambahkan',
            'data' => new PklSiswaResource($PklSiswa),
        ], 201);
    }

    public function show(PklSiswa $pklSiswa)
    {
        $this->syncPengumpulanLaporanStatus();
        $pklSiswa->refresh();
        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Data PKL Siswa berhasil diambil',
            'data' => new PklSiswaResource($pklSiswa),
        ], 200);
    }

    public function update(UpdatePklSiswaRequest $request, PklSiswa $pklSiswa)
    {
        $validated = $request->validated();

        if (
            (array_key_exists('ID_SISWA_TETAP', $validated) || array_key_exists('KODE_TA', $validated))
            && !empty($validated['ID_SISWA_TETAP'] ?? $pklSiswa->ID_SISWA_TETAP)
            && !empty($validated['KODE_TA'] ?? $pklSiswa->KODE_TA)
        ) {
            $alreadyExists = PklSiswa::where('ID_SISWA_TETAP', $validated['ID_SISWA_TETAP'] ?? $pklSiswa->ID_SISWA_TETAP)
                ->where('KODE_TA', $validated['KODE_TA'] ?? $pklSiswa->KODE_TA)
                ->where('ID_PKL_SISWA', '!=', $pklSiswa->ID_PKL_SISWA)
                ->exists();

            if ($alreadyExists) {
                return response()->json([
                    'message' => 'Siswa sudah terdaftar pada tahun ajaran ini',
                ], 422);
            }
        }

        if (!empty($validated['ID_MITRA_PKL'])) {
            $mitraCheck = $this->validateMitraAktif((int) $validated['ID_MITRA_PKL']);
            if ($mitraCheck) {
                return $mitraCheck;
            }
        }

        if (array_key_exists('NIP_KARYAWAN', $validated)) {
            $guruCheck = $this->validateGuruPembimbing($validated['NIP_KARYAWAN'] ?? null);
            if ($guruCheck) {
                return $guruCheck;
            }
        }

        $pklSiswa->update($validated);
        $pklSiswa->refresh();
        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Data PKL Siswa berhasil diupdate',
            'data' => new PklSiswaResource($pklSiswa),
        ], 200);
    }

    public function resetNilai(Request $request, PklSiswa $pklSiswa)
    {
        $pklSiswa->update(['NILAI_PKL' => 0]);
        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Data Nilai PKL Siswa berhasil direset',
            'data' => new PklSiswaResource($pklSiswa),
        ], 200);
    }

    public function verify(PklSiswa $pklSiswa, Request $request)
    {
        $validated = $request->validate([
            'STATUS_PKL_SISWA' => ['required', Rule::in(self::STATUS_PKL_SISWA)],
        ]);

        $pklSiswa->update([
            'STATUS_PKL_SISWA' => $validated['STATUS_PKL_SISWA'],
        ]);
        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Berhasil diverifikasi',
            'data' => new PklSiswaResource($pklSiswa),
        ]);
    }

    public function validasi(Request $request, PklSiswa $pklSiswa)
    {
        $validated = $request->validate([
            'STATUS_PKL_SISWA' => 'required|in:Laporan Menunggu Verifikasi,Laporan Direvisi,Menunggu Verifikasi,Direvisi',
        ]);

        $pklSiswa->update([
            'STATUS_PKL_SISWA' => $validated['STATUS_PKL_SISWA'],
        ]);
        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Status berhasil diperbarui',
            'data' => new PklSiswaResource($pklSiswa),
        ], 200);
    }

    public function assignPlot(PklSiswa $pklSiswa, Request $request)
    {
        $validated = $request->validate([
            'NIP_KARYAWAN' => 'nullable|string|max:20|exists:mst_karyawan,NIP_KARYAWAN',
            'STATUS_PKL_SISWA' => ['required', Rule::in(self::STATUS_PKL_SISWA)],
            'TGL_MULAI_PKL_SISWA' => 'nullable|date',
            'TGL_SELESAI_PKL_SISWA' => 'nullable|date|after_or_equal:TGL_MULAI_PKL_SISWA',
            'JARAK_KE_MITRA' => 'nullable|numeric',
        ]);

        if (array_key_exists('NIP_KARYAWAN', $validated)) {
            $guruCheck = $this->validateGuruPembimbing($validated['NIP_KARYAWAN'] ?? null);
            if ($guruCheck) {
                return $guruCheck;
            }
        }

        $oldStatus = $pklSiswa->STATUS_PKL_SISWA;

        $validated['STATUS_PKL_SISWA'] = $this->resolveStatusAfterDateCheck(
            $pklSiswa,
            $validated['STATUS_PKL_SISWA']
        );

        $newStatus = $validated['STATUS_PKL_SISWA'];
        $isBecomingActive = in_array($newStatus, ['Aktif', 'Pengumpulan Laporan'], true)
            && !in_array($oldStatus, ['Aktif', 'Pengumpulan Laporan', 'Laporan Menunggu Validasi', 'Laporan Menunggu Verifikasi', 'Laporan Direvisi', 'Laporan Terverifikasi'], true);

        if ($isBecomingActive) {
            $kuotaCheck = $this->decrementMitraKuota((int) $pklSiswa->ID_MITRA_PKL);
            if ($kuotaCheck) {
                return $kuotaCheck;
            }
        }

        $isBeingCancelled = in_array($newStatus, ['Ditolak', 'Dibatalkan'], true)
            && in_array($oldStatus, ['Aktif', 'Pengumpulan Laporan', 'Laporan Menunggu Validasi', 'Laporan Menunggu Verifikasi', 'Laporan Direvisi', 'Laporan Terverifikasi'], true);

        if ($isBeingCancelled) {
            $this->incrementMitraKuota((int) $pklSiswa->ID_MITRA_PKL);
        }

        DB::table('pkl_siswa')
            ->where('ID_PKL_SISWA', $pklSiswa->ID_PKL_SISWA)
            ->update($validated);

        $pklSiswa->refresh();
        $this->syncPengumpulanLaporanStatus();
        $pklSiswa->refresh();
        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Status PKL Siswa berhasil diperbarui',
            'data' => new PklSiswaResource($pklSiswa),
        ]);
    }

    public function search(Request $request)
    {
        $this->syncPengumpulanLaporanStatus();

        $keyword = trim((string) $request->keyword);

        $PklSiswa = PklSiswa::with(self::PKL_RELATIONS)
            ->when($keyword !== '', function ($query) use ($keyword) {
                $query->where(function ($q) use ($keyword) {
                    $q->where('NIP_KARYAWAN', 'like', "%{$keyword}%")
                        ->orWhereHas('siswa', function ($siswaQuery) use ($keyword) {
                            $siswaQuery->where('NAMA_SISWA_TETAP', 'like', "%{$keyword}%")
                                ->orWhere('NISN_SISWA', 'like', "%{$keyword}%");
                        })
                        ->orWhereHas('karyawan', function ($karyawanQuery) use ($keyword) {
                            $karyawanQuery->where('NAMA_KARYAWAN', 'like', "%{$keyword}%");
                        })
                        ->orWhereHas('mitra_pkl', function ($mitraQuery) use ($keyword) {
                            $mitraQuery->where('NAMA_MITRA_PKL', 'like', "%{$keyword}%")
                                ->orWhere('ALAMAT_MITRA_PKL', 'like', "%{$keyword}%");
                        });
                });
            });

        if ($request->filled('STATUS_PKL_SISWA')) {
            $statuses = $this->normalizeStatusFilter($request->STATUS_PKL_SISWA);
            $PklSiswa->whereIn('STATUS_PKL_SISWA', $statuses);
        }

        $this->applyTahunAjaranFilter($PklSiswa, $request);
        $this->applyProgramKeahlianFilter($PklSiswa, $request);
        $this->applyMitraFilter($PklSiswa, $request);

        if ($request->boolean('by_guru')) {
            $PklSiswa->where('NIP_KARYAWAN', Auth::user()?->NIP_KARYAWAN);
        }

        $PklSiswa = $PklSiswa->orderByDesc('ID_PKL_SISWA')->get();

        if ($PklSiswa->isEmpty()) {
            return response()->json([
                'message' => 'Data PKL Siswa tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data PKL Siswa ditemukan',
            'data' => PklSiswaResource::collection($PklSiswa),
        ], 200);
    }

    public function exportLaporanPenempatan(Request $request)
    {
        $query = PklSiswa::with(self::PKL_RELATIONS)
            ->where('STATUS_PKL_SISWA', 'Aktif');

        $this->applyTahunAjaranFilter($query, $request);

        if ($request->filled('keyword')) {
            $keyword = $request->keyword;

            $query->where(function ($q) use ($keyword) {
                $q->whereHas('siswa', function ($siswaQuery) use ($keyword) {
                    $siswaQuery->where('NAMA_SISWA_TETAP', 'like', "%{$keyword}%")
                        ->orWhere('NISN_SISWA', 'like', "%{$keyword}%");
                })
                    ->orWhereHas('karyawan', function ($karyawanQuery) use ($keyword) {
                        $karyawanQuery->where('NAMA_KARYAWAN', 'like', "%{$keyword}%");
                    })
                    ->orWhereHas('mitra_pkl', function ($mitraQuery) use ($keyword) {
                        $mitraQuery->where('NAMA_MITRA_PKL', 'like', "%{$keyword}%")
                            ->orWhere('ALAMAT_MITRA_PKL', 'like', "%{$keyword}%");
                    });
            });
        }

        $rows = $query->orderBy('ID_PKL_SISWA', 'asc')->get();

        $pdf = new LaporanPenempatanPdf($rows);
        return $pdf->download();
    }

    public function destroy(PklSiswa $pklSiswa)
    {
        if ($pklSiswa->STATUS_PKL_SISWA === 'Dibatalkan') {
            return response()->json([
                'message' => 'Data PKL siswa sudah dibatalkan',
                'data' => new PklSiswaResource($pklSiswa->load(self::PKL_RELATIONS)),
            ], 200);
        }

        $wasActive = in_array($pklSiswa->STATUS_PKL_SISWA, ['Aktif', 'Pengumpulan Laporan', 'Laporan Menunggu Validasi', 'Laporan Menunggu Verifikasi', 'Laporan Direvisi', 'Laporan Terverifikasi'], true);

        $pklSiswa->update([
            'STATUS_PKL_SISWA' => 'Dibatalkan',
        ]);

        if ($wasActive && $pklSiswa->ID_MITRA_PKL) {
            $this->incrementMitraKuota((int) $pklSiswa->ID_MITRA_PKL);
        }

        $pklSiswa->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Data PKL siswa berhasil dibatalkan',
            'data' => new PklSiswaResource($pklSiswa),
        ], 200);
    }

    public function addSiswaPKL(Request $request)
    {
        $validated = $request->validate([
            'ID_SISWA_TETAP' => 'required|exists:mst_siswa,ID_SISWA_TETAP',
            'ID_MITRA_PKL' => 'required|exists:mitra_pkl,ID_MITRA_PKL',
            'KODE_TA' => 'nullable|exists:ref_ta,KODE_TA',
            'NIP_KARYAWAN' => 'required|exists:mst_karyawan,NIP_KARYAWAN',
            'TGL_MULAI_PKL_SISWA' => 'nullable|date',
            'TGL_SELESAI_PKL_SISWA' => 'nullable|date|after_or_equal:TGL_MULAI_PKL_SISWA',
        ]);

        $activeTa = $this->getActive();
        $kodeTa = $validated['KODE_TA'] ?? $activeTa?->KODE_TA;

        if (!$kodeTa) {
            return response()->json([
                'message' => 'KODE_TA wajib diisi karena belum ada tahun ajaran aktif',
            ], 422);
        }

        $mitraCheck = $this->validateMitraAktif((int) $validated['ID_MITRA_PKL']);
        if ($mitraCheck) {
            return $mitraCheck;
        }

        $guruCheck = $this->validateGuruPembimbing($validated['NIP_KARYAWAN']);
        if ($guruCheck) {
            return $guruCheck;
        }

        $PklSiswa = PklSiswa::where('ID_SISWA_TETAP', $validated['ID_SISWA_TETAP'])
            ->where('KODE_TA', $kodeTa)
            ->first();

        if ($PklSiswa && $PklSiswa->NIP_KARYAWAN !== null) {
            return response()->json([
                'message' => 'Siswa sudah memiliki pembimbing',
            ], 400);
        }

        $payload = [
            'ID_MITRA_PKL' => $validated['ID_MITRA_PKL'],
            'NIP_KARYAWAN' => $validated['NIP_KARYAWAN'],
            'STATUS_PKL_SISWA' => 'Aktif',
            'TGL_MULAI_PKL_SISWA' => $validated['TGL_MULAI_PKL_SISWA'] ?? null,
            'TGL_SELESAI_PKL_SISWA' => $validated['TGL_SELESAI_PKL_SISWA'] ?? null,
        ];

        // Only decrement quota if student is not already active
        $wasAlreadyActive = $PklSiswa && in_array($PklSiswa->STATUS_PKL_SISWA, ['Aktif', 'Pengumpulan Laporan', 'Laporan Menunggu Validasi', 'Laporan Menunggu Verifikasi', 'Laporan Direvisi', 'Laporan Terverifikasi'], true);

        if (!$wasAlreadyActive) {
            $kuotaCheck = $this->decrementMitraKuota((int) $validated['ID_MITRA_PKL']);
            if ($kuotaCheck) {
                return $kuotaCheck;
            }
        }

        if ($PklSiswa) {
            $PklSiswa->update($payload);
            $data = $PklSiswa;
        } else {
            $data = new PklSiswa(array_merge($payload, [
                'KODE_TA' => $kodeTa,
                'ID_SISWA_TETAP' => $validated['ID_SISWA_TETAP'],
            ]));
            $data->ID_PKL_SISWA = AutoIncrementManual::generateId('pkl_siswa', 'ID_PKL_SISWA');
            $data->save();
        }

        $data->load(self::PKL_RELATIONS);

        return response()->json([
            'message' => 'Siswa berhasil ditambahkan ke bimbingan',
            'data' => new PklSiswaResource($data),
        ]);
    }

    public function removeSiswaPKL($id)
    {
        $data = PklSiswa::find($id);

        if (!$data) {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        $data->update([
            'NIP_KARYAWAN' => null,
        ]);

        return response()->json([
            'message' => 'Siswa berhasil dihapus dari daftar bimbingan',
            'data' => new PklSiswaResource($data),
        ]);
    }

    public function getSiswaByGuru($nip, Request $request)
    {
        $query = PklSiswa::with([
            'siswa',
            'siswa.programKeahlian',
            'mitra_pkl',
            'tahunAjaran',
        ])
            ->where('NIP_KARYAWAN', $nip);

        if ($request->filled('STATUS_PKL_SISWA')) {
            $statuses = $this->normalizeStatusFilter($request->STATUS_PKL_SISWA);
            $query->whereIn('STATUS_PKL_SISWA', $statuses);
        }

        $this->applyTahunAjaranFilter($query, $request);

        $data = $query->orderByDesc('ID_PKL_SISWA')->get();

        return response()->json([
            'message' => 'Daftar siswa bimbingan',
            'data' => PklSiswaResource::collection($data),
        ]);
    }

    public function downloadTemplateLaporan()
    {
        ob_start();
        include app_path('Exports/TemplateLaporanDocx.php');
        $html = ob_get_clean();

        return response($html)
            ->header('Content-Type', 'application/msword')
            ->header('Content-Disposition', 'attachment; filename="Template_Laporan_PKL.doc"');
    }
}
