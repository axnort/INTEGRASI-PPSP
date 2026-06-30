<?php

namespace App\Http\Controllers\Coffeeshop;

use App\Http\Resources\Coffeeshop\JadwalCoffeeshopCollection;
use App\Http\Resources\Coffeeshop\JadwalCoffeeshopResource;
use App\Http\Resources\Coffeeshop\JadwalGuruReferenceResource;
use App\Http\Resources\Coffeeshop\JadwalSiswaReferenceResource;
use App\Http\Requests\Coffeeshop\ListJadwalCoffeeshopRequest;
use App\Http\Requests\Coffeeshop\StoreJadwalGuruPendampingRequest;
use App\Http\Requests\Coffeeshop\StoreJadwalSiswaRequest;
use App\Http\Requests\Coffeeshop\UpdateJadwalGuruPendampingRequest;
use App\Http\Requests\Coffeeshop\UpdateJadwalSiswaRequest;
use App\Models\JadwalCoffeeshop;
use App\Models\MstKaryawan;
use App\Models\MstSiswa;
use App\Services\Coffeeshop\JadwalCoffeeshopService;
use Illuminate\Database\QueryException;
use Illuminate\Http\JsonResponse;

class JadwalCoffeeshopController extends Controller
{
    public function __construct(
        private readonly JadwalCoffeeshopService $jadwalService,
    ) {
    }

    // Tampilkan daftar jadwal dan boleh difilter per periode
    public function index(ListJadwalCoffeeshopRequest $request): JsonResponse
    {
        $filters = $request->validated();

        $query = JadwalCoffeeshop::query()
            ->with(['roleCoffeeshop', 'siswaTetap.siswaKelas.kelas.tingkat', 'siswaTetap.programKeahlian', 'karyawan'])
            ->orderBy('TANGGAL_JADWAL_COFFEESHOP')
            ->orderBy('ID_JADWAL_COFFEESHOP');

        if (! empty($filters['tanggal_mulai'])) {
            $query->whereDate('TANGGAL_JADWAL_COFFEESHOP', '>=', $filters['tanggal_mulai']);
        }

        if (! empty($filters['tanggal_selesai'])) {
            $query->whereDate('TANGGAL_JADWAL_COFFEESHOP', '<=', $filters['tanggal_selesai']);
        }

        if (($filters['tipe_jadwal'] ?? null) === 'siswa') {
            $query->whereNotNull('ID_SISWA_TETAP');
        }

        if (($filters['tipe_jadwal'] ?? null) === 'guru_pendamping') {
            $query->whereNotNull('NIP_KARYAWAN');
        }

        if (array_key_exists('id_siswa_tetap', $filters) && $filters['id_siswa_tetap'] !== null) {
            $query->where('ID_SISWA_TETAP', $filters['id_siswa_tetap']);
        }

        if (array_key_exists('nip_karyawan', $filters) && $filters['nip_karyawan'] !== null) {
            $query->where('NIP_KARYAWAN', $filters['nip_karyawan']);
        }

        if (array_key_exists('id_role_coffeeshop', $filters) && $filters['id_role_coffeeshop'] !== null) {
            $query->where('ID_ROLE_COFFEESHOP', $filters['id_role_coffeeshop']);
        }

        return (new JadwalCoffeeshopCollection($query->get()))
            ->additional([
                'message' => 'Daftar jadwal berhasil diambil.',
            ])
            ->response();
    }

    // Tampilkan daftar siswa dan guru untuk kebutuhan dropdown/form penjadwalan
    public function referenceData(): JsonResponse
    {
        $siswa = MstSiswa::query()
            ->with(['siswaKelas.kelas.tingkat', 'programKeahlian'])
            ->where(function ($query): void {
                $query->where('IS_DELETE', false)
                    ->orWhereNull('IS_DELETE');
            })
            ->whereNull('TAHUN_LULUS')
            ->whereIn('ID_PROG_KEAHLIAN', [1, 2])
            ->orderBy('NAMA_SISWA_TETAP')
            ->get(['ID_SISWA_TETAP', 'NAMA_SISWA_TETAP', 'NISN_SISWA', 'ID_PROG_KEAHLIAN', 'TAHUN_LULUS'])
            ->values();

        $guru = MstKaryawan::query()
            ->where(function ($query): void {
                $query->where('IS_DELETE', false)
                    ->orWhereNull('IS_DELETE');
            })
            ->where(function ($query): void {
                $query->where('JABATAN_FUNGSIONAL', 'like', '%Guru%')
                    ->orWhereHas('jabatanStr', function ($jabatanQuery): void {
                        $jabatanQuery->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'like', '%Guru%');
                    });
            })
            ->orderBy('NAMA_KARYAWAN')
            ->get(['NIP_KARYAWAN', 'NAMA_KARYAWAN', 'JABATAN_FUNGSIONAL', 'EMAIL_KARYAWAN'])
            ->values();

