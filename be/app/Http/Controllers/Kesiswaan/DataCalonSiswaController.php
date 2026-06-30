<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;

use App\Http\Requests\Kesiswaan\StoreDataCalonSiswaRequest;
use App\Http\Requests\Kesiswaan\UpdateDataCalonSiswaRequest;
use App\Http\Resources\Kesiswaan\DataCalonSiswaResource;
use App\Models\CalonSiswa;
use App\Models\JalurPendaftaran;
use App\Models\Pendaftaran;
use App\Models\TahunAjaran;
use App\Responses\ApiResponse;
use App\Services\Kesiswaan\PendaftaranCalonSiswaService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class DataCalonSiswaController extends Controller
{
    public function __construct(
        protected PendaftaranCalonSiswaService $pendaftaranService,
    ) {}

    protected function getCurrentTahunAjaran(): ?TahunAjaran
    {
        return TahunAjaran::where('IS_CURRENT', 1)->orderByDesc('KODE_TA')->first();
    }

    public function index(Request $request)
    {
        $search = trim((string) $request->query('search', ''));
        $jalur = trim((string) $request->query('jalur', ''));
        $kodeTA = $request->query('kode_ta');
        $availableAccounts = $request->boolean('available_accounts', false);
        $query = CalonSiswa::with(['tahunAjaran', 'prestasis', 'pendaftarans.jalurPendaftaran', 'pendaftarans.dokumenCalonSiswas'])
            ->where('IS_DELETE', 0)
            ->when(
                $availableAccounts,
                fn ($query) => $query->whereDoesntHave('pendaftarans'),
                fn ($query) => $query->whereHas('pendaftarans')
            )
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($subQuery) use ($search) {
                    $subQuery->where('NAMA_CALON', 'like', '%' . $search . '%')
                        ->orWhere('EMAIL_CALON_SISWA', 'like', '%' . $search . '%');
                });
            })
            ->when($jalur !== '', function ($query) use ($jalur) {
                $query->whereHas('pendaftarans', function ($pendaftaranQuery) use ($jalur) {
                    if (is_numeric($jalur)) {
                        $pendaftaranQuery->where('JALUR_PENDAF', (int) $jalur);

                        return;
                    }

                    $pendaftaranQuery->whereHas('jalurPendaftaran', function ($jalurQuery) use ($jalur) {
                        $jalurQuery->where('NAMA_JALUR', $jalur);
                    });
                });
            })
            ->when($kodeTA !== null && $kodeTA !== '', function ($query) use ($kodeTA) {
                $query->where(function ($subQuery) use ($kodeTA) {
                    $subQuery->where('KODE_TA', $kodeTA)
                        ->orWhereHas('pendaftarans', function ($pendaftaranQuery) use ($kodeTA) {
                            $pendaftaranQuery->where('KODE_TA', $kodeTA);
                        });
                });
            })
            ->orderByDesc('KODE_CALON');

        if ($request->has('page') || $request->has('per_page')) {
            $perPage = $request->integer('per_page', 10);
            $paginator = $query->paginate($perPage);
            $paginationData = [
                'current_page' => $paginator->currentPage(),
                'last_page' => $paginator->lastPage(),
                'per_page' => $paginator->perPage(),
                'total' => $paginator->total(),
                'next_page_url' => $paginator->nextPageUrl(),
                'prev_page_url' => $paginator->previousPageUrl(),
            ];

            if ($paginator->isEmpty()) {
                return ApiResponse::success([[], null], 'Data tidak ditemukan');
            }

            return ApiResponse::success([DataCalonSiswaResource::collection($paginator->getCollection()), $paginationData], 'Daftar data calon siswa');
        }

        $data = $query->get();

        if ($data->isEmpty()) {
            return ApiResponse::success([[], null], 'Data tidak ditemukan');
        }

        return ApiResponse::success([DataCalonSiswaResource::collection($data), null], 'Daftar data calon siswa');
    }

    public function store(StoreDataCalonSiswaRequest $request)
    {
        $tahunAjaranAktif = $this->getCurrentTahunAjaran();

        if (!$tahunAjaranAktif) {
            return ApiResponse::error('Tahun ajaran aktif tidak ditemukan', 422);
        }

        $validated = $request->validated();
        $jalurPendaftaran = JalurPendaftaran::findOrFail($validated['JALUR_PENDAF']);

        if (!$this->isJalurPendaftaranAktif($jalurPendaftaran, $tahunAjaranAktif)) {
            return $this->jalurPendaftaranTidakAktifResponse();
        }

        $calonSiswa = CalonSiswa::where('KODE_CALON', $validated['KODE_CALON'])
            ->where(function ($query) {
                $query->whereNull('IS_DELETE')
                    ->orWhere('IS_DELETE', 0);
            })
            ->firstOrFail();

        $sudahPunyaPendaftaran = $calonSiswa->pendaftarans()->where('KODE_TA', $tahunAjaranAktif->KODE_TA)->exists();

        if ($sudahPunyaPendaftaran) {
            return ApiResponse::error('Akun calon siswa ini sudah memiliki data pendaftaran', 422);
        }

        $buktiBayarPath = $request->file('BUKTI_BAYAR')->store('bukti_pembayaran', 'local');

        try {
            $data = DB::transaction(function () use ($request, $validated, $tahunAjaranAktif, $jalurPendaftaran, $buktiBayarPath, $calonSiswa): CalonSiswa {
                $calonSiswa->update([
                    ...$this->pendaftaranService->onlyExistingKeys($validated, $this->pendaftaranService->calonSiswaColumns()),
                    'KODE_TA' => $tahunAjaranAktif->KODE_TA,
                    'IS_DELETE' => 0,
                ]);

                $pendaftaran = Pendaftaran::create([
                    ...$this->pendaftaranService->onlyExistingKeys($validated, $this->pendaftaranService->pendaftaranColumns()),
                    'KODE_CALON' => $calonSiswa->KODE_CALON,
                    'KODE_TA' => $tahunAjaranAktif->KODE_TA,
                    'JALUR_PENDAF' => $jalurPendaftaran->ID_JALUR_PENDAFTARAN,
                    'TGL_DAFTAR' => now()->toDateString(),
                    'BUKTI_BAYAR' => $buktiBayarPath,
                    'STATUS_PENDAF' => 'TERKIRIM',
                    'STATUS_VERIF_BAYAR' => 'MENUNGGU_VERIFIKASI',
                ]);

                $pendaftaran->update([
                    'NO_PENDAFTARAN' => $this->pendaftaranService->generateNoPendaftaran($pendaftaran),
                ]);

                if (!empty($validated['prestasi'])) {
                    $this->pendaftaranService->replacePrestasi($calonSiswa, $validated['prestasi']);
                }

                $this->pendaftaranService->storeDokumen($pendaftaran, $validated['dokumen'], $request);

                return $calonSiswa;
            })->load(['tahunAjaran', 'prestasis', 'pendaftarans.jalurPendaftaran', 'pendaftarans.dokumenCalonSiswas']);
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($buktiBayarPath);

            throw $exception;
        }

        return ApiResponse::success(new DataCalonSiswaResource($data), 'Data calon siswa berhasil ditambahkan', 201
        );
    }

    public function show($kode)
    {
        $data = CalonSiswa::where('KODE_CALON', $kode)->with(['tahunAjaran', 'prestasis', 'pendaftarans.jalurPendaftaran', 'pendaftarans.dokumenCalonSiswas'])
            ->where('IS_DELETE', 0)
            ->first();

        if (!$data) {
            return ApiResponse::notFound('Data calon siswa tidak ditemukan');
        }

        return ApiResponse::success(new DataCalonSiswaResource($data), 'Detail data calon siswa');
    }

    public function update(UpdateDataCalonSiswaRequest $request, $kode)
    {
        $data = CalonSiswa::where('KODE_CALON', $kode)->where('IS_DELETE', 0)->first();

        if (!$data) {
            return ApiResponse::notFound('Data calon siswa tidak ditemukan');
        }

        $tahunAjaranAktif = $this->getCurrentTahunAjaran();

        if (!$tahunAjaranAktif) {
            return ApiResponse::error('Tahun ajaran aktif tidak ditemukan', 422);
        }

        $validated = $request->validated();
        $jalurPendaftaran = JalurPendaftaran::findOrFail($validated['JALUR_PENDAF']);

        if (!$this->isJalurPendaftaranAktif($jalurPendaftaran, $tahunAjaranAktif)) {
            return $this->jalurPendaftaranTidakAktifResponse();
        }

        $newBuktiBayarPath = $request->hasFile('BUKTI_BAYAR')
            ? $request->file('BUKTI_BAYAR')->store('bukti_pembayaran', 'local')
            : null;
        $oldBuktiBayarPath = null;

        try {
            $data = DB::transaction(function () use ($data, $validated, $tahunAjaranAktif, $request, $jalurPendaftaran, $newBuktiBayarPath, &$oldBuktiBayarPath): CalonSiswa {
                $data->update([
                    ...$this->pendaftaranService->onlyExistingKeys($validated, $this->pendaftaranService->calonSiswaColumns()),
                    'KODE_TA' => $tahunAjaranAktif->KODE_TA,
                ]);

                $pendaftaran = $data->pendaftarans()
                    ->where('KODE_TA', $tahunAjaranAktif->KODE_TA)
                    ->orderByDesc('ID_PENDAFTARAN')
                    ->first()
                    ?? $data->pendaftarans()
                        ->orderByDesc('ID_PENDAFTARAN')
                        ->first();

                $pendaftaranData = [
                    ...$this->pendaftaranService->onlyExistingKeys($validated, $this->pendaftaranService->pendaftaranColumns()),
                    'KODE_CALON' => $data->KODE_CALON,
                    'KODE_TA' => $tahunAjaranAktif->KODE_TA,
                    'JALUR_PENDAF' => $jalurPendaftaran->ID_JALUR_PENDAFTARAN,
                    'TGL_DAFTAR' => $pendaftaran?->TGL_DAFTAR ?? now()->toDateString(),
                    'STATUS_PENDAF' => in_array($pendaftaran?->STATUS_PENDAF, ['DITERIMA_DRAFT', 'TIDAK_DITERIMA_DRAFT', 'DITERIMA', 'TIDAK_DITERIMA'], true)
                        ? $pendaftaran->STATUS_PENDAF
                        : 'TERKIRIM',
                ];

                if ($newBuktiBayarPath) {
                    $oldBuktiBayarPath = $pendaftaran?->BUKTI_BAYAR;
                    $pendaftaranData['BUKTI_BAYAR'] = $newBuktiBayarPath;
                    $pendaftaranData['STATUS_VERIF_BAYAR'] = 'MENUNGGU_VERIFIKASI';
                } elseif (!$pendaftaran) {
                    $pendaftaranData['STATUS_VERIF_BAYAR'] = 'MENUNGGU_VERIFIKASI';
                }

                if ($pendaftaran) {
                    $pendaftaran->update($pendaftaranData);
                } else {
                    $pendaftaran = Pendaftaran::create($pendaftaranData);
                }

                $noPendaftaran = $this->pendaftaranService->generateNoPendaftaran($pendaftaran);

                if ($pendaftaran->NO_PENDAFTARAN !== $noPendaftaran) {
                    $pendaftaran->update([
                        'NO_PENDAFTARAN' => $noPendaftaran,
                    ]);
                }

                if (array_key_exists('prestasi', $validated)) {
                    $this->pendaftaranService->replacePrestasi($data, $validated['prestasi'] ?? []);
                }

                if (!empty($validated['dokumen'])) {
                    $this->pendaftaranService->replaceDokumen($pendaftaran, $validated['dokumen'], $request);
                }

                return $data;
            });
        } catch (\Throwable $exception) {
            if ($newBuktiBayarPath) {
                Storage::disk('local')->delete($newBuktiBayarPath);
            }

            throw $exception;
        }

        if ($newBuktiBayarPath && $oldBuktiBayarPath !== $newBuktiBayarPath) {
            $this->pendaftaranService->deletePaymentFileAfterCommit($oldBuktiBayarPath);
        }

        $data->load(['tahunAjaran', 'prestasis', 'pendaftarans.jalurPendaftaran', 'pendaftarans.dokumenCalonSiswas']);

        return ApiResponse::success(new DataCalonSiswaResource($data), 'Data calon siswa berhasil diupdate');
    }

    public function destroy($kode)
    {
        $data = CalonSiswa::where('KODE_CALON', $kode)->where('IS_DELETE', 0)->first();

        if (!$data) {
            return ApiResponse::notFound('Data calon siswa tidak ditemukan');
        }

        $data->update(['IS_DELETE' => 1]);

        return ApiResponse::success(null, 'Data calon siswa berhasil dihapus');
    }

    private function isJalurPendaftaranAktif(JalurPendaftaran $jalurPendaftaran, TahunAjaran $tahunAjaran): bool
    {
        $today = now()->toDateString();
        $tanggalMulai = $jalurPendaftaran->TGL_MULAI_JALUR?->toDateString();
        $tanggalSelesai = $jalurPendaftaran->TGL_SELESAI_JALUR?->toDateString();

        if (!$tanggalMulai || !$tanggalSelesai) {
            return false;
        }

        return (int) $jalurPendaftaran->KODE_TA === (int) $tahunAjaran->KODE_TA
            && $tanggalMulai <= $today
            && $tanggalSelesai >= $today;
    }

    private function jalurPendaftaranTidakAktifResponse()
    {
        return ApiResponse::error(
            'Jalur pendaftaran sudah tidak aktif',
            422,
            [
                'JALUR_PENDAF' => ['Jalur pendaftaran sudah tidak aktif'],
            ]
        );
    }

}
