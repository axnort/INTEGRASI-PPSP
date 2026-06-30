<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreSiswaKelasRequest;
use App\Http\Requests\Kurikulum\UpdateSiswaKelasRequest;
use App\Http\Resources\Kurikulum\SiswaKelasResource;
use App\Models\Karyawan;
use App\Models\Kurikulum\MstKelas;
use App\Models\Kurikulum\SiswaKelas;
use App\Models\Siswa;
use Illuminate\Support\Facades\Auth;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

class SiswaKelasController extends Controller
{
    public function formOptions(Request $request)
    {
        // ambil tahun ajaran aktif
        $tahunAjaranAktif = DB::table('ref_ta')
            ->where('IS_CURRENT', 1)
            ->select('KODE_TA', 'TA', 'SEMESTER')
            ->first();

        if (!$tahunAjaranAktif) {
            return response()->json([
                'message' => 'Tahun ajaran aktif tidak ditemukan'
            ], 422);
        }

        $idKelas = $request->query('ID_KELAS');

        // ambil siswa yang BELUM masuk kelas di TA aktif ATAU siswa milik kelas ini (jika ID_KELAS tersedia)
        $siswa = DB::table('mst_siswa as s')
            ->leftJoin('ref_program_keahlian as pk', 's.ID_PROG_KEAHLIAN', '=', 'pk.ID_PROG_KEAHLIAN')
            ->leftJoin('siswa_kelas as sk', function ($join) use ($tahunAjaranAktif) {
                $join->on('s.ID_SISWA_TETAP', '=', 'sk.ID_SISWA_TETAP')
                    ->where('sk.KODE_TA', $tahunAjaranAktif->KODE_TA);
            })
            ->where(function ($query) {
                $query->whereNull('s.IS_DELETE')
                    ->orWhere('s.IS_DELETE', 0);
            })
            ->whereNull('s.TAHUN_LULUS')
            ->where(function ($query) use ($idKelas) {
                $query->whereNull('sk.ID_SISWA_TETAP');
                if ($idKelas) {
                    $query->orWhere('sk.ID_KELAS', $idKelas);
                }
            })
            ->select(
                's.ID_SISWA_TETAP',
                's.NISN_SISWA',
                's.NAMA_SISWA_TETAP',
                's.ID_PROG_KEAHLIAN',
                'pk.NAMA_PROG_KEAHLIAN'
            )
            ->distinct()
            ->orderBy('s.NAMA_SISWA_TETAP', 'asc')
            ->get();

        // ambil semua kelas
        $kelas = DB::table('mst_kelas')
            ->where('IS_DELETE', 0)
            ->select('ID_KELAS', 'KODE_KELAS')
            ->get();

        $currentSiswa = [];
        if ($idKelas) {
            $currentSiswa = SiswaKelas::with(['siswa', 'kelas', 'tahunAjaran'])
                ->where('ID_KELAS', $idKelas)
                ->where('KODE_TA', $tahunAjaranAktif->KODE_TA)
                ->get();
        }

        return response()->json([
            'siswa' => $siswa,
            'kelas' => $kelas,
            'tahun_ajaran' => $tahunAjaranAktif,
            'current_siswa' => SiswaKelasResource::collection($currentSiswa),
        ]);
    }

    private function getAuthenticatedKaryawan(): ?Karyawan
    {
        $user = Auth::user();

        return $user instanceof Karyawan ? $user : null;
    }

    // get wali kelas
    private function resolveKelasWali(): array
    {
        $user = $this->getAuthenticatedKaryawan();
        if (!$user) {
            return [
                'kelas' => null,
                'is_fallback' => false,
                'message' => 'Akun login bukan karyawan.',
            ];
        }

        $kelas = MstKelas::where('NIP_KARYAWAN', $user->NIP_KARYAWAN)
            ->where('IS_DELETE', 0)
            ->first();

        if ($kelas) {
            return [
                'kelas' => $kelas,
                'is_fallback' => false,
                'message' => null,
            ];
        }

        $fallback = MstKelas::where('IS_DELETE', 0)
            ->orderBy('ID_KELAS', 'asc')
            ->first();

        if ($fallback) {
            return [
                'kelas' => $fallback,
                'is_fallback' => true,
                'message' => 'Kelas wali belum dipetakan. Menggunakan kelas aktif pertama sebagai fallback.',
            ];
        }

        return [
            'kelas' => null,
            'is_fallback' => false,
            'message' => 'Tidak ada kelas aktif pada master kelas.',
        ];
    }

    private function getKelasWali()
    {
        return $this->resolveKelasWali()['kelas'];
    }

    // get tahun ajaran aktif
    private function getTahunAjaranAktif()
    {
        return DB::table('ref_ta')
            ->where('IS_CURRENT', 1)
            ->value('KODE_TA');
    }

