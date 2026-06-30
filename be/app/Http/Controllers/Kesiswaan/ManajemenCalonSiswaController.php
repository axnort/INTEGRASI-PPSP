<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kesiswaan\BulkAcceptRequest;
use App\Http\Requests\Kesiswaan\VerifyDokumenRequest;
use App\Http\Requests\Kesiswaan\VerifyPembayaranRequest;
use App\Http\Resources\Kesiswaan\ManajemenCalonSiswaResource;
use App\Models\DokumenCalonSiswa;
use App\Models\JalurPendaftaran;
use App\Models\Pendaftaran;
use App\Models\ProgramKeahlian;
use App\Models\Siswa;
use App\Models\TahunAjaran;
use App\Responses\ApiResponse;
use App\Services\Kesiswaan\FilePreviewService;
use App\Services\Kesiswaan\PendaftaranCalonSiswaService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ManajemenCalonSiswaController extends Controller
{
    public function __construct(
        protected FilePreviewService $filePreviewService,
        protected PendaftaranCalonSiswaService $pendaftaranService,
    ) {}

    public function index(Request $request)
    {
        $perPage = $request->integer('per_page', 10);

        $paginator = $this->buildFilteredQuery($request)->orderByDesc('ID_PENDAFTARAN')->paginate($perPage);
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

        return ApiResponse::success([ManajemenCalonSiswaResource::collection($paginator->getCollection()), $paginationData], 'Data manajemen calon siswa berhasil dimuat.');
    }

    public function paymentNotifications()
    {
        $baseQuery = Pendaftaran::query()->where('STATUS_VERIF_BAYAR', 'MENUNGGU_VERIFIKASI');

        $count = (clone $baseQuery)->count();

        $items = $baseQuery
            ->with(['calonSiswa' => function ($query) {
                $query->select('KODE_CALON', 'NAMA_CALON', 'EMAIL_CALON_SISWA');
            }])
            ->select('ID_PENDAFTARAN', 'KODE_CALON')
            ->orderByDesc('ID_PENDAFTARAN')
            ->limit(10)
            ->get()
            ->map(function ($pendaftaran) {
                return [
                    'id' => $pendaftaran->ID_PENDAFTARAN,
                    'nama_calon' => $pendaftaran->calonSiswa?->NAMA_CALON,
                    'email' => $pendaftaran->calonSiswa?->EMAIL_CALON_SISWA,
                ];
            });

        return ApiResponse::success([
            'count' => $count,
            'data' => $items,
        ], 'Notifikasi pembayaran berhasil dimuat.');
    }

    public function showDokumen($id)
    {
        $data = Pendaftaran::with([
            'calonSiswa.prestasis',
            'dokumenCalonSiswas',
            'jalurPendaftaran',
            'tahunAjaran',
            'wawancaras',
        ])->findOrFail($id);

        return ApiResponse::success([
            'pendaftaran' => new ManajemenCalonSiswaResource($data),
            'calon_siswa' => $data->calonSiswa,
            'dokumen' => $data->dokumenCalonSiswas,
            'jalur_pendaftaran' => $data->jalurPendaftaran,
            'tahun_ajaran' => $data->tahunAjaran,
            'prestasis' => $data->calonSiswa?->prestasis ?? [],
            'wawancaras' => $data->wawancaras,
        ], 'Detail dokumen calon siswa berhasil dimuat.');
    }

    public function previewPembayaran($id)
    {
        $pendaftaran = Pendaftaran::query()->findOrFail($id);

        if (! $pendaftaran->BUKTI_BAYAR || ! Storage::disk('local')->exists($pendaftaran->BUKTI_BAYAR)) {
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

    public function previewDokumen($dokumenId)
    {
        $dokumen = DokumenCalonSiswa::query()->findOrFail($dokumenId);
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

    public function verifyDokumen(VerifyDokumenRequest $request, $id)
    {
        $validated = $request->validated();

        $pendaftaran = Pendaftaran::with(['calonSiswa', 'dokumenCalonSiswas', 'jalurPendaftaran'])
            ->findOrFail($id);

        $query = DokumenCalonSiswa::where('ID_PENDAFTARAN', $pendaftaran->ID_PENDAFTARAN);

        if (! empty($validated['dokumen_ids'])) {
            $query->whereIn('ID_DOKUMEN', $validated['dokumen_ids']);
        }

        $updated = $query->update([
            'STATUS_VERIF_DOKUMEN' => $validated['STATUS_VERIF_DOKUMEN'],
        ]);

        if ($updated === 0) {
            return ApiResponse::error('Tidak ada dokumen calon siswa yang dapat diverifikasi', 422);
        }

        $freshPendaftaran = $pendaftaran->fresh(['calonSiswa', 'dokumenCalonSiswas', 'jalurPendaftaran']);
        $dokumen = $freshPendaftaran->dokumenCalonSiswas;

        if (
            $validated['STATUS_VERIF_DOKUMEN'] === 'TERVERIFIKASI'
            && $dokumen->isNotEmpty()
            && $dokumen->every(fn ($item) => $item->STATUS_VERIF_DOKUMEN === 'TERVERIFIKASI')
            && ! in_array($freshPendaftaran->STATUS_PENDAF, ['DITERIMA_DRAFT', 'TIDAK_DITERIMA_DRAFT', 'DITERIMA', 'TIDAK_DITERIMA'], true)
        ) {
            $freshPendaftaran->update([
                'STATUS_PENDAF' => 'TERKIRIM',
            ]);

            $freshPendaftaran = $freshPendaftaran->fresh(['calonSiswa', 'dokumenCalonSiswas', 'jalurPendaftaran']);
        }

        return ApiResponse::success([
            'updated_count' => $updated,
            'data' => new ManajemenCalonSiswaResource($freshPendaftaran),
        ], 'Status dokumen calon siswa berhasil diperbarui');
    }

    public function verifyPembayaran(VerifyPembayaranRequest $request, $id)
    {
        $validated = $request->validated();

        $pendaftaran = Pendaftaran::with(['calonSiswa', 'jalurPendaftaran'])
            ->findOrFail($id);

        if (
            $validated['STATUS_VERIF_BAYAR'] === 'TERVERIFIKASI'
            && empty($pendaftaran->BUKTI_BAYAR)
        ) {
            return ApiResponse::error('Bukti pembayaran belum diunggah', 422);
        }

        $pendaftaran->update([
            'STATUS_VERIF_BAYAR' => $validated['STATUS_VERIF_BAYAR'],
        ]);

        if (
            $validated['STATUS_VERIF_BAYAR'] === 'TERVERIFIKASI'
            && $pendaftaran->STATUS_PENDAF === 'TERKIRIM'
            && empty($pendaftaran->NO_PENDAFTARAN)
        ) {
            $pendaftaran->update([
                'NO_PENDAFTARAN' => $this->pendaftaranService->generateNoPendaftaran($pendaftaran),
            ]);
        }

        return ApiResponse::success(
            new ManajemenCalonSiswaResource($pendaftaran->fresh(['calonSiswa', 'jalurPendaftaran'])),
            'Status verifikasi pembayaran berhasil diperbarui'
        );
    }

    public function accept($id)
    {
        $pendaftaran = Pendaftaran::with(['calonSiswa', 'dokumenCalonSiswas', 'wawancaras'])->findOrFail($id);

        $isPublishedResult = in_array($pendaftaran->STATUS_PENDAF, ['DITERIMA', 'TIDAK_DITERIMA'], true);

        if (! $isPublishedResult && $response = $this->validateSelectionEligibility($pendaftaran)) {
            return $response;
        }

        DB::transaction(function () use ($pendaftaran, $isPublishedResult) {
            $pendaftaran->update([
                'STATUS_PENDAF' => $isPublishedResult ? 'DITERIMA' : 'DITERIMA_DRAFT',
            ]);

            if ($isPublishedResult) {
                $this->migrateAcceptedPendaftaransToSiswa([$pendaftaran->ID_PENDAFTARAN]);
            }
        });

        return ApiResponse::success(
            new ManajemenCalonSiswaResource($pendaftaran->fresh(['calonSiswa', 'jalurPendaftaran'])),
            $isPublishedResult
                ? 'Status penerimaan calon siswa berhasil diperbarui menjadi diterima'
                : 'Calon siswa berhasil ditetapkan diterima dan menunggu publikasi'
        );
    }

    public function reject($id)
    {
        $pendaftaran = Pendaftaran::with(['calonSiswa', 'dokumenCalonSiswas', 'wawancaras'])->findOrFail($id);

        $isPublishedResult = in_array($pendaftaran->STATUS_PENDAF, ['DITERIMA', 'TIDAK_DITERIMA'], true);

        if (! $isPublishedResult && $response = $this->validateSelectionEligibility($pendaftaran)) {
            return $response;
        }

        DB::transaction(function () use ($pendaftaran, $isPublishedResult) {
            $pendaftaran->update([
                'STATUS_PENDAF' => $isPublishedResult ? 'TIDAK_DITERIMA' : 'TIDAK_DITERIMA_DRAFT',
            ]);

            if ($isPublishedResult) {
                $this->softDeleteSiswaForPendaftaran($pendaftaran);
            }
        });

        return ApiResponse::success(
            new ManajemenCalonSiswaResource($pendaftaran->fresh(['calonSiswa', 'jalurPendaftaran'])),
            $isPublishedResult
                ? 'Status penerimaan calon siswa berhasil diperbarui menjadi tidak diterima'
                : 'Calon siswa berhasil ditetapkan tidak diterima dan menunggu publikasi'
        );
    }

    public function bulkAccept(BulkAcceptRequest $request)
    {
        $validated = $request->validated();
        $pendaftarans = Pendaftaran::with(['calonSiswa', 'dokumenCalonSiswas', 'wawancaras'])
            ->whereIn('ID_PENDAFTARAN', $validated['ids'])
            ->get();
        $invalidRows = $pendaftarans
            ->mapWithKeys(function (Pendaftaran $pendaftaran) {
                $isPublishedResult = in_array($pendaftaran->STATUS_PENDAF, ['DITERIMA', 'TIDAK_DITERIMA'], true);
                $reasons = $isPublishedResult ? [] : $this->selectionEligibilityReasons($pendaftaran);

                return $reasons === []
                    ? []
                    : [$pendaftaran->ID_PENDAFTARAN => $reasons];
            });

        if ($invalidRows->isNotEmpty()) {
            return ApiResponse::error(
                'Sebagian calon siswa belum memenuhi syarat penetapan penerimaan.',
                422,
                ['pendaftaran' => $invalidRows->all()]
            );
        }

        $publishedIds = $pendaftarans
            ->filter(fn (Pendaftaran $pendaftaran) => in_array($pendaftaran->STATUS_PENDAF, ['DITERIMA', 'TIDAK_DITERIMA'], true))
            ->pluck('ID_PENDAFTARAN')
            ->values();
        $draftIds = $pendaftarans
            ->reject(fn (Pendaftaran $pendaftaran) => in_array($pendaftaran->STATUS_PENDAF, ['DITERIMA', 'TIDAK_DITERIMA'], true))
            ->pluck('ID_PENDAFTARAN')
            ->values();

        $result = DB::transaction(function () use ($draftIds, $publishedIds) {
            $draftUpdated = $draftIds->isEmpty()
                ? 0
                : Pendaftaran::whereIn('ID_PENDAFTARAN', $draftIds)->update(['STATUS_PENDAF' => 'DITERIMA_DRAFT']);
            $publishedUpdated = $publishedIds->isEmpty()
                ? 0
                : Pendaftaran::whereIn('ID_PENDAFTARAN', $publishedIds)->update(['STATUS_PENDAF' => 'DITERIMA']);
            $migrationResult = $publishedIds->isEmpty()
                ? ['migrated_count' => 0]
                : $this->migrateAcceptedPendaftaransToSiswa($publishedIds->all());

            return [
                'updated_count' => $draftUpdated + $publishedUpdated,
                'migrated_count' => $migrationResult['migrated_count'],
            ];
        });

        $data = Pendaftaran::with(['calonSiswa', 'jalurPendaftaran'])
            ->whereIn('ID_PENDAFTARAN', $validated['ids'])
            ->orderByDesc('ID_PENDAFTARAN')
            ->get();

        $message = match (true) {
            $publishedIds->isNotEmpty() && $draftIds->isNotEmpty() => 'Calon siswa berhasil ditetapkan diterima secara massal. Data yang sudah dipublikasikan langsung diperbarui, data draft menunggu publikasi.',
            $publishedIds->isNotEmpty() => 'Calon siswa berhasil diperbarui menjadi diterima secara massal.',
            default => 'Calon siswa berhasil ditetapkan diterima secara massal dan menunggu publikasi',
        };

        return ApiResponse::success([
            'updated_count' => $result['updated_count'],
            'migrated_count' => $result['migrated_count'],
            'data' => ManajemenCalonSiswaResource::collection($data),
        ], $message);
    }

    public function publishPengumuman()
    {
        $jalur = trim((string) request()->input('jalur', ''));
        $kodeTA = request()->input('kode_ta');
        $statusHasil = trim((string) request()->input('status_hasil', 'all'));
        $statusMap = [
            'accepted' => ['DITERIMA_DRAFT'],
            'rejected' => ['TIDAK_DITERIMA_DRAFT'],
            'all' => ['DITERIMA_DRAFT', 'TIDAK_DITERIMA_DRAFT'],
        ];
        $selectedStatuses = $statusMap[$statusHasil] ?? $statusMap['all'];
        $baseQuery = Pendaftaran::query()
            ->whereIn('STATUS_PENDAF', $selectedStatuses)
            ->where('STATUS_VERIF_BAYAR', 'TERVERIFIKASI')
            ->whereHas('dokumenCalonSiswas')
            ->whereDoesntHave('dokumenCalonSiswas', function ($dokumenQuery) {
                $dokumenQuery->where(function ($statusQuery) {
                    $statusQuery->whereNull('STATUS_VERIF_DOKUMEN')
                        ->orWhere('STATUS_VERIF_DOKUMEN', '!=', 'TERVERIFIKASI');
                });
            })
            ->whereHas('wawancaras', function ($wawancaraQuery) {
                $wawancaraQuery->whereNotNull('HASIL_WAWANCARA')
                    ->where('HASIL_WAWANCARA', '!=', '');
            });

        if ($kodeTA !== null && $kodeTA !== '' && $kodeTA !== 'all') {
            $baseQuery->where('KODE_TA', $kodeTA);
        }

        if ($jalur !== '') {
            if (is_numeric($jalur)) {
                $baseQuery->where('JALUR_PENDAF', (int) $jalur);
            } else {
                $baseQuery->whereHas('jalurPendaftaran', function ($jalurQuery) use ($jalur) {
                    $jalurQuery->where('NAMA_JALUR', $jalur);
                });
            }
        }

        $draftCount = (clone $baseQuery)->count();

        if ($draftCount === 0) {
            return ApiResponse::error(
                'Tidak ada status draft yang memenuhi syarat publikasi. Pastikan pembayaran dan seluruh dokumen terverifikasi serta hasil wawancara sudah diisi.',
                422
            );
        }

        $result = DB::transaction(function () use ($baseQuery) {
            $acceptedIds = (clone $baseQuery)
                ->where('STATUS_PENDAF', 'DITERIMA_DRAFT')
                ->pluck('ID_PENDAFTARAN');

            $acceptedCount = (clone $baseQuery)
                ->where('STATUS_PENDAF', 'DITERIMA_DRAFT')
                ->update(['STATUS_PENDAF' => 'DITERIMA']);

            $rejectedCount = (clone $baseQuery)
                ->where('STATUS_PENDAF', 'TIDAK_DITERIMA_DRAFT')
                ->update(['STATUS_PENDAF' => 'TIDAK_DITERIMA']);

            $migrationResult = $this->migrateAcceptedPendaftaransToSiswa($acceptedIds->all());

            return [
                'accepted_count' => $acceptedCount,
                'rejected_count' => $rejectedCount,
                'migrated_count' => $migrationResult['migrated_count'],
            ];
        });

        return ApiResponse::success([
            'published' => true,
            'published_count' => $result['accepted_count'] + $result['rejected_count'],
            'migrated_count' => $result['migrated_count'],
        ], 'Pengumuman berhasil dipublikasikan. Hasil penerimaan sekarang dapat dilihat oleh calon siswa.');
    }

    public function exportAcceptedPdf(Request $request)
    {
        $exportStatus = trim((string) $request->query('export_status', 'accepted'));
        $statusMap = [
            'accepted' => ['DITERIMA_DRAFT', 'DITERIMA'],
            'rejected' => ['TIDAK_DITERIMA_DRAFT', 'TIDAK_DITERIMA'],
            'all' => ['DITERIMA_DRAFT', 'DITERIMA', 'TIDAK_DITERIMA_DRAFT', 'TIDAK_DITERIMA'],
        ];
        $selectedStatuses = $statusMap[$exportStatus] ?? $statusMap['accepted'];

        $rows = $this->buildFilteredQuery($request)
            ->whereIn('STATUS_PENDAF', $selectedStatuses)
            ->orderBy('NO_PENDAFTARAN')
            ->orderBy('ID_PENDAFTARAN')
            ->get();

        if ($rows->isEmpty()) {
            return ApiResponse::error('Belum ada data hasil seleksi yang dapat diekspor', 422);
        }

        $jalur = trim((string) $request->query('jalur', ''));
        $jalurLabel = 'Semua Jalur';
        $kodeTa = trim((string) $request->query('kode_ta', ''));
        $search = trim((string) $request->query('search', ''));
        $tahunAjaranLabel = 'Semua Tahun Ajaran';

        if ($jalur !== '' && $jalur !== 'all') {
            if (is_numeric($jalur)) {
                $jalurLabel = JalurPendaftaran::query()
                    ->where('ID_JALUR_PENDAFTARAN', (int) $jalur)
                    ->value('NAMA_JALUR') ?: $jalur;
            } else {
                $jalurLabel = $jalur;
            }
        }

        if ($kodeTa !== '' && $kodeTa !== 'all') {
            $tahunAjaran = TahunAjaran::query()
                ->select(['TA', 'SEMESTER'])
                ->where('KODE_TA', $kodeTa)
                ->first();

            if ($tahunAjaran) {
                $tahunAjaranLabel = $tahunAjaran->TA;

                if (! empty($tahunAjaran->SEMESTER)) {
                    $tahunAjaranLabel .= ' - '.$tahunAjaran->SEMESTER;
                }
            } else {
                $tahunAjaranLabel = $kodeTa;
            }
        }

        $statusLabel = match ($exportStatus) {
            'rejected' => 'Ditolak',
            'all' => 'Semua Hasil Seleksi',
            default => 'Diterima',
        };

        $watermarkLogo = null;
        $phoneIcon = null;
        $mailIcon = null;
        $webIcon = null;
        $imagePaths = [
            'watermarkLogo' => public_path('images/logo-smk-bopkri-2.png'),
            'phoneIcon' => public_path('images/telephone.png'),
            'mailIcon' => public_path('images/mail.png'),
            'webIcon' => public_path('images/web.png'),
        ];

        foreach ($imagePaths as $key => $imagePath) {
            if ($imagePath && is_file($imagePath)) {
                $imageContents = @file_get_contents($imagePath);

                if ($imageContents !== false) {
                    ${$key} = 'data:image/png;base64,'.base64_encode($imageContents);
                }
            }
        }

        $pdf = Pdf::loadView('exports.tim-ppdb-calon-siswa-diterima', [
            'rows' => $rows,
            'filters' => [
                'jalur' => $jalurLabel,
                'tahun_ajaran' => $tahunAjaranLabel,
                'search' => $search !== '' ? $search : '-',
                'status' => $statusLabel,
            ],
            'generatedAt' => now(),
            'watermarkLogo' => $watermarkLogo,
            'phoneIcon' => $phoneIcon,
            'mailIcon' => $mailIcon,
            'webIcon' => $webIcon,
        ])->setPaper('a4', 'portrait');

        $filename = 'Hasil Seleksi Calon Siswa.pdf';

        return $pdf->download($filename);
    }

    private function migrateAcceptedPendaftaransToSiswa(array $pendaftaranIds): array
    {
        if (empty($pendaftaranIds)) {
            return [
                'migrated_count' => 0,
            ];
        }

        $pendaftarans = Pendaftaran::query()
            ->with('calonSiswa')
            ->whereIn('ID_PENDAFTARAN', $pendaftaranIds)
            ->where('STATUS_PENDAF', 'DITERIMA')
            ->get();

        $existingSiswas = Siswa::withoutGlobalScope('active')
            ->whereIn('ID_PENDAFTARAN', $pendaftarans->pluck('ID_PENDAFTARAN')->filter()->values())
            ->orWhereIn('KODE_CALON_SISWA', $pendaftarans->pluck('calonSiswa.KODE_CALON')->filter()->values())
            ->get();
        $siswasByPendaftaran = $existingSiswas->keyBy('ID_PENDAFTARAN');
        $siswasByCalon = $existingSiswas->keyBy('KODE_CALON_SISWA');

        $migratedCount = 0;
        $programKeahlianIds = ProgramKeahlian::query()
            ->pluck('ID_PROG_KEAHLIAN', 'NAMA_PROG_KEAHLIAN');

        foreach ($pendaftarans as $pendaftaran) {
            $calonSiswa = $pendaftaran->calonSiswa;

            if (! $calonSiswa) {
                continue;
            }

            $siswa = $siswasByPendaftaran->get($pendaftaran->ID_PENDAFTARAN) ?? $siswasByCalon->get($calonSiswa->KODE_CALON);

            if (! $siswa) {
                $siswa = Siswa::create([
                    'ID_PENDAFTARAN' => $pendaftaran->ID_PENDAFTARAN,
                    'KODE_TA' => $pendaftaran->KODE_TA ?? $calonSiswa->KODE_TA,
                    'KODE_CALON_SISWA' => $calonSiswa->KODE_CALON,
                    'NISN_SISWA' => $calonSiswa->NISN_CALON,
                    'NAMA_SISWA_TETAP' => $calonSiswa->NAMA_CALON,
                    'TGL_LAHIR_SISWA' => $calonSiswa->TGL_LAHIR_CALON,
                    'TEMPAT_LAHIR_SISWA' => $calonSiswa->TEMPAT_LAHIR_CALON,
                    'GENDER_SISWA' => $calonSiswa->GENDER_CALON,
                    'GOLDAR_SISWA' => $calonSiswa->GOLDAR_CALON,
                    'NO_HP_SISWA' => $calonSiswa->NO_HP_CALON,
                    'EMAIL_SISWA' => $calonSiswa->EMAIL_CALON_SISWA,
                    'ALAMAT_JALAN_SISWA' => $calonSiswa->ALAMAT_JALAN_CALON,
                    'RT_SISWA' => $calonSiswa->RT_CALON,
                    'RW_SISWA' => $calonSiswa->RW_CALON,
                    'KELURAHAN_SISWA' => $calonSiswa->KELURAHAN_CALON,
                    'KECAMATAN_SISWA' => $calonSiswa->KECAMATAN_CALON,
                    'KOTA_KAB_SISWA' => $calonSiswa->KOTA_KAB_CALON,
                    'PROVINSI_SISWA' => $calonSiswa->PROVINSI_CALON,
                    'KODE_POS_SISWA' => $calonSiswa->KODE_POS_CALON,
                    'NIK_SISWA' => $calonSiswa->NIK_CALON,
                    'TAHUN_LULUS' => null,
                    'PASSWORD_SISWA' => $calonSiswa->PASSWORD_CALON_SISWA,
                    'NAMA_AYAH_SISWA' => $calonSiswa->NAMA_AYAH,
                    'NAMA_IBU_SISWA' => $calonSiswa->NAMA_IBU,
                    'NAMA_WALI_SISWA' => $calonSiswa->NAMA_WALI,
                    'PEKERJAAN_AYAH_SISWA' => $calonSiswa->PEKERJAAN_AYAH,
                    'PEKERJAAN_IBU_SISWA' => $calonSiswa->PEKERJAAN_IBU,
                    'PEKERJAAN_WALI_SISWA' => $calonSiswa->PEKERJAAN_WALI,
                    'ID_PROG_KEAHLIAN' => $programKeahlianIds->get($pendaftaran->PILIHAN_PRODI),
                    'IS_DELETE' => 0,
                ]);

                $migratedCount++;
                $siswasByPendaftaran->put($pendaftaran->ID_PENDAFTARAN, $siswa);
                $siswasByCalon->put($calonSiswa->KODE_CALON, $siswa);
            } else {
                $updates = [];

                if ((int) $siswa->IS_DELETE !== 0) {
                    $updates['IS_DELETE'] = 0;
                }

                if (! $siswa->ID_PENDAFTARAN) {
                    $updates['ID_PENDAFTARAN'] = $pendaftaran->ID_PENDAFTARAN;
                }

                if (! $siswa->EMAIL_SISWA && $calonSiswa->EMAIL_CALON_SISWA) {
                    $updates['EMAIL_SISWA'] = $calonSiswa->EMAIL_CALON_SISWA;
                }

                if (! $siswa->ID_PROG_KEAHLIAN) {
                    $updates['ID_PROG_KEAHLIAN'] = $programKeahlianIds->get($pendaftaran->PILIHAN_PRODI);
                }

                if ($updates !== []) {
                    $siswa->update($updates);
                }
            }
        }

        return [
            'migrated_count' => $migratedCount,
        ];
    }

    private function softDeleteSiswaForPendaftaran(Pendaftaran $pendaftaran): void
    {
        Siswa::withoutGlobalScope('active')
            ->where(function ($query) use ($pendaftaran) {
                $query->where('ID_PENDAFTARAN', $pendaftaran->ID_PENDAFTARAN);

                if ($pendaftaran->KODE_CALON) {
                    $query->orWhere('KODE_CALON_SISWA', $pendaftaran->KODE_CALON);
                }
            })
            ->update(['IS_DELETE' => 1]);
    }

    private function buildFilteredQuery(Request $request): Builder
    {
        $search = trim((string) $request->query('search', ''));
        $jalur = trim((string) $request->query('jalur', ''));
        $kodeTA = $request->query('kode_ta');
        $statusHasil = trim((string) $request->query('status_hasil', ''));
        $statusPembayaran = trim((string) $request->query('status_pembayaran', ''));
        $statusDokumen = trim((string) $request->query('status_dokumen', ''));
        $searchScope = trim((string) $request->query('search_scope', ''));
        $submittedOnly = $request->boolean('submitted_only', false);
        $penerimaanOnly = $request->boolean('penerimaan_only', false);

        return Pendaftaran::with(['calonSiswa', 'dokumenCalonSiswas', 'jalurPendaftaran', 'tahunAjaran'])
            ->when($penerimaanOnly, function ($query) {
                $query->where(function ($penerimaanQuery) {
                    $penerimaanQuery
                        ->where(function ($eligibleQuery) {
                            $eligibleQuery->where('STATUS_PENDAF', 'TERKIRIM')
                                ->where('STATUS_VERIF_BAYAR', 'TERVERIFIKASI')
                                ->whereHas('dokumenCalonSiswas')
                                ->whereDoesntHave('dokumenCalonSiswas', function ($dokumenQuery) {
                                    $dokumenQuery->where(function ($statusQuery) {
                                        $statusQuery->whereNull('STATUS_VERIF_DOKUMEN')
                                            ->orWhere('STATUS_VERIF_DOKUMEN', '!=', 'TERVERIFIKASI');
                                    });
                                })
                                ->whereHas('wawancaras', function ($wawancaraQuery) {
                                    $wawancaraQuery->whereNotNull('HASIL_WAWANCARA')
                                        ->where('HASIL_WAWANCARA', '!=', '');
                                });
                        })
                        ->orWhereIn('STATUS_PENDAF', ['DITERIMA_DRAFT', 'TIDAK_DITERIMA_DRAFT', 'DITERIMA', 'TIDAK_DITERIMA']);
                });
            })
            ->when($submittedOnly, function ($query) {
                $query->whereIn('STATUS_PENDAF', ['TERKIRIM', 'DITERIMA_DRAFT', 'TIDAK_DITERIMA_DRAFT', 'DITERIMA', 'TIDAK_DITERIMA']);
            })
            ->when($search !== '', function ($query) use ($search, $searchScope) {
                $query->where(function ($subQuery) use ($search, $searchScope) {
                    $subQuery->where('NO_PENDAFTARAN', 'like', '%'.$search.'%')
                        ->orWhereHas('calonSiswa', function ($calonQuery) use ($search) {
                            $calonQuery->where('NAMA_CALON', 'like', '%'.$search.'%');
                        });

                    if (! in_array($searchScope, ['verifikasi_dokumen', 'penerimaan'], true)) {
                        $subQuery
                            ->orWhereHas('jalurPendaftaran', function ($jalurQuery) use ($search) {
                                $jalurQuery->where('NAMA_JALUR', 'like', '%'.$search.'%');
                            })
                            ->orWhereHas('calonSiswa', function ($calonQuery) use ($search) {
                                $calonQuery->where('NISN_CALON', 'like', '%'.$search.'%');
                            });
                    }
                });
            })
            ->when($jalur !== '', function ($query) use ($jalur) {
                if (is_numeric($jalur)) {
                    $query->where('JALUR_PENDAF', (int) $jalur);

                    return;
                }

                $query->whereHas('jalurPendaftaran', function ($jalurQuery) use ($jalur) {
                    $jalurQuery->where('NAMA_JALUR', $jalur);
                });
            })
            ->when($kodeTA !== null && $kodeTA !== '' && $kodeTA !== 'all', function ($query) use ($kodeTA) {
                $query->where('KODE_TA', $kodeTA);
            })
            ->when($statusHasil !== '', function ($query) use ($statusHasil) {
                $statusMap = [
                    'accepted' => ['DITERIMA_DRAFT', 'DITERIMA'],
                    'rejected' => ['TIDAK_DITERIMA_DRAFT', 'TIDAK_DITERIMA'],
                    'all' => ['TERKIRIM', 'DITERIMA_DRAFT', 'DITERIMA', 'TIDAK_DITERIMA_DRAFT', 'TIDAK_DITERIMA'],
                    'pending' => ['TERKIRIM'],
                ];

                $selectedStatuses = $statusMap[$statusHasil] ?? null;

                if ($selectedStatuses !== null) {
                    $query->whereIn('STATUS_PENDAF', $selectedStatuses);
                }
            })
            ->when($statusPembayaran !== '', function ($query) use ($statusPembayaran) {
                if ($statusPembayaran === 'BELUM_UPLOAD') {
                    $query->where(function ($subQuery) {
                        $subQuery->whereNull('BUKTI_BAYAR')
                            ->orWhere('BUKTI_BAYAR', '');
                    });

                    return;
                }

                $query->where('STATUS_VERIF_BAYAR', $statusPembayaran);
            })
            ->when($statusDokumen !== '', function ($query) use ($statusDokumen) {
                if ($statusDokumen === 'BELUM_UPLOAD') {
                    $query->whereDoesntHave('dokumenCalonSiswas');

                    return;
                }

                if ($statusDokumen === 'TERVERIFIKASI') {
                    $query->whereHas('dokumenCalonSiswas')
                        ->whereDoesntHave('dokumenCalonSiswas', function ($dokumenQuery) {
                            $dokumenQuery->where(function ($statusQuery) {
                                $statusQuery->whereNull('STATUS_VERIF_DOKUMEN')
                                    ->orWhere('STATUS_VERIF_DOKUMEN', '!=', 'TERVERIFIKASI');
                            });
                        });

                    return;
                }

                if ($statusDokumen === 'DITOLAK') {
                    $query->whereHas('dokumenCalonSiswas', function ($dokumenQuery) {
                        $dokumenQuery->where('STATUS_VERIF_DOKUMEN', 'DITOLAK');
                    })->whereDoesntHave('dokumenCalonSiswas', function ($dokumenQuery) {
                        $dokumenQuery->where(function ($statusQuery) {
                            $statusQuery->whereNull('STATUS_VERIF_DOKUMEN')
                                ->orWhere('STATUS_VERIF_DOKUMEN', 'MENUNGGU_VERIFIKASI');
                        });
                    });

                    return;
                }

                if ($statusDokumen === 'MENUNGGU_VERIFIKASI') {
                    $query->whereHas('dokumenCalonSiswas', function ($dokumenQuery) {
                        $dokumenQuery->where(function ($statusQuery) {
                            $statusQuery->whereNull('STATUS_VERIF_DOKUMEN')
                                ->orWhere('STATUS_VERIF_DOKUMEN', 'MENUNGGU_VERIFIKASI');
                        });
                    });

                    return;
                }

                $query->whereHas('dokumenCalonSiswas', function ($dokumenQuery) use ($statusDokumen) {
                    $dokumenQuery->where('STATUS_VERIF_DOKUMEN', $statusDokumen);
                });
            });
    }

    private function validateSelectionEligibility(Pendaftaran $pendaftaran)
    {
        $reasons = $this->selectionEligibilityReasons($pendaftaran);

        if ($reasons === []) {
            return null;
        }

        return ApiResponse::error(
            'Calon siswa belum dapat ditetapkan karena persyaratan penerimaan belum lengkap.',
            422,
            ['ID_PENDAFTARAN' => $reasons]
        );
    }

    private function selectionEligibilityReasons(Pendaftaran $pendaftaran): array
    {
        $reasons = [];

        if (! in_array($pendaftaran->STATUS_PENDAF, ['TERKIRIM', 'DITERIMA_DRAFT', 'TIDAK_DITERIMA_DRAFT'], true)) {
            $reasons[] = 'Status penerimaan sudah dipublikasikan dan tidak dapat diubah kembali.';
        }

        if ($pendaftaran->STATUS_VERIF_BAYAR !== 'TERVERIFIKASI') {
            $reasons[] = 'Pembayaran belum terverifikasi.';
        }

        if ($pendaftaran->dokumenCalonSiswas->isEmpty()) {
            $reasons[] = 'Dokumen pendaftaran belum tersedia.';
        } elseif ($pendaftaran->dokumenCalonSiswas->contains(
            fn ($dokumen) => $dokumen->STATUS_VERIF_DOKUMEN !== 'TERVERIFIKASI'
        )) {
            $reasons[] = 'Masih ada dokumen pendaftaran yang belum terverifikasi.';
        }

        if (! $pendaftaran->wawancaras->contains(
            fn ($wawancara) => trim((string) $wawancara->HASIL_WAWANCARA) !== ''
        )) {
            $reasons[] = 'Hasil wawancara belum diisi.';
        }

        return $reasons;
    }
}