        return response()->json([
            'message' => 'Data referensi siswa dan guru berhasil diambil.',
            'data' => [
                'siswa' => JadwalSiswaReferenceResource::collection($siswa)->resolve(),
                'guru' => JadwalGuruReferenceResource::collection($guru)->resolve(),
            ],
        ]);
    }

    // Tambah jadwal untuk siswa
    public function storeSiswa(StoreJadwalSiswaRequest $request): JsonResponse
    {
        $payload = $request->validated();
        $jadwal = $this->jadwalService->storeSiswa($payload);

        return (new JadwalCoffeeshopResource($jadwal))
            ->additional([
                'message' => 'Jadwal siswa berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    // Ubah jadwal siswa yang sudah ada
    public function updateSiswa(UpdateJadwalSiswaRequest $request, JadwalCoffeeshop $jadwalCoffeeshop): JsonResponse
    {
        if ($jadwalCoffeeshop->ID_SISWA_TETAP === null) {
            return response()->json([
                'message' => 'Jadwal ini bukan jadwal siswa.',
            ], 422);
        }

        $payload = $request->validated();
        $jadwalCoffeeshop = $this->jadwalService->updateSiswa($jadwalCoffeeshop, $payload);

        return (new JadwalCoffeeshopResource($jadwalCoffeeshop))
            ->additional([
                'message' => 'Jadwal siswa berhasil diubah.',
            ])
            ->response();
    }

    // Hapus jadwal siswa
    public function destroySiswa(JadwalCoffeeshop $jadwalCoffeeshop): JsonResponse
    {
        if ($jadwalCoffeeshop->ID_SISWA_TETAP === null) {
            return response()->json([
                'message' => 'Jadwal ini bukan jadwal siswa.',
            ], 422);
        }

        $relasiAktif = $this->findDeleteBlockers($jadwalCoffeeshop);

        if ($relasiAktif !== []) {
            return $this->deleteBlockedResponse('Jadwal siswa', $relasiAktif);
        }

        try {
            $this->jadwalService->deleteSiswa($jadwalCoffeeshop);
        } catch (QueryException) {
            return response()->json([
                'message' => 'Jadwal siswa tidak bisa dihapus karena masih terhubung dengan data lain.',
            ], 409);
        }

        return response()->json([
            'message' => 'Jadwal siswa berhasil dihapus.',
        ]);
    }

    // Tambah jadwal untuk guru pendamping
    public function storeGuruPendamping(StoreJadwalGuruPendampingRequest $request): JsonResponse
    {
        $payload = $request->validated();
        $jadwal = $this->jadwalService->storeGuruPendamping($payload);

        return (new JadwalCoffeeshopResource($jadwal))
            ->additional([
                'message' => 'Jadwal guru pendamping berhasil ditambahkan.',
            ])
            ->response()
            ->setStatusCode(201);
    }

    // Ubah jadwal guru pendamping yang sudah ada
    public function updateGuruPendamping(UpdateJadwalGuruPendampingRequest $request, JadwalCoffeeshop $jadwalCoffeeshop): JsonResponse
    {
        if ($jadwalCoffeeshop->NIP_KARYAWAN === null) {
            return response()->json([
                'message' => 'Jadwal ini bukan jadwal guru pendamping.',
            ], 422);
        }

        $payload = $request->validated();
        $jadwalCoffeeshop = $this->jadwalService->updateGuruPendamping($jadwalCoffeeshop, $payload);

        return (new JadwalCoffeeshopResource($jadwalCoffeeshop))
            ->additional([
                'message' => 'Jadwal guru pendamping berhasil diubah.',
            ])
            ->response();
    }

    // Hapus jadwal guru pendamping
    public function destroyGuruPendamping(JadwalCoffeeshop $jadwalCoffeeshop): JsonResponse
    {
        if ($jadwalCoffeeshop->NIP_KARYAWAN === null) {
            return response()->json([
                'message' => 'Jadwal ini bukan jadwal guru pendamping.',
            ], 422);
        }

        $relasiAktif = $this->findDeleteBlockers($jadwalCoffeeshop);

        if ($relasiAktif !== []) {
            return $this->deleteBlockedResponse('Jadwal guru pendamping', $relasiAktif);
        }

        try {
            $this->jadwalService->deleteGuruPendamping($jadwalCoffeeshop);
        } catch (QueryException) {
            return response()->json([
                'message' => 'Jadwal guru pendamping tidak bisa dihapus karena masih terhubung dengan data lain.',
            ], 409);
        }

        return response()->json([
            'message' => 'Jadwal guru pendamping berhasil dihapus.',
        ]);
    }

    protected function findDeleteBlockers(JadwalCoffeeshop $jadwal): array
    {
        return array_filter(
            $this->jadwalService->countDeleteRelations($jadwal),
            fn (int $count): bool => $count > 0,
        );
    }

    protected function deleteBlockedResponse(string $label, array $relasiAktif): JsonResponse
    {
        return response()->json([
            'message' => $label.' tidak bisa dihapus karena masih digunakan di data: '.implode(', ', array_keys($relasiAktif)).'.',
            'data' => [
                'relasi_aktif' => $relasiAktif,
            ],
        ], 409);
    }
}