    // Menampilkan Daftar Penempatan Siswa per Kelas
    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $kelas = $this->getKelasWali();
        $kodeTa = $this->getTahunAjaranAktif();

        if (!$kelas || $kodeTa === null) {
            return response()->json([
                'message' => 'Kelas wali atau tahun ajaran aktif tidak ditemukan',
                'data' => [],
                'meta' => [
                    'page' => 1,
                    'pages' => 1,
                    'per_page' => $perPage,
                    'total' => 0,
                ],
            ], 200);
        }

        $targetKodeTa = $request->input('KODE_TA', $kodeTa);
        $targetKelasId = $request->input('ID_KELAS', $kelas->ID_KELAS);

        $hasStudents = SiswaKelas::where('ID_KELAS', $targetKelasId)->where('KODE_TA', $targetKodeTa)->exists();

        if (!$hasStudents) {
            $activeTaRow = DB::table('ref_ta')->where('KODE_TA', $targetKodeTa)->first();
            if ($activeTaRow) {
                $siblingTaCodes = DB::table('ref_ta')
                    ->where('TA', $activeTaRow->TA)
                    ->pluck('KODE_TA')
                    ->toArray();

                foreach ($siblingTaCodes as $altTaCode) {
                    if (SiswaKelas::where('ID_KELAS', $targetKelasId)->where('KODE_TA', $altTaCode)->exists()) {
                        $targetKodeTa = $altTaCode;
                        break;
                    }
                }
            }
        }

        $siswaKelas = SiswaKelas::with(['siswa', 'kelas', 'tahunAjaran'])
            ->where('ID_KELAS', $targetKelasId)
            ->where('KODE_TA', $targetKodeTa);

