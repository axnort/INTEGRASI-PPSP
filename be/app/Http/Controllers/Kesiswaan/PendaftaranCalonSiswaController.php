<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\StoreDraftPendaftaranCalonSiswaRequest;
use App\Http\Requests\Kesiswaan\StorePendaftaranCalonSiswaRequest;
use App\Http\Requests\Kesiswaan\UploadBuktiBayarRequest;
use App\Http\Resources\Kesiswaan\JadwalWawancaraCalonSiswaResource;
use App\Http\Resources\Kesiswaan\JalurPendaftaranResource;
use App\Http\Resources\Kesiswaan\PendaftaranCalonSiswaDataResource;
use App\Http\Resources\Kesiswaan\PendaftaranCalonSiswaResource;
use App\Models\CalonSiswa;
use App\Models\DokumenCalonSiswa;
use App\Models\JalurPendaftaran;
use App\Models\Pendaftaran;
use App\Models\ProgramKeahlian;
use App\Models\TahunAjaran;
use App\Models\Wawancara;
use App\Responses\ApiResponse;
use App\Services\Kesiswaan\FilePreviewService;
use App\Services\Kesiswaan\PendaftaranCalonSiswaService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class PendaftaranCalonSiswaController extends Controller
{
    public function __construct(
        protected FilePreviewService $filePreviewService,
        protected PendaftaranCalonSiswaService $pendaftaranService,
    ) {}

    public function show(Request $request): JsonResponse
    {
        $calonSiswa = $request->user();

        if (! $calonSiswa instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $calonSiswa->load([
            'tahunAjaran',
            'prestasis',
            'pendaftarans' => fn ($query) => $query->orderByDesc('ID_PENDAFTARAN'),
            'pendaftarans.jalurPendaftaran',
            'pendaftarans.dokumenCalonSiswas',
            'pendaftarans.wawancaras',
        ]);

        $calonSiswa->pendaftarans->each(function (Pendaftaran $pendaftaran) {
            $isPengumumanDipublikasikan = in_array($pendaftaran->STATUS_PENDAF, ['DITERIMA', 'TIDAK_DITERIMA'], true);

            $pendaftaran->setAttribute(
                'STATUS_WAWANCARA_SELESAI',
                $pendaftaran->wawancaras
                    ->contains(fn (Wawancara $wawancara) => filled($wawancara->HASIL_WAWANCARA))
            );
            $pendaftaran->setAttribute('STATUS_PENGUMUMAN_DIPUBLIKASIKAN', $isPengumumanDipublikasikan);

            if (
                ! $isPengumumanDipublikasikan
                && in_array($pendaftaran->STATUS_PENDAF, ['DITERIMA_DRAFT', 'TIDAK_DITERIMA_DRAFT'], true)
            ) {
                $pendaftaran->STATUS_PENDAF = 'TERKIRIM';
            }

            $pendaftaran->unsetRelation('wawancaras');
        });

        return ApiResponse::success(new PendaftaranCalonSiswaResource($calonSiswa), 'Data pendaftaran calon siswa berhasil dimuat');
    }

    public function jalurPendaftaran(Request $request): JsonResponse
    {
        $calonSiswa = $request->user();

        if (! $calonSiswa instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $tahunAjaran = $this->resolveTahunAjaran($calonSiswa);

        $data = JalurPendaftaran::where('KODE_TA', $tahunAjaran->KODE_TA)
            ->with('tahunAjaran')
            ->orderBy('ID_JALUR_PENDAFTARAN')
            ->get();

        return ApiResponse::success(JalurPendaftaranResource::collection($data), 'Data jalur pendaftaran berhasil dimuat');
    }

    public function programKeahlian(Request $request): JsonResponse
    {
        if (! $request->user() instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $data = ProgramKeahlian::query()
            ->orderBy('NAMA_PROG_KEAHLIAN')
            ->get(['ID_PROG_KEAHLIAN', 'NAMA_PROG_KEAHLIAN']);

        return ApiResponse::success($data, 'Data program keahlian berhasil dimuat');
    }

    public function jadwalWawancara(Request $request): JsonResponse
    {
        $calonSiswa = $request->user();

        if (! $calonSiswa instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $data = Wawancara::with(['pendaftaran.jalurPendaftaran', 'karyawan'])
            ->whereHas('pendaftaran', function ($query) use ($calonSiswa) {
                $query->where('KODE_CALON', $calonSiswa->KODE_CALON);
            })
            ->orderBy('TGL_WAWANCARA', 'asc')
            ->orderBy('WAKTU_WAWANCARA', 'asc')
            ->get();

        return ApiResponse::success(
            JadwalWawancaraCalonSiswaResource::collection($data),
            'Jadwal wawancara calon siswa berhasil dimuat'
        );
    }

    public function store(StorePendaftaranCalonSiswaRequest $request): JsonResponse
    {
        return $this->submit($request);
    }

    public function storeDraft(StoreDraftPendaftaranCalonSiswaRequest $request): JsonResponse
    {
        $calonSiswa = $request->user();

        if (! $calonSiswa instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $validated = $request->validated();
        $tahunAjaran = $this->resolveTahunAjaran($calonSiswa);
        $jalurPendaftaran = ! empty($validated['JALUR_PENDAF'])
            ? JalurPendaftaran::findOrFail($validated['JALUR_PENDAF'])
            : null;

        if ($jalurPendaftaran && ! $this->isJalurPendaftaranAktif($jalurPendaftaran, $tahunAjaran)) {
            return $this->jalurPendaftaranTidakAktifResponse();
        }

        $pendaftaran = DB::transaction(function () use ($calonSiswa, $validated, $jalurPendaftaran, $tahunAjaran, $request): Pendaftaran {
            $calonSiswaData = $this->pendaftaranService->onlyExistingKeys($validated, $this->pendaftaranService->calonSiswaColumns());
            $calonSiswaData['KODE_TA'] = $tahunAjaran->KODE_TA;
            $calonSiswaData['IS_DELETE'] = 0;
            $calonSiswa->update($calonSiswaData);

            $pendaftaran = $this->findPendaftaran($calonSiswa, $jalurPendaftaran, $tahunAjaran, true);
            $pendaftaranData = $this->pendaftaranService->onlyExistingKeys($validated, $this->pendaftaranService->pendaftaranColumns());
            $currentStatus = strtoupper(trim((string) $pendaftaran?->STATUS_PENDAF));
            $hasRejectedDokumen = $pendaftaran?->dokumenCalonSiswas()
                ->where('STATUS_VERIF_DOKUMEN', 'DITOLAK')
                ->exists() ?? false;
            $hasUploadedReplacementDokumen = collect($validated['dokumen'] ?? [])
                ->keys()
                ->contains(fn ($index) => $request->hasFile("dokumen.$index.FILE_DOKUMEN"));
            $shouldRequireResubmit = $currentStatus === 'TERKIRIM'
                && $hasRejectedDokumen
                && $hasUploadedReplacementDokumen;
            $statusPendaftaran = $shouldRequireResubmit
                ? 'DRAFT'
                : (in_array($currentStatus, ['TERKIRIM', 'DITERIMA_DRAFT', 'TIDAK_DITERIMA_DRAFT', 'DITERIMA', 'TIDAK_DITERIMA'], true)
                ? $currentStatus
                : 'DRAFT');
            $pendaftaranData = array_merge($pendaftaranData, [
                'KODE_CALON' => $calonSiswa->KODE_CALON,
                'KODE_TA' => $tahunAjaran->KODE_TA,
                'TGL_DAFTAR' => now()->toDateString(),
                'STATUS_PENDAF' => $statusPendaftaran,
            ]);

            $pendaftaranData['JALUR_PENDAF'] = $jalurPendaftaran?->ID_JALUR_PENDAFTARAN;

            if ($pendaftaran) {
                $pendaftaran->update($pendaftaranData);
            } else {
                $pendaftaran = Pendaftaran::create($pendaftaranData);
            }

            if (! empty($validated['prestasi'])) {
                $this->pendaftaranService->replacePrestasi($calonSiswa, $validated['prestasi']);
            }

            if (! empty($validated['dokumen'])) {
                $this->pendaftaranService->replaceDokumen($pendaftaran, $validated['dokumen'], $request);
            }

            return $pendaftaran;
        });

        $pendaftaran->load(['calonSiswa.prestasis', 'jalurPendaftaran', 'dokumenCalonSiswas']);

        return ApiResponse::success(
            new PendaftaranCalonSiswaDataResource($pendaftaran),
            'Draft pendaftaran calon siswa berhasil disimpan'
        );
    }

    public function submit(StorePendaftaranCalonSiswaRequest $request): JsonResponse
    {
        $calonSiswa = $request->user();

        if (! $calonSiswa instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $validated = $request->validated();
        $tahunAjaran = $this->resolveTahunAjaran($calonSiswa);
        $jalurPendaftaran = JalurPendaftaran::findOrFail($validated['JALUR_PENDAF']);

        if (! $this->isJalurPendaftaranAktif($jalurPendaftaran, $tahunAjaran)) {
            return $this->jalurPendaftaranTidakAktifResponse();
        }

        $pendaftaranAktif = $this->findPendaftaran($calonSiswa, $jalurPendaftaran, $tahunAjaran, true);

        if (! $pendaftaranAktif || $pendaftaranAktif->STATUS_VERIF_BAYAR !== 'TERVERIFIKASI') {
            return ApiResponse::error('Pembayaran belum diverifikasi Tim PPDB', 422);
        }

        $rejectedDokumens = $pendaftaranAktif->dokumenCalonSiswas()
            ->where('STATUS_VERIF_DOKUMEN', 'DITOLAK')
            ->get();
        $unresolvedRejectedDokumens = $rejectedDokumens->filter(function (DokumenCalonSiswa $rejectedDokumen) use ($validated, $request): bool {
            foreach ($validated['dokumen'] as $index => $dokumen) {
                $existingPath = $dokumen['LINK_DOKUMEN_CALON_EXISTING'] ?? null;

                if ($existingPath === $rejectedDokumen->LINK_DOKUMEN_CALON) {
                    return ! $request->hasFile("dokumen.$index.FILE_DOKUMEN");
                }
            }

            return true;
        });

        if ($unresolvedRejectedDokumens->isNotEmpty()) {
            $documentNames = $unresolvedRejectedDokumens
                ->map(fn (DokumenCalonSiswa $dokumen) => $dokumen->NAMA_DOKUMEN ?: $dokumen->JENIS_DOKUMEN)
                ->filter()
                ->values()
                ->all();
            $message = 'Semua dokumen yang ditolak wajib diunggah ulang sebelum pendaftaran dikirim';

            return ApiResponse::error($message, 422, [
                'dokumen' => [
                    $message.($documentNames !== [] ? ': '.implode(', ', $documentNames) : ''),
                ],
            ]);
        }

        $pendaftaran = DB::transaction(function () use ($calonSiswa, $validated, $jalurPendaftaran, $tahunAjaran, $request): Pendaftaran {
            $calonSiswa->update(array_merge(
                $this->pendaftaranService->onlyExistingKeys($validated, $this->pendaftaranService->calonSiswaColumns()),
                [
                    'KODE_TA' => $tahunAjaran->KODE_TA,
                    'IS_DELETE' => 0,
                ]
            ));

            $pendaftaran = $this->findPendaftaran($calonSiswa, $jalurPendaftaran, $tahunAjaran, true);
            $pendaftaranData = array_merge(
                $this->pendaftaranService->onlyExistingKeys($validated, $this->pendaftaranService->pendaftaranColumns()),
                [
                    'KODE_CALON' => $calonSiswa->KODE_CALON,
                    'KODE_TA' => $tahunAjaran->KODE_TA,
                    'JALUR_PENDAF' => $jalurPendaftaran->ID_JALUR_PENDAFTARAN,
                    'TGL_DAFTAR' => now()->toDateString(),
                    'STATUS_PENDAF' => 'TERKIRIM',
                ]
            );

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

            if (! empty($validated['prestasi'])) {
                $this->pendaftaranService->replacePrestasi($calonSiswa, $validated['prestasi']);
            }

            $this->pendaftaranService->replaceDokumen($pendaftaran, $validated['dokumen'], $request);

            return $pendaftaran;
        });

        $pendaftaran->load(['calonSiswa.prestasis', 'jalurPendaftaran', 'dokumenCalonSiswas']);

        return ApiResponse::success(
            new PendaftaranCalonSiswaDataResource($pendaftaran),
            'Pendaftaran calon siswa berhasil dikirim',
            201
        );
    }

    public function uploadBuktiBayar(UploadBuktiBayarRequest $request): JsonResponse
    {
        $calonSiswa = $request->user();

        if (! $calonSiswa instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $tahunAjaran = $this->resolveTahunAjaran($calonSiswa);
        $pendaftaranAktif = $this->findLatestPendaftaran($calonSiswa, $tahunAjaran);

        if (
            $pendaftaranAktif?->BUKTI_BAYAR
            && $pendaftaranAktif->STATUS_VERIF_BAYAR !== 'DITOLAK'
        ) {
            return ApiResponse::error('Bukti pembayaran sudah dikirim dan sedang menunggu verifikasi Tim PPDB', 422);
        }

        $buktiBayarFile = $request->file('BUKTI_BAYAR');
        $buktiBayarPath = $buktiBayarFile->store('bukti_pembayaran', 'local');
        $oldBuktiBayarPath = $pendaftaranAktif?->BUKTI_BAYAR;

        try {
            $pendaftaran = DB::transaction(function () use ($calonSiswa, $tahunAjaran, $buktiBayarPath): Pendaftaran {
                $pendaftaran = $this->findLatestPendaftaran($calonSiswa, $tahunAjaran);

                $data = [
                    'KODE_CALON' => $calonSiswa->KODE_CALON,
                    'KODE_TA' => $tahunAjaran->KODE_TA,
                    'TGL_DAFTAR' => now()->toDateString(),
                    'STATUS_PENDAF' => $pendaftaran?->STATUS_PENDAF ?? 'DRAFT',
                    'BUKTI_BAYAR' => $buktiBayarPath,
                    'STATUS_VERIF_BAYAR' => 'MENUNGGU_VERIFIKASI',
                ];

                if ($pendaftaran) {
                    $pendaftaran->update($data);
                } else {
                    $pendaftaran = Pendaftaran::create($data);
                }

                return $pendaftaran;
            });
        } catch (\Throwable $exception) {
            Storage::disk('local')->delete($buktiBayarPath);

            throw $exception;
        }

        if ($oldBuktiBayarPath !== $buktiBayarPath) {
            $this->pendaftaranService->deletePaymentFileAfterCommit($oldBuktiBayarPath);
        }

        $pendaftaran->load(['calonSiswa', 'jalurPendaftaran']);

        return ApiResponse::success(
            new PendaftaranCalonSiswaDataResource($pendaftaran),
            'Bukti bayar berhasil diunggah dan menunggu verifikasi Tim PPDB'
        );
    }

    public function previewBuktiBayar(Request $request)
    {
        $calonSiswa = $request->user();

        if (! $calonSiswa instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $pendaftaran = Pendaftaran::query()
            ->where('KODE_CALON', $calonSiswa->KODE_CALON)
            ->whereNotNull('BUKTI_BAYAR')
            ->where('BUKTI_BAYAR', '!=', '')
            ->orderByDesc('ID_PENDAFTARAN')
            ->first();

        if (! $pendaftaran || ! Storage::disk('local')->exists($pendaftaran->BUKTI_BAYAR)) {
            return ApiResponse::notFound('File bukti pembayaran tidak ditemukan');
        }

        return response()->file(
            Storage::disk('local')->path($pendaftaran->BUKTI_BAYAR),
            [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => 'inline; filename="bukti-pembayaran-'.$pendaftaran->ID_PENDAFTARAN.'.pdf"',
            ]
        );
    }

    public function previewDokumen(Request $request, $dokumenId)
    {
        $calonSiswa = $request->user();

        if (! $calonSiswa instanceof CalonSiswa) {
            return ApiResponse::forbidden('Akses calon siswa tidak valid');
        }

        $dokumen = DokumenCalonSiswa::query()
            ->where('ID_DOKUMEN', $dokumenId)
            ->whereHas('pendaftaran', function ($query) use ($calonSiswa) {
                $query->where('KODE_CALON', $calonSiswa->KODE_CALON);
            })
            ->firstOrFail();

        $content = $this->filePreviewService->getDecryptedOrNull($dokumen->LINK_DOKUMEN_CALON);

        if (! $content) {
            return ApiResponse::notFound('File dokumen tidak ditemukan');
        }

        $mimeType = $this->filePreviewService->detectMimeType($content);
        $extension = $this->filePreviewService->extensionForMimeType($mimeType);
        $filename = Str::slug($dokumen->NAMA_DOKUMEN ?: 'dokumen').'.'.$extension;

        return response($content, 200, [
            'Content-Type' => $mimeType,
            'Content-Disposition' => 'inline; filename="'.$filename.'"',
        ]);
    }

    private function findPendaftaran(
        CalonSiswa $calonSiswa,
        ?JalurPendaftaran $jalurPendaftaran,
        TahunAjaran $tahunAjaran,
        bool $includeUnassignedJalur = false
    ): ?Pendaftaran {
        if (! $jalurPendaftaran) {
            return Pendaftaran::query()
                ->where('KODE_CALON', $calonSiswa->KODE_CALON)
                ->where('KODE_TA', $tahunAjaran->KODE_TA)
                ->orderByDesc('ID_PENDAFTARAN')
                ->first();
        }

        $pendaftaran = Pendaftaran::query()
            ->where('KODE_CALON', $calonSiswa->KODE_CALON)
            ->where('KODE_TA', $tahunAjaran->KODE_TA)
            ->where('JALUR_PENDAF', $jalurPendaftaran->ID_JALUR_PENDAFTARAN)
            ->first();

        if ($pendaftaran || ! $includeUnassignedJalur) {
            return $pendaftaran;
        }

        return Pendaftaran::query()
            ->where('KODE_CALON', $calonSiswa->KODE_CALON)
            ->where('KODE_TA', $tahunAjaran->KODE_TA)
            ->whereNull('JALUR_PENDAF')
            ->orderByDesc('ID_PENDAFTARAN')
            ->first();
    }

    private function isJalurPendaftaranAktif(JalurPendaftaran $jalurPendaftaran, TahunAjaran $tahunAjaran): bool
    {
        $today = now()->toDateString();
        $tanggalMulai = $jalurPendaftaran->TGL_MULAI_JALUR?->toDateString();
        $tanggalSelesai = $jalurPendaftaran->TGL_SELESAI_JALUR?->toDateString();

        if (! $tanggalMulai || ! $tanggalSelesai) {
            return false;
        }

        return (int) $jalurPendaftaran->KODE_TA === (int) $tahunAjaran->KODE_TA
            && $tanggalMulai <= $today
            && $tanggalSelesai >= $today;
    }

    private function jalurPendaftaranTidakAktifResponse(): JsonResponse
    {
        return ApiResponse::error(
            'Jalur pendaftaran sudah tidak aktif',
            422,
            [
                'JALUR_PENDAF' => ['Jalur pendaftaran sudah tidak aktif'],
            ]
        );
    }

    private function findLatestPendaftaran(CalonSiswa $calonSiswa, TahunAjaran $tahunAjaran): ?Pendaftaran
    {
        return Pendaftaran::query()
            ->where('KODE_CALON', $calonSiswa->KODE_CALON)
            ->where('KODE_TA', $tahunAjaran->KODE_TA)
            ->orderByDesc('ID_PENDAFTARAN')
            ->first();
    }

    private function resolveTahunAjaran(CalonSiswa $calonSiswa): TahunAjaran
    {
        return TahunAjaran::query()
            ->where('IS_CURRENT', 1)
            ->orderByDesc('KODE_TA')
            ->first()
            ?? TahunAjaran::query()->findOrFail($calonSiswa->KODE_TA);
    }
}