        $siswaKelas->orderBy(
            Siswa::select('NAMA_SISWA_TETAP')
                ->whereColumn('mst_siswa.ID_SISWA_TETAP', 'siswa_kelas.ID_SISWA_TETAP'),
            'asc'
        )
            ->orderBy('ID_SISWA_KELAS', 'asc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $siswaKelas = $siswaKelas->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data penempatan siswa berhasil diambil',
            'data' => SiswaKelasResource::collection($siswaKelas->getCollection()),
            'meta' => [
                'page' => $siswaKelas->currentPage(),
                'pages' => $siswaKelas->lastPage(),
                'per_page' => $siswaKelas->perPage(),
                'total' => $siswaKelas->total(),
            ],
        ], 200);
    }

    // Menambah Siswa ke Kelas
    public function store(StoreSiswaKelasRequest $request)
    {
        $validated = $request->validated();

        $targetKelas = null;

        if (!empty($validated['ID_KELAS'])) {
            $targetKelas = MstKelas::where('ID_KELAS', $validated['ID_KELAS'])
                ->where('IS_DELETE', 0)
                ->first();
        } else {
            $targetKelas = $this->getKelasWali();
        }

        if (!$targetKelas) {
            return response()->json([
                'message' => 'Kelas tujuan tidak ditemukan.'
            ], 403);
        }

        $kodeTa = $this->getTahunAjaranAktif();
        if ($kodeTa === null) {
            return response()->json([
                'message' => 'Tahun ajaran aktif tidak ditemukan'
            ], 422);
        }

        // cek sudah ada di TA ini
        $alreadyPlaced = SiswaKelas::where('ID_SISWA_TETAP', $validated['ID_SISWA_TETAP'])
            ->where('KODE_TA', $kodeTa)
            ->exists();

        if ($alreadyPlaced) {
            return response()->json([
                'message' => 'Siswa sudah ada di kelas pada tahun ajaran ini'
            ], 422);
        }

        // cek kuota
        $quotaError = $this->validateQuota($targetKelas->ID_KELAS, $kodeTa);
        if ($quotaError) {
            return response()->json(['message' => $quotaError], 422);
        }

        $siswaKelas = SiswaKelas::create([
            'ID_SISWA_TETAP' => $validated['ID_SISWA_TETAP'],
            'ID_KELAS' => $targetKelas->ID_KELAS,
            'KODE_TA' => $kodeTa,
        ]);
        $siswaKelas->load(['siswa', 'kelas', 'tahunAjaran']);

        return response()->json([
            'message' => 'Siswa berhasil ditempatkan',
            'data' => new SiswaKelasResource($siswaKelas)
        ]);
    }

    // Menampilkan Detail Penempatan Siswa
    public function show(SiswaKelas $siswaKelas)
    {
        $siswaKelas->load(['siswa', 'kelas', 'tahunAjaran']);

        return response()->json([
            'message' => 'Detail penempatan siswa berhasil diambil',
            'data' => new SiswaKelasResource($siswaKelas),
        ], 200);
    }

    // Mengubah Penempatan Kelas Siswa
    public function update(UpdateSiswaKelasRequest $request, SiswaKelas $siswaKelas)
    {
        $validated = $request->validated();

        if ($validated['KODE_TA'] !== $siswaKelas->KODE_TA) {
            return response()->json([
                'message' => 'Pemindahan siswa hanya diperbolehkan pada tahun ajaran yang sama',
            ], 422);
        }

        $kelasTujuan = MstKelas::find($validated['ID_KELAS']);
        if (!$kelasTujuan) {
            return response()->json([
                'message' => 'Kelas tujuan tidak ditemukan',
            ], 422);
        }

        if ($validated['ID_KELAS'] === $siswaKelas->ID_KELAS) {
            return response()->json([
                'message' => 'Kelas tujuan sama dengan kelas saat ini',
            ], 422);
        }

        $duplicateInSameTa = SiswaKelas::query()
            ->where('ID_SISWA_TETAP', $siswaKelas->ID_SISWA_TETAP)
            ->where('KODE_TA', $validated['KODE_TA'])
            ->where('ID_SISWA_KELAS', '!=', $siswaKelas->ID_SISWA_KELAS)
            ->exists();

        if ($duplicateInSameTa) {
            return response()->json([
                'message' => 'Siswa sudah memiliki penempatan lain pada tahun ajaran yang sama',
            ], 422);
        }

        $quotaError = $this->validateQuota($validated['ID_KELAS'], $validated['KODE_TA']);
        if ($quotaError !== null) {
            return response()->json([
                'message' => $quotaError,
            ], 422);
        }

        $siswaKelas->update([
            'ID_KELAS' => $validated['ID_KELAS'],
        ]);

        $siswaKelas->load(['siswa', 'kelas', 'tahunAjaran']);

        return response()->json([
            'message' => 'Penempatan siswa berhasil dipindahkan',
            'data' => new SiswaKelasResource($siswaKelas),
        ], 200);
    }

    // Menghapus Siswa dari Kelas
    public function destroy(SiswaKelas $siswaKelas)
    {
        $siswaKelas->delete();

        return response()->json([
            'message' => 'Siswa berhasil dihapus dari kelas',
        ], 200);
    }

    // Mencari Siswa dalam Kelas
    public function search(Request $request)
    {
        $keyword = trim((string) $request->keyword);
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $siswaKelas = SiswaKelas::with(['siswa', 'kelas', 'tahunAjaran'])
            ->when($request->filled('ID_KELAS'), fn($query) => $query->where('ID_KELAS', $request->ID_KELAS))
            ->when($request->filled('KODE_TA'), fn($query) => $query->where('KODE_TA', $request->KODE_TA))
            ->when($keyword !== '', function ($query) use ($keyword) {
                $query->whereHas('siswa', function ($query) use ($keyword) {
                    $query->where('NISN_SISWA', 'like', '%' . $keyword . '%')
                        ->orWhere('NAMA_SISWA_TETAP', 'like', '%' . $keyword . '%');
                });
            })
            ->orderBy(
            Siswa::select('NAMA_SISWA_TETAP')
                ->whereColumn('mst_siswa.ID_SISWA_TETAP', 'siswa_kelas.ID_SISWA_TETAP'),
            'asc'
        )
            ->orderBy('ID_SISWA_KELAS', 'asc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $siswaKelas = $siswaKelas->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data penempatan siswa ditemukan',
            'data' => SiswaKelasResource::collection($siswaKelas->getCollection()),
            'meta' => [
                'page' => $siswaKelas->currentPage(),
                'pages' => $siswaKelas->lastPage(),
                'per_page' => $siswaKelas->perPage(),
                'total' => $siswaKelas->total(),
            ],
        ], 200);
    }

    private function validateQuota(int $idKelas, int $kodeTa): ?string
    {
        $kelas = MstKelas::find($idKelas);
        if (!$kelas) {
            return 'Kelas tidak ditemukan';
        }

        if ((int) $kelas->IS_DELETE === 1) {
            return 'Kelas tujuan sudah dihapus';
        }

        // Beberapa lingkungan dev belum sinkron migration KUOTA_KELAS.
        if (!Schema::hasColumn('mst_kelas', 'KUOTA_KELAS')) {
            return null;
        }

        $kuota = $kelas->KUOTA_KELAS;
        if ($kuota === null) {
            return null;
        }

        $jumlahSiswa = SiswaKelas::query()
            ->where('ID_KELAS', $idKelas)
            ->where('KODE_TA', $kodeTa)
            ->count();

        if ($jumlahSiswa >= (int) $kuota) {
            return 'Kuota kelas pada tahun ajaran ini sudah penuh';
        }

        return null;
    }
}
