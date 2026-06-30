<?php

namespace App\Http\Controllers;

use App\Http\Requests\AcakJadwalRequest;
use App\Http\Requests\CreateManualSchedule;
use App\Http\Requests\EditTrPkgRequest;
use App\Http\Requests\StorePkgRequest;
use App\Http\Requests\UpdatePkgRequest;
use App\Http\Requests\UpdatePkgScheduleRequest;
use App\Http\Requests\UpdateSingleSchedule;
use App\Http\Resources\TrPkgCollection;
use App\Http\Resources\TrPkgResource;
use App\Models\DtJurnalGuru;
use App\Models\DtTrPkg;
use App\Models\Karyawan;
use App\Models\TrPkg;
use App\Responses\ApiResponse;
use App\Services\JadwalGuruService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class PKGController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        TrPkg::updateStatusMenungguIfPassed();

        $perPage = $request->query('per_page');
        $filter = $request->query('filter', '');
        $status = $request->query('status', '');

        $query = TrPkg::with(['guru', 'evaluator'])
            ->where('STATUS_TR_PKG', '!=', 'Dihapus');

        if ($filter !== '') {
            $query->where(function ($q) use ($filter) {
                $q->where('NIP_KARYAWAN', 'like', "%$filter%")
                  ->orWhere('NIP_EVALUATOR_PKG', 'like', "%$filter%")
                  ->orWhereHas('guru', function ($gq) use ($filter) {
                      $gq->where('NAMA_KARYAWAN', 'like', "%$filter%");
                  })
                  ->orWhereHas('evaluator', function ($eq) use ($filter) {
                      $eq->where('NAMA_KARYAWAN', 'like', "%$filter%");
                  });
            });
        }

        $allRecords = $query->orderBy('TGL_TR_PKG', 'desc')
                            ->orderBy('ID_TR_PKG', 'desc')
                            ->get();

        // Group by NIP and Date
        $grouped = $allRecords->groupBy(function ($item) {
            $dateStr = $item->TGL_TR_PKG ? $item->TGL_TR_PKG->toDateString() : 'no-date';
            return $item->NIP_KARYAWAN . '_' . $dateStr;
        });

        // Filter groups by status if provided (keep group if any evaluation matches status)
        if ($status !== '') {
            $grouped = $grouped->filter(function ($records) use ($status) {
                return $records->contains('STATUS_TR_PKG', $status);
            });
        }

        $currentPage = \Illuminate\Pagination\LengthAwarePaginator::resolveCurrentPage();
        $perPageVal = $perPage ? (int)$perPage : 10;
        $total = $grouped->count();

        $sliced = $grouped->slice(($currentPage - 1) * $perPageVal, $perPageVal);

        $itemsList = [];
        foreach ($sliced as $key => $records) {
            $first = $records->first();
            $dateStr = $first->TGL_TR_PKG ? $first->TGL_TR_PKG->toDateString() : null;

            $evals = $records->map(function ($r) {
                return [
                    'id_tr_pkg' => $r->ID_TR_PKG,
                    'nip_evaluator_pkg' => $r->NIP_EVALUATOR_PKG,
                    'nama_evaluator' => $r->evaluator->NAMA_KARYAWAN ?? $r->NIP_EVALUATOR_PKG,
                    'nilai_akhir_pkg' => $r->NILAI_AKHIR_PKG,
                    'nilai_akhir_pkg_label' => \App\Models\DtTrPkg::getLabel($r->NILAI_AKHIR_PKG),
                    'nilai_akhir_pkg_keterangan' => \App\Models\DtTrPkg::getKeterangan($r->NILAI_AKHIR_PKG),
                    'status_tr_pkg' => $r->STATUS_TR_PKG,
                    'catatan_evaluator' => $r->CATATAN_EVALUATOR,
                ];
            })->values()->toArray();

            $vals = $records->pluck('NILAI_AKHIR_PKG')->filter();
            $avgScore = $vals->count() > 0 ? $vals->avg() : null;

            $itemsList[] = [
                'nip_karyawan' => $first->NIP_KARYAWAN,
                'nama_karyawan' => $first->guru->NAMA_KARYAWAN ?? $first->NIP_KARYAWAN,
                'tgl_tr_pkg' => $dateStr,
                'rata_rata_nilai_akhir' => $avgScore,
                'rata_rata_nilai_akhir_label' => \App\Models\DtTrPkg::getLabel($avgScore),
                'rata_rata_nilai_akhir_keterangan' => \App\Models\DtTrPkg::getKeterangan($avgScore),
                'evaluations' => $evals,
            ];
        }

        if ($request->has('per_page')) {
            $paginator = new \Illuminate\Pagination\LengthAwarePaginator(
                $itemsList,
                $total,
                $perPageVal,
                $currentPage,
                ['path' => $request->url(), 'query' => $request->query()]
            );

            return ApiResponse::success([
                'items' => $paginator->items(),
                'pagination' => [
                    'current_page' => $paginator->currentPage(),
                    'last_page' => $paginator->lastPage(),
                    'per_page' => $paginator->perPage(),
                    'total' => $paginator->total(),
                    'next_page_url' => $paginator->nextPageUrl(),
                    'prev_page_url' => $paginator->previousPageUrl(),
                ]
            ], 'Data PKG berhasil diambil');
        } else {
            $allItemsList = [];
            foreach ($grouped as $key => $records) {
                $first = $records->first();
                $dateStr = $first->TGL_TR_PKG ? $first->TGL_TR_PKG->toDateString() : null;

                $evals = $records->map(function ($r) {
                    return [
                        'id_tr_pkg' => $r->ID_TR_PKG,
                        'nip_evaluator_pkg' => $r->NIP_EVALUATOR_PKG,
                        'nama_evaluator' => $r->evaluator->NAMA_KARYAWAN ?? $r->NIP_EVALUATOR_PKG,
                        'nilai_akhir_pkg' => $r->NILAI_AKHIR_PKG,
                        'nilai_akhir_pkg_label' => \App\Models\DtTrPkg::getLabel($r->NILAI_AKHIR_PKG),
                        'nilai_akhir_pkg_keterangan' => \App\Models\DtTrPkg::getKeterangan($r->NILAI_AKHIR_PKG),
                        'status_tr_pkg' => $r->STATUS_TR_PKG,
                        'catatan_evaluator' => $r->CATATAN_EVALUATOR,
                    ];
                })->values()->toArray();

                $vals = $records->pluck('NILAI_AKHIR_PKG')->filter();
                $avgScore = $vals->count() > 0 ? $vals->avg() : null;

                $allItemsList[] = [
                    'nip_karyawan' => $first->NIP_KARYAWAN,
                    'nama_karyawan' => $first->guru->NAMA_KARYAWAN ?? $first->NIP_KARYAWAN,
                    'tgl_tr_pkg' => $dateStr,
                    'rata_rata_nilai_akhir' => $avgScore,
                    'rata_rata_nilai_akhir_label' => \App\Models\DtTrPkg::getLabel($avgScore),
                    'rata_rata_nilai_akhir_keterangan' => \App\Models\DtTrPkg::getKeterangan($avgScore),
                    'evaluations' => $evals,
                ];
            }

            return ApiResponse::success([
                'items' => $allItemsList,
                'pagination' => null
            ], 'Data PKG berhasil diambil');
        }
    }

    public function show($id_tr_pkg): JsonResponse
    {
        TrPkg::updateStatusMenungguIfPassed();

        $pkg = TrPkg::with('detailPkg.kompetensi')->find($id_tr_pkg);
        if (!$pkg) {
            return ApiResponse::notFound('Data PKG tidak ditemukan');
        }
        return ApiResponse::success(new TrPkgResource($pkg), 'Data PKG berhasil diambil');
    }

    /**
     * Peer reviewer submits an evaluation
     */
    public function store(StorePkgRequest $request): JsonResponse
    {
        TrPkg::updateStatusMenungguIfPassed();

        $data = $request->validated();

        $user = Auth::user();

        // Verifikasi bahwa evaluator ini memang ditugaskan menilai guru tersebut dengan status Menunggu
        $pkg = TrPkg::where('NIP_KARYAWAN', $data['nip_karyawan'])
            ->where('NIP_EVALUATOR_PKG', $user->NIP_KARYAWAN)
            ->where('STATUS_TR_PKG', 'Menunggu')
            ->first();

        if (!$pkg) {
            return ApiResponse::forbidden(
                'Anda tidak memiliki jadwal penilaian aktif (status Menunggu) untuk guru ini, atau penilaian sudah pernah disubmit.'
            );
        }

        DB::beginTransaction();
        try {
            $pkg->update([
                'STATUS_TR_PKG'     => 'Diajukan',
                'CATATAN_EVALUATOR' => $data['catatan_evaluator'] ?? null,
            ]);

            // Hapus detail lama jika ada untuk mencegah duplikasi
            $pkg->detailPkg()->delete();

            $sumWeighted = 0;
            $totalBobot = 0;
            foreach ($data['detail'] as $d) {
                DtTrPkg::create([
                    'ID_TR_PKG'            => $pkg->ID_TR_PKG,
                    'ID_MST_PKG'           => $d['id_mst_pkg'],
                    'NILAI_KOMPETENSI_PKG' => $d['nilai_kompetensi_pkg'],
                ]);
                $mstPkg = \App\Models\MstPkg::find($d['id_mst_pkg']);
                $bobot = $mstPkg ? (float) $mstPkg->BOBOT_KOMPETENSI_PKG : 0;
                $sumWeighted += ($d['nilai_kompetensi_pkg'] * $bobot);
                $totalBobot += $bobot;
            }

            $pkg->NILAI_AKHIR_PKG = $totalBobot > 0 ? ($sumWeighted / $totalBobot) : 0;
            $pkg->save();

            DB::commit();

            $pkg->load('detailPkg.kompetensi');

            return ApiResponse::success(new TrPkgResource($pkg), 'Penilaian PKG berhasil diajukan', 201);
        } catch (\Exception $e) {
            DB::rollBack();
            return ApiResponse::error('Gagal menyimpan penilaian: ' . $e->getMessage(), 500);
        }
    }

    /**
     * Update evaluator's submission (allowed only for the evaluator and before validation)
     */
    public function update(UpdatePkgRequest $request, $id_tr_pkg): JsonResponse
    {
        $pkg = TrPkg::with('detailPkg.kompetensi')->find($id_tr_pkg);
        if (!$pkg) {
            return ApiResponse::notFound('Data PKG tidak ditemukan');
        }

        $user = Auth::user();
        if ($pkg->NIP_EVALUATOR_PKG !== $user->NIP_KARYAWAN) {
            return ApiResponse::forbidden('Anda tidak berhak mengubah penilaian ini');
        }

        if ($pkg->STATUS_TR_PKG && $pkg->STATUS_TR_PKG !== 'submitted') {
            return ApiResponse::forbidden('Penilaian sudah divalidasi dan tidak dapat diubah');
        }

        $data = $request->validated();

        DB::beginTransaction();
        try {
            if (!empty($data['detail'])) {
                $pkg->detailPkg()->delete();
                $sumWeighted = 0;
                $totalBobot = 0;
                foreach ($data['detail'] as $d) {
                    DtTrPkg::create([
                        'ID_TR_PKG'            => $pkg->ID_TR_PKG,
                        'ID_MST_PKG'           => $d['id_mst_pkg'],
                        'NILAI_KOMPETENSI_PKG' => $d['nilai_kompetensi_pkg'],
                    ]);
                    $mstPkg = \App\Models\MstPkg::find($d['id_mst_pkg']);
                    $bobot = $mstPkg ? (float) $mstPkg->BOBOT_KOMPETENSI_PKG : 0;
                    $sumWeighted += ($d['nilai_kompetensi_pkg'] * $bobot);
                    $totalBobot += $bobot;
                }
                $pkg->NILAI_AKHIR_PKG = $totalBobot > 0 ? ($sumWeighted / $totalBobot) : 0;
                $pkg->save();
            }

            DB::commit();
            $pkg->load('detailPkg.kompetensi');

            return ApiResponse::success(new TrPkgResource($pkg), 'Penilaian PKG berhasil diperbarui');
        } catch (\Exception $e) {
            DB::rollBack();
            return ApiResponse::error('Gagal memperbarui penilaian: ' . $e->getMessage(), 500);
        }
    }

    public function sign(Request $request, $id_tr_pkg): JsonResponse
    {
        $pkg = TrPkg::find($id_tr_pkg);
        if (!$pkg) {
            return ApiResponse::notFound('Data PKG tidak ditemukan');
        }

        if ($pkg->STATUS_TR_PKG !== 'Divalidasi') {
            return ApiResponse::error('Hanya penilaian dengan status Divalidasi yang dapat ditandatangani', 400);
        }

        $pkg->update([
            'STATUS_TR_PKG' => 'Ditandatangani',
        ]);

        return ApiResponse::success($pkg, 'PKG berhasil ditandatangani');
    }

    /**
     * View aggregated result for a teacher.
     * Digunakan oleh validasi PKG (Kepala Sekolah) dan endpoint result umum.
     */
    public function result(Request $request, $nip_karyawan): JsonResponse
    {
        $nip_karyawan = (string) $nip_karyawan; // cast — route parameter may be parsed as int

        // Eager load kompetensi agar detail penilaian (nama kompetensi) tersedia.
        $query = TrPkg::with(['detailPkg.kompetensi', 'evaluator'])->where('NIP_KARYAWAN', $nip_karyawan);

        $tanggal = $request->query('tanggal');
        if ($tanggal) {
            $query->whereDate('TGL_TR_PKG', $tanggal);
        } else {
            $latestDate = TrPkg::where('NIP_KARYAWAN', $nip_karyawan)
                ->orderBy('TGL_TR_PKG', 'desc')
                ->value('TGL_TR_PKG');
            if ($latestDate) {
                $query->whereDate('TGL_TR_PKG', $latestDate);
            }
        }

        $items = $query->get();
        if ($items->isEmpty()) {
            return ApiResponse::success([
                'items'      => [],
                'pagination' => null
            ], 'Data tidak ditemukan');
        }

        $evaluations = $items->map(function ($item) {
            $statusParts = explode('#', $item->STATUS_TR_PKG ?? '');
            $status = $statusParts[0];
            $alasan = $statusParts[1] ?? null;

            return [
                'id_tr_pkg'         => $item->ID_TR_PKG,
                'nip_evaluator'     => (string) $item->NIP_EVALUATOR_PKG,
                'nama_evaluator'    => $item->evaluator?->NAMA_KARYAWAN ?? null,
                'nilai_akhir'       => $item->NILAI_AKHIR_PKG,
                'nilai_akhir_label' => \App\Models\DtTrPkg::getLabel($item->NILAI_AKHIR_PKG),
                'nilai_akhir_keterangan' => \App\Models\DtTrPkg::getKeterangan($item->NILAI_AKHIR_PKG),
                'status'            => $status,
                'alasan_penolakan'  => $alasan,
                'catatan_evaluator' => $item->CATATAN_EVALUATOR,
                'tgl_tr_pkg'        => $item->TGL_TR_PKG?->toDateString(),
                'detail' => $item->detailPkg->map(function ($d) {
                    return [
                        'id_dt_tr_pkg'         => $d->id_dt_tr_pkg,
                        'id_mst_pkg'           => $d->ID_MST_PKG,
                        'nama_kompetensi'      => $d->kompetensi?->NAMA_KOMPETENSI_PKG,
                        'jenis_kompetensi'     => $d->kompetensi?->JENIS_KOMPETENSI_PKG,
                        'nilai_kompetensi_pkg' => $d->NILAI_KOMPETENSI_PKG,
                        'nilai_kompetensi_pkg_label' => \App\Models\DtTrPkg::getLabel($d->NILAI_KOMPETENSI_PKG),
                        'nilai_kompetensi_pkg_keterangan' => \App\Models\DtTrPkg::getKeterangan($d->NILAI_KOMPETENSI_PKG),
                        'is_valid_pkg'         => $d->IS_VALID_PKG,
                    ];
                }),
            ];
        });

        $final = null;
        $vals = $evaluations->pluck('nilai_akhir')->filter();
        if ($vals->count() >= 2) {
            $final = $vals->avg();
        }

        return ApiResponse::success([
            'evaluations' => $evaluations,
            'final' => $final,
            'final_label' => \App\Models\DtTrPkg::getLabel($final),
            'final_keterangan' => \App\Models\DtTrPkg::getKeterangan($final)
        ], 'Hasil PKG diambil');
    }

    /**
     * Get list of teachers (karyawan with jabatan_fungsional like 'Guru')
     * Accessible by any authenticated user (e.g. Waka Kurikulum)
     */
    public function teachers(Request $request): JsonResponse
    {
        $filter = $request->query('filter', '');

        $query = \App\Models\Karyawan::where('JABATAN_FUNGSIONAL', 'like', '%Guru%')
            ->where('IS_DELETE', false)
            ->select('NIP_KARYAWAN', 'NAMA_KARYAWAN', 'JABATAN_FUNGSIONAL');

        if ($filter !== '') {
            $query->where(function ($q) use ($filter) {
                $q->where('NIP_KARYAWAN', 'like', "%$filter%")
                  ->orWhere('NAMA_KARYAWAN', 'like', "%$filter%");
            });
        }

        $items = $query->orderBy('NAMA_KARYAWAN')->get();

        return ApiResponse::success($items->values(), 'Daftar guru berhasil diambil');
    }

    /**
     * Get all mst_pkg items for the PKG assessment form.
     * Accessible to any authenticated user — no mst_pkg_read required.
     * This prevents Guru from depending on localStorage cache.
     */
    public function getMstItems(): JsonResponse
    {
        $items = \App\Models\MstPkg::orderBy('ID_MST_PKG')->get([
            'ID_MST_PKG',
            'NAMA_KOMPETENSI_PKG',
            'JENIS_KOMPETENSI_PKG',
            'BOBOT_KOMPETENSI_PKG',
        ]);

        return ApiResponse::success(
            \App\Http\Resources\MstPkgResource::collection($items),
            'Item PKG berhasil diambil'
        );
    }

    /**
     * Get PKG history submitted BY the current logged-in user (as evaluator)
     */
    public function myHistory(Request $request): JsonResponse
    {
        $user   = Auth::user();
        $filter = $request->query('filter', '');

        $query = TrPkg::with(['guru'])
            ->where('NIP_EVALUATOR_PKG', $user->NIP_KARYAWAN)
            ->when($filter !== '', function ($q) use ($filter) {
                $q->where(function ($inner) use ($filter) {
                    $inner->where('NIP_KARYAWAN', 'like', "%$filter%")
                          ->orWhereHas('guru', fn($gq) => $gq->where('NAMA_KARYAWAN', 'like', "%$filter%"));
                });
            })
            ->orderBy('ID_TR_PKG', 'desc');

        $items = $query->get()->map(function ($item) {
            $statusParts = explode('#', $item->STATUS_TR_PKG ?? '');
            $status = $statusParts[0];
            $alasan = $statusParts[1] ?? null;

            return [
                'id_tr_pkg'         => $item->ID_TR_PKG,
                'nip_karyawan'      => (string) $item->NIP_KARYAWAN,
                'nama_karyawan'     => $item->guru?->NAMA_KARYAWAN ?? null,
                'nip_evaluator_pkg' => (string) $item->NIP_EVALUATOR_PKG,
                'tgl_tr_pkg'        => $item->TGL_TR_PKG?->toDateString(),
                'nilai_akhir_pkg'   => $item->NILAI_AKHIR_PKG,
                'nilai_akhir_pkg_label' => \App\Models\DtTrPkg::getLabel($item->NILAI_AKHIR_PKG),
                'nilai_akhir_pkg_keterangan' => \App\Models\DtTrPkg::getKeterangan($item->NILAI_AKHIR_PKG),
                'status_tr_pkg'     => $status,
                'catatan_evaluator' => $item->CATATAN_EVALUATOR,
                'alasan_penolakan'  => $alasan,
            ];
        });

        return ApiResponse::success($items->values(), 'Riwayat PKG berhasil diambil');
    }

    // =========================================================
    // REAL SCHEDULE DATA — Jadwal Mengajar Guru dari Lesson Plan
    // Mengambil data dari DtJurnalGuru → JurnalMengajar untuk mendapatkan NIP guru
    // dan dari TrLessonPlan untuk status 'validated'.
    // Key: nip_karyawan, Value: array of lesson slots
    // =========================================================

    /**
     * Ambil jadwal mengajar riil dari database berdasarkan RENTANG MINGGU dari tanggal yang dipilih.
     * Sistem mendeteksi Senin–Minggu dari minggu tersebut, lalu menarik semua jurnal
     * yang lesson plan-nya berstatus 'validated'.
     *
     * Contoh: tanggal '2026-05-25' (Senin) → mencari jurnal dari 2026-05-25 s/d 2026-05-31.
     *
     * @param  string $date Format: Y-m-d (tanggal mana pun dalam minggu yang dimaksud)
     * @return array<string, list<array{hari: string, jam: string, kelas: string}>>
     */
    private function getRealSchedules(string $date): array
    {
        $dayMap = [
            0 => 'Minggu',
            1 => 'Senin',
            2 => 'Selasa',
            3 => 'Rabu',
            4 => 'Kamis',
            5 => 'Jumat',
            6 => 'Sabtu',
        ];

        // Hitung Senin dan Minggu dari minggu yang mengandung $date
        $ts        = strtotime($date);
        $dayOfWeek = (int) date('w', $ts); // 0=Minggu, 1=Senin, ..., 6=Sabtu
        // Offset ke Senin (jika Minggu (0), mundur 6 hari; selain itu mundur (dayOfWeek-1) hari)
        $offsetToMonday = $dayOfWeek === 0 ? -6 : 1 - $dayOfWeek;
        $weekStart = date('Y-m-d', strtotime("{$offsetToMonday} days", $ts)); // Senin
        $weekEnd   = date('Y-m-d', strtotime('+6 days', strtotime($weekStart))); // Minggu

        // Ambil semua detail jurnal dalam SATU MINGGU yang lesson plan-nya validated.
        // Gunakan eager load agar tidak terjadi N+1.
        $detailRows = DtJurnalGuru::with([
                'jurnalMengajar:ID_JURNAL_MENGAJAR,NIP_KARYAWAN,KETUGASAN_GURU',
                'lessonPlan:ID_LESSON_PLAN,STATUS_LESSON_PLAN,MATERI_PELAJARAN',
            ])
            ->whereBetween('DT_TGL_JURNAL_GURU', [$weekStart, $weekEnd])
            ->whereHas('lessonPlan', fn ($q) => $q->where('STATUS_LESSON_PLAN', 'validated'))
            ->whereNotNull('DT_WAKTU_MULAI_GURU')
            ->whereNotNull('DT_WAKTU_SELESAI_GURU')
            ->get();

        // Susun ke dalam format:
        // ['nip_karyawan' => [['hari' => ..., 'jam' => ..., 'kelas' => ...], ...]]
        // Slot key dibuat unik per hari supaya bentrok hanya terjadi di hari & jam yang sama.
        $schedules = [];

        foreach ($detailRows as $row) {
            $nip = (string) ($row->jurnalMengajar?->NIP_KARYAWAN ?? '');
            if ($nip === '') continue;

            $tglRow     = $row->DT_TGL_JURNAL_GURU instanceof \Carbon\Carbon
                          ? $row->DT_TGL_JURNAL_GURU->toDateString()
                          : (string) $row->DT_TGL_JURNAL_GURU;
            $hariRow    = $dayMap[(int) date('w', strtotime($tglRow))] ?? 'Senin';
            $jamMulai   = substr((string) $row->DT_WAKTU_MULAI_GURU, 0, 5);  // 'HH:MM'
            $jamSelesai = substr((string) $row->DT_WAKTU_SELESAI_GURU, 0, 5); // 'HH:MM'
            $kelas      = $row->jurnalMengajar?->KETUGASAN_GURU
                          ?? $row->lessonPlan?->MATERI_PELAJARAN
                          ?? '-';

            $schedules[$nip][] = [
                'hari'  => $hariRow,
                'jam'   => $jamMulai . ' - ' . $jamSelesai,
                'kelas' => $kelas,
            ];
        }

        return $schedules;
    }

    /**
     * Kembalikan semua slot jadwal milik target guru beserta evaluator yang tersedia
     * (tidak sedang mengajar di slot tersebut). Digunakan oleh UI Edit di frontend.
     * GET /api/pkg/available-evaluators/{nip_karyawan}
     */
    public function availableEvaluators(string $nipTarget): JsonResponse
    {
        // Gunakan tanggal aktif PKG (scheduled) agar jadwal mingguan yang dicek relevan.
        // Jika tidak ada PKG aktif, fallback ke hari ini.
        $activeDate = TrPkg::whereIn('STATUS_TR_PKG', ['scheduled', 'submitted'])
            ->orderBy('TGL_TR_PKG', 'desc')
            ->value('TGL_TR_PKG');
        $date = $activeDate
            ? (is_string($activeDate) ? $activeDate : $activeDate->toDateString())
            : now()->toDateString();

        // getRealSchedules sekarang mengembalikan jadwal sepekan penuh
        $realSchedules = $this->getRealSchedules($date);

        // Ambil semua guru dari DB (sebagai calon evaluator)
        $allGuru = \App\Models\Karyawan::whereHas('jabatanStr', fn($q) =>
            $q->where('DESKRIPSI_JABATAN', 'Guru')
        )->get(['NIP_KARYAWAN', 'NAMA_KARYAWAN']);

        // Guru tanpa jadwal di minggu ini tidak bisa diobservasi — kembalikan error
        $targetSlots = $realSchedules[$nipTarget] ?? [];
        if (empty($targetSlots)) {
            return ApiResponse::error(
                'Guru ini tidak memiliki jadwal mengajar yang tervalidasi di minggu ini, sehingga tidak dapat diobservasi.',
                422
            );
        }

        // Untuk setiap slot milik target, cari evaluator yang bebas di slot tersebut
        $result = array_map(function ($slot) use ($realSchedules, $allGuru, $nipTarget) {
            $slotKey = $slot['hari'] . '|' . $slot['jam'];

            $availableEvals = $allGuru->filter(function ($guru) use ($realSchedules, $slotKey, $nipTarget) {
                $nip = (string) $guru->NIP_KARYAWAN;
                if ($nip === $nipTarget) return false; // Guru tidak menilai dirinya sendiri

                $theirSlots = $realSchedules[$nip] ?? [];
                foreach ($theirSlots as $s) {
                    if (($s['hari'] . '|' . $s['jam']) === $slotKey) return false; // Bentrok
                }
                return true;
            })->values()->map(fn($g) => [
                'nip_karyawan'  => (string) $g->NIP_KARYAWAN,
                'nama_karyawan' => $g->NAMA_KARYAWAN,
            ])->values()->toArray();

            return [
                'slot_key'             => $slotKey,
                'label'                => $slot['hari'] . ', ' . $slot['jam'] . ' (' . $slot['kelas'] . ')',
                'hari'                 => $slot['hari'],
                'jam'                  => $slot['jam'],
                'kelas'                => $slot['kelas'],
                'available_evaluators' => $availableEvals,
            ];
        }, $targetSlots);

        return ApiResponse::success($result, 'Evaluator tersedia berhasil diambil');
    }

    /**
     * Randomize PKG schedule based on lesson plan (mock).
     * Algoritma: group guru by slot → untuk tiap guru, cari evaluator yang bebas di slot tersebut
     * → shuffle available evaluators → sliding window assign.
     * POST /api/pkg/randomize
     */
    public function randomize(Request $request): JsonResponse
    {
        $request->validate(['randomized_date' => 'required|date']);

        // Blokir jika masih ada evaluasi aktif
        if ($this->isRandomizerBlocked()) {
            return ApiResponse::error(
                'Tidak dapat merandom ulang jadwal. Masih ada evaluasi yang disubmit atau ditolak dan belum selesai divalidasi.',
                422
            );
        }

        // 1. Ambil semua guru dari DB
        $allGuru = \App\Models\Karyawan::whereHas('jabatanStr', function ($q) {
            $q->where('DESKRIPSI_JABATAN', 'Guru');
        })->get(['NIP_KARYAWAN', 'NAMA_KARYAWAN']);

        if ($allGuru->isEmpty()) {
            return ApiResponse::error('Belum ada data guru di sistem.', 422);
        }

        // 2. Ambil jadwal riil sepekan penuh dari lesson plan yang sudah divalidasi.
        //    Cari slot TERBAIK untuk setiap guru (slot = hari + jam mengajar dalam minggu itu)
        //    "Terbaik" = slot yang jumlah evaluator tersedia (bebas di jam itu) paling banyak.
        $mockSchedules = $this->getRealSchedules($request->input('randomized_date'));

        // Kumpulkan guru yang MEMILIKI jadwal di minggu ini sebagai target evaluasi.
        // Guru tanpa jadwal DIKECUALIKAN dari target (tidak bisa diobservasi jika tidak mengajar),
        // namun mereka tetap diikutsertakan sebagai calon evaluator di pool sliding window.
        $guruWithSlot = $allGuru->map(function ($guru) use ($mockSchedules, $allGuru) {
            $nip   = (string) $guru->NIP_KARYAWAN;
            $slots = $mockSchedules[$nip] ?? [];

            if (empty($slots)) {
                // Guru tanpa jadwal minggu ini — dikecualikan dari target, kembalikan null
                return null;
            }

            // Scoring: hitung evaluator tersedia untuk setiap slot yang dimiliki target,
            // lalu pilih slot dengan evaluator terbanyak sebagai slot observasi terbaik.
            $bestSlot  = null;
            $bestScore = -1;

            foreach ($slots as $slot) {
                $slotKey = $slot['hari'] . '|' . $slot['jam'];

                // Hitung guru lain yang TIDAK mengajar di slot ini (= available sebagai evaluator)
                $availableCount = $allGuru->filter(function ($other) use ($mockSchedules, $slotKey, $nip) {
                    $otherNip = (string) $other->NIP_KARYAWAN;
                    if ($otherNip === $nip) return false; // Diri sendiri tidak dihitung

                    $otherSlots = $mockSchedules[$otherNip] ?? [];
                    foreach ($otherSlots as $s) {
                        if (($s['hari'] . '|' . $s['jam']) === $slotKey) return false; // Bentrok
                    }
                    return true;
                })->count();

                if ($availableCount > $bestScore) {
                    $bestScore = $availableCount;
                    $bestSlot  = $slot;
                }
            }

            return [
                'nip_karyawan'    => $nip,
                'nama_karyawan'   => $guru->NAMA_KARYAWAN,
                'slot_key'        => $bestSlot['hari'] . '|' . $bestSlot['jam'],
                'jadwal_label'    => $bestSlot['hari'] . ', ' . $bestSlot['jam'] . ' (' . $bestSlot['kelas'] . ')',
                'evaluator_count' => $bestScore,
            ];
        })->filter()->values()->toArray(); // filter() membuang null (guru tanpa jadwal)

        if (empty($guruWithSlot)) {
            return ApiResponse::error(
                'Tidak ada guru dengan jadwal mengajar yang tervalidasi di minggu yang dipilih.',
                422
            );
        }

        // 3. Kelompokkan guru by slot_key yang sudah optimal
        $grouped = collect($guruWithSlot)->groupBy('slot_key');

        // 4. Sliding window per grup slot (Pure Sliding Window):
        //    Semua target dijamin memiliki jadwal (guru tanpa jadwal sudah difilter di atas).
        //    Target & pool sudah terpisah secara alami (target sedang mengajar di slot tsb,
        //    pool berisi guru yang bebas di slot tsb — termasuk guru tanpa jadwal minggu ini).
        //    → Tidak ada risiko self-evaluation, pointer maju tepat 2 langkah per guru.
        $result = [];
        $nomor  = 1;

        foreach ($grouped as $slotKey => $targetsInSlot) {
            $targets = $targetsInSlot->values()->toArray();

            // Pool evaluator = semua guru yang TIDAK mengajar di slotKey ini
            // (termasuk guru tanpa jadwal sama sekali minggu ini — mereka bebas menilai)
            $pool = $allGuru->filter(function ($other) use ($mockSchedules, $slotKey) {
                $otherNip   = (string) $other->NIP_KARYAWAN;
                $theirSlots = $mockSchedules[$otherNip] ?? [];
                foreach ($theirSlots as $s) {
                    if (($s['hari'] . '|' . $s['jam']) === $slotKey) return false;
                }
                return true;
            })->map(fn($g) => [
                'nip_karyawan'  => (string) $g->NIP_KARYAWAN,
                'nama_karyawan' => $g->NAMA_KARYAWAN,
            ])->values()->toArray();

            shuffle($pool);
            $total = count($pool);
            $ptr   = 0;

            foreach ($targets as $target) {
                $val1 = $total > 0 ? $pool[$ptr % $total]       : null;
                $val2 = $total > 1 ? $pool[($ptr + 1) % $total] : null;
                $ptr += 2;

                $result[] = [
                    'nomor_urut'         => $nomor++,
                    'nip_karyawan'       => $target['NIP_KARYAWAN'],
                    'nama_karyawan'      => $target['nama_karyawan'],
                    'jadwal_observasi'   => $target['jadwal_label'],
                    'evaluator_1_nip'    => $val1['NIP_KARYAWAN'] ?? '',
                    'evaluator_1'        => $val1['nama_karyawan'] ?? '-',
                    'evaluator_2_nip'    => $val2['NIP_KARYAWAN'] ?? '',
                    'evaluator_2'        => $val2['nama_karyawan'] ?? '-',
                    'evaluator_1_locked' => false,
                    'evaluator_2_locked' => false,
                ];
            }
        }


        // 5. Simpan ke DB dalam satu transaksi — jika ada error di tengah jalan,
        //    seluruh perubahan dibatalkan (rollback) dan jadwal lama kembali utuh.
        DB::transaction(function () use ($result, $request) {
            // Hapus jadwal scheduled lama dulu
            TrPkg::where('STATUS_TR_PKG', 'scheduled')->delete();

            foreach ($result as $item) {
                if (!empty($item['evaluator_1_nip'])) {
                    TrPkg::create([
                        'NIP_KARYAWAN'      => $item['NIP_KARYAWAN'],
                        'NIP_EVALUATOR_PKG' => $item['evaluator_1_nip'],
                        'TGL_TR_PKG'        => $request->input('randomized_date'),
                        'STATUS_TR_PKG'     => 'scheduled',
                    ]);
                }
                if (!empty($item['evaluator_2_nip'])) {
                    TrPkg::create([
                        'NIP_KARYAWAN'      => $item['NIP_KARYAWAN'],
                        'NIP_EVALUATOR_PKG' => $item['evaluator_2_nip'],
                        'TGL_TR_PKG'        => $request->input('randomized_date'),
                        'STATUS_TR_PKG'     => 'scheduled',
                    ]);
                }
            }
        });

        return ApiResponse::success([
            'randomizedGuruList' => $result,
            'randomized_date'    => $request->input('randomized_date'),
            'randomized_by'      => Auth::user()->NAMA_KARYAWAN ?? 'Sistem',
            'created_at'         => now(),
            'can_random'         => true,
            'lock_reason'        => null,
        ], 'Jadwal PKG berhasil diacak dan disimpan', 201);
    }

    /**
     * Save the randomized PKG schedule to the database (called by Waka Kurikulum)
     */
    public function saveSchedule(Request $request): JsonResponse
    {
        $request->validate([
            'schedule_data'   => 'required|array',
            'randomized_date' => 'required|date',
        ]);

        // Blokir random jika ada evaluasi yang sudah disubmit dan belum selesai ditandatangani,
        // ATAU jika sebagian sudah divalidasi tapi sebagian masih scheduled (belum semua selesai).
        $hasActive = $this->isRandomizerBlocked();
        if ($hasActive) {
            return ApiResponse::error(
                'Tidak dapat merandom ulang jadwal. Masih ada evaluasi yang sudah disubmit oleh guru dan belum sepenuhnya ditandatangani oleh Kepala Sekolah. Selesaikan proses validasi terlebih dahulu.',
                422
            );
        }

        // Simpan dalam satu transaksi — rollback otomatis jika terjadi error di tengah insert.
        DB::transaction(function () use ($request) {
            // Hapus jadwal scheduled lama dulu
            TrPkg::where('STATUS_TR_PKG', 'scheduled')->delete();

            foreach ($request->input('schedule_data') as $item) {
                $nipKaryawan    = (string) ($item['NIP_KARYAWAN'] ?? '');
                $evaluator1Nip  = (string) ($item['evaluator_1_nip'] ?? '');
                $evaluator2Nip  = (string) ($item['evaluator_2_nip'] ?? '');

                if (!empty($evaluator1Nip)) {
                    TrPkg::create([
                        'NIP_KARYAWAN'      => $nipKaryawan,
                        'NIP_EVALUATOR_PKG' => $evaluator1Nip,
                        'TGL_TR_PKG'        => $request->input('randomized_date'),
                        'STATUS_TR_PKG'     => 'scheduled'
                    ]);
                }
                if (!empty($evaluator2Nip)) {
                    TrPkg::create([
                        'NIP_KARYAWAN'      => $nipKaryawan,
                        'NIP_EVALUATOR_PKG' => $evaluator2Nip,
                        'TGL_TR_PKG'        => $request->input('randomized_date'),
                        'STATUS_TR_PKG'     => 'scheduled'
                    ]);
                }
            }
        });

        return ApiResponse::success(null, 'Jadwal PKG berhasil disimpan', 201);
    }

    /**
     * Get the latest randomized PKG schedule from the database.
     */
    public function getSchedule(): JsonResponse
    {
        // Ambil semua record aktif (scheduled + yang sedang di-submit)
        // agar baris dengan 1 validator sudah submit & 1 belum tetap tampil utuh.
        $activeRecords = TrPkg::with(['guru', 'evaluator'])
            ->whereIn('STATUS_TR_PKG', ['scheduled', 'submitted'])
            ->orderBy('ID_TR_PKG')
            ->get();

        if ($activeRecords->isEmpty()) {
            return ApiResponse::success(null, 'Belum ada jadwal PKG aktif yang tersimpan');
        }

        $date    = $activeRecords->first()->TGL_TR_PKG?->toDateString();
        $grouped = $activeRecords->groupBy('NIP_KARYAWAN');

        $LOCKED = ['submitted'];

        $scheduleData = [];
        $nomor = 1;

        // Ambil jadwal riil berdasarkan tanggal aktif PKG
        $realSchedules = $this->getRealSchedules($date);

        foreach ($grouped as $nipKaryawan => $items) {
            $evals    = $items->values();
            $guruName = $evals->get(0)->guru->NAMA_KARYAWAN ?? $nipKaryawan;

            $eval1 = $evals->get(0);
            $eval2 = $evals->get(1);

            // Ambil jadwal observasi dari data riil
            $nipStr  = (string) $nipKaryawan;
            $slots   = $realSchedules[$nipStr] ?? [];
            $slot    = count($slots) > 0 ? $slots[0] : ['hari' => 'Fleksibel', 'jam' => '-', 'kelas' => '-'];
            $jadwalLabel = $slot['hari'] . ', ' . $slot['jam'] . ' (' . $slot['kelas'] . ')';

            $scheduleData[] = [
                'nomor_urut'           => $nomor++,
                'nip_karyawan'         => $nipStr,
                'nama_karyawan'        => $guruName,
                'jadwal_observasi'     => $jadwalLabel,
                'evaluator_1_nip'      => (string) ($eval1?->NIP_EVALUATOR_PKG ?? ''),
                'evaluator_1'          => $eval1?->evaluator?->NAMA_KARYAWAN ?? '-',
                'evaluator_1_locked'   => $eval1 ? in_array($eval1->STATUS_TR_PKG, $LOCKED) : false,
                'evaluator_2_nip'      => (string) ($eval2?->NIP_EVALUATOR_PKG ?? ''),
                'evaluator_2'          => $eval2?->evaluator?->NAMA_KARYAWAN ?? '-',
                'evaluator_2_locked'   => $eval2 ? in_array($eval2->STATUS_TR_PKG, $LOCKED) : false,
            ];
        }

        // Cek apakah random diperbolehkan
        $hasActiveEval  = $this->isRandomizerBlocked();
        $canRandom      = !$hasActiveEval;
        $lockReason     = $hasActiveEval
            ? 'Random tidak dapat dilakukan. Masih ada evaluasi yang disubmit guru dan belum sepenuhnya ditandatangani Kepala Sekolah.'
            : null;

        return ApiResponse::success([
            'randomizedGuruList' => $scheduleData,
            'randomized_date'    => $date,
            'randomized_by'      => 'Sistem',
            'created_at'         => now(),
            'can_random'         => $canRandom,
            'lock_reason'        => $lockReason,
        ], 'Jadwal PKG berhasil diambil');
    }

    /**
     * Memperbarui evaluator 1 dan 2 secara manual dari halaman Waka Kurikulum.
     */
    public function updateScheduleEvaluator(Request $request, $nip_karyawan): JsonResponse
    {
        $request->validate([
            'evaluator_1_nip' => 'nullable|string',
            'evaluator_2_nip' => 'nullable|string',
        ]);

        $evaluator1Nip = $request->input('evaluator_1_nip');
        $evaluator2Nip = $request->input('evaluator_2_nip');

        if ($nip_karyawan === $evaluator1Nip || $nip_karyawan === $evaluator2Nip) {
            return ApiResponse::error('Guru tidak boleh menilai dirinya sendiri', 400);
        }

        if ($evaluator1Nip && $evaluator1Nip === $evaluator2Nip) {
            return ApiResponse::error('Evaluator 1 dan Evaluator 2 harus berbeda', 400);
        }

        $activeRecords = TrPkg::where('NIP_KARYAWAN', $nip_karyawan)
            ->whereIn('STATUS_TR_PKG', ['scheduled', 'submitted'])
            ->orderBy('ID_TR_PKG')
            ->get();

        if ($activeRecords->isEmpty()) {
            return ApiResponse::error('Jadwal PKG tidak ditemukan', 404);
        }

        $eval1 = $activeRecords->get(0);
        $eval2 = $activeRecords->get(1);
        $LOCKED = ['submitted'];

        // Update evaluator 1 jika belum terkunci
        if ($eval1 && !in_array($eval1->STATUS_TR_PKG, $LOCKED)) {
            if (empty($evaluator1Nip)) {
                TrPkg::where('ID_TR_PKG', $eval1->ID_TR_PKG)->delete();
            } else {
                TrPkg::where('ID_TR_PKG', $eval1->ID_TR_PKG)->update([
                    'NIP_EVALUATOR_PKG' => $evaluator1Nip
                ]);
            }
        }

        // Update evaluator 2 jika belum terkunci
        if ($eval2) {
            if (!in_array($eval2->STATUS_TR_PKG, $LOCKED)) {
                if (empty($evaluator2Nip)) {
                    TrPkg::where('ID_TR_PKG', $eval2->ID_TR_PKG)->delete();
                } else {
                    TrPkg::where('ID_TR_PKG', $eval2->ID_TR_PKG)->update([
                        'NIP_EVALUATOR_PKG' => $evaluator2Nip
                    ]);
                }
            }
        } else {
            // Jika evaluator 2 sebelumnya kosong tapi sekarang diisi
            if (!empty($evaluator2Nip)) {
                TrPkg::create([
                    'NIP_KARYAWAN'      => $nip_karyawan,
                    'NIP_EVALUATOR_PKG' => $evaluator2Nip,
                    'TGL_TR_PKG'        => $eval1->TGL_TR_PKG,
                    'STATUS_TR_PKG'     => 'scheduled'
                ]);
            }
        }

        return ApiResponse::success(null, 'Evaluator berhasil diperbarui');
    }

    // =========================================================================
    // FITUR VALIDASI PKG KEPALA SEKOLAH
    // -------------------------------------------------------------------------
    // Catatan penyesuaian:
    //   - Model  : TrPkg  (pastikan sesuai dengan nama model di project Anda)
    //   - Kolom status : 'STATUS_TR_PKG' (sesuaikan jika nama kolom berbeda)
    //   - Nilai status "Ditandatangani" adalah string literal — TIDAK ada barcode,
    //     upload gambar, atau PDF signature. Hanya UPDATE nilai kolom status.
    //   - Kolom validator : 'NIP_VALIDATOR_PKG' (sesuaikan jika berbeda)
    // =========================================================================

    /**
     * [KEPALA SEKOLAH] Daftar guru unik yang PKG-nya sudah di-submit
     * dan siap untuk ditandatangani.
     *
     * Mengelompokkan data tr_pkg berdasarkan nip_karyawan (guru),
     * hanya menampilkan guru yang minimal memiliki 1 record PKG
     * dengan status 'submitted' atau 'validated'.
     */
    public function validasiIndex(Request $request): JsonResponse
    {
        // Ambil daftar guru unik yang memiliki PKG dengan status Diajukan, Divalidasi, atau Ditandatangani
        $query = TrPkg::with(['guru'])
            ->whereIn('STATUS_TR_PKG', ['Diajukan', 'Divalidasi', 'Ditandatangani'])
            ->orderBy('NIP_KARYAWAN');

        // Filter opsional berdasarkan nama atau NIP guru.
        $filter = $request->query('filter', '');
        if ($filter !== '') {
            $query->where(function ($q) use ($filter) {
                $q->where('tr_pkg.NIP_KARYAWAN', 'like', "%$filter%")
                  ->orWhereHas('guru', fn($gq) => $gq->where('NAMA_KARYAWAN', 'like', "%$filter%"));
            });
        }

        $allPkg = $query->get();

        if ($allPkg->isEmpty()) {
            return ApiResponse::success([], 'Belum ada PKG yang siap divalidasi');
        }

        $grouped = $allPkg->groupBy('NIP_KARYAWAN')->map(function ($items, $nip) {
            $nip   = (string) $nip;
            $first = $items->first();

            $jumlahDivalidasi = $items->whereIn('STATUS_TR_PKG', ['Divalidasi', 'Ditandatangani'])->count();
            $jumlahPending    = $items->where('STATUS_TR_PKG', 'Diajukan')->count();

            return [
                'nip_karyawan'           => $nip,
                'nama_karyawan'          => $first->guru->NAMA_KARYAWAN ?? $nip,
                'jumlah_evaluasi'        => $items->count(),
                'jumlah_ditandatangani'  => $jumlahDivalidasi,
                'jumlah_pending'         => $jumlahPending,
                'rata_rata_nilai'        => $items->whereNotNull('NILAI_AKHIR_PKG')->avg('NILAI_AKHIR_PKG'),
                'rata_rata_nilai_label'  => \App\Models\DtTrPkg::getLabel($items->whereNotNull('NILAI_AKHIR_PKG')->avg('NILAI_AKHIR_PKG')),
                'rata_rata_nilai_keterangan' => \App\Models\DtTrPkg::getKeterangan($items->whereNotNull('NILAI_AKHIR_PKG')->avg('NILAI_AKHIR_PKG')),
                'semua_ditandatangani'   => $jumlahPending === 0,
                'pkg_ids'                => $items->pluck('ID_TR_PKG'),
            ];
        })->values();

        return ApiResponse::success($grouped, 'Daftar PKG berhasil diambil');
    }

    /**
     * [KEPALA SEKOLAH] Memvalidasi pengajuan PKG.
     * Mengubah status_tr_pkg menjadi 'Divalidasi'.
     */
    public function validasiSign(Request $request, $id_tr_pkg): JsonResponse
    {
        $pkg = TrPkg::find($id_tr_pkg);

        if (!$pkg) {
            return ApiResponse::notFound('Data PKG tidak ditemukan');
        }

        if ($pkg->STATUS_TR_PKG === 'Divalidasi') {
            return ApiResponse::error('PKG ini sudah divalidasi sebelumnya', 422);
        }

        if ($pkg->STATUS_TR_PKG === 'Ditandatangani') {
            return ApiResponse::error('PKG ini sudah ditandatangani sebelumnya', 422);
        }

        if ($pkg->STATUS_TR_PKG !== 'Diajukan') {
            return ApiResponse::error(
                'PKG belum diajukan oleh evaluator, tidak dapat divalidasi',
                422
            );
        }

        $user = Auth::user();

        $pkg->update([
            'STATUS_TR_PKG'     => 'Divalidasi',
            'NIP_VALIDATOR_PKG' => $user->NIP_KARYAWAN,
        ]);

        return ApiResponse::success(
            [
                'id_tr_pkg'      => $pkg->ID_TR_PKG,
                'status_tr_pkg'  => $pkg->STATUS_TR_PKG,
                'nip_validator'  => $pkg->NIP_VALIDATOR_PKG,
            ],
            'PKG berhasil divalidasi oleh Kepala Sekolah'
        );
    }

    /**
     * [KEPALA SEKOLAH] Menolak PKG.
     * Mengubah status_tr_pkg menjadi 'Ditolak'.
     */
    public function validasiReject(Request $request, $id_tr_pkg): JsonResponse
    {
        $pkg = TrPkg::find($id_tr_pkg);

        if (!$pkg) {
            return ApiResponse::notFound('Data PKG tidak ditemukan');
        }

        if ($pkg->STATUS_TR_PKG === 'Ditandatangani') {
            return ApiResponse::error('PKG ini sudah ditandatangani dan tidak dapat ditolak', 422);
        }

        if (!in_array($pkg->STATUS_TR_PKG, ['Diajukan', 'Divalidasi'])) {
            return ApiResponse::error(
                'PKG belum diajukan atau divalidasi, tidak dapat ditolak',
                422
            );
        }

        $user = Auth::user();
        $alasan = $request->input('ALASAN_PENOLAKAN');

        $status = 'Ditolak';
        if (!empty($alasan)) {
            $status .= '#' . $alasan;
        }

        $pkg->update([
            'STATUS_TR_PKG'     => $status,
            'NIP_VALIDATOR_PKG' => $user->NIP_KARYAWAN,
        ]);

        return ApiResponse::success(
            [
                'id_tr_pkg'        => $pkg->ID_TR_PKG,
                'status_tr_pkg'    => 'Ditolak',
                'nip_validator'    => $pkg->NIP_VALIDATOR_PKG,
                'alasan_penolakan' => $alasan,
            ],
            'PKG berhasil ditolak oleh Kepala Sekolah'
        );
    }

    /**
     * Helper untuk menentukan apakah Waka Kurikulum boleh melakukan Randomize.
     * Randomize diblokir jika:
     * 1. Ada evaluasi yang sedang berjalan (submitted).
     * 2. Ada evaluasi yang sudah selesai (validated) TAPI masih ada yang belum mulai (scheduled) di periode yang sama.
     */
    private function isRandomizerBlocked(): bool
    {
        $latestPkg = TrPkg::orderBy('TGL_TR_PKG', 'desc')->first();
        if (!$latestPkg) return false;

        $currentDate = $latestPkg->TGL_TR_PKG;
        
        $hasScheduled = TrPkg::where('TGL_TR_PKG', $currentDate)->where('STATUS_TR_PKG', 'scheduled')->exists();
        $hasSubmitted = TrPkg::where('TGL_TR_PKG', $currentDate)->where('STATUS_TR_PKG', 'submitted')->exists();
        $hasValidated = TrPkg::where('TGL_TR_PKG', $currentDate)->where('STATUS_TR_PKG', 'validated')->exists();
        // 'Ditolak (Diperbaiki)' adalah arsip history — tidak memblokir randomizer
        $hasDitolak   = TrPkg::where('TGL_TR_PKG', $currentDate)->where('STATUS_TR_PKG', 'like', 'Ditolak%')->exists();

        // 1. Ada yang sedang berjalan atau ditolak (butuh perbaikan)
        if ($hasSubmitted || $hasDitolak) return true;
        
        // 2. Ada yang sudah selesai, tapi ada yang belum dinilai sama sekali (belum semua selesai)
        if ($hasScheduled && $hasValidated) return true;

        // 3. Jika semua scheduled (baru mulai) atau semua validated (sudah selesai total) -> Izinkan
        return false;
    }

    public function randomSchedule(AcakJadwalRequest $request, JadwalGuruService $jadwalGuruService): JsonResponse {
        $jadwalAcak = $jadwalGuruService->generateRandomSchedule(
            $request->tanggal_penilaian
        );

        $hasil = DB::transaction(
            function () use ($jadwalAcak) {

                $response = [];

                foreach ($jadwalAcak as $item) {

                    $pkg1 = TrPkg::create([
                        'NIP_KARYAWAN' =>
                            $item['guru_dinilai']->NIP_KARYAWAN,

                        'TGL_TR_PKG' =>
                            $item['tanggal_penilaian'],

                        'NIP_EVALUATOR_PKG' =>
                            $item['penilai_1']->NIP_KARYAWAN,

                        'STATUS_TR_PKG' =>
                            'Dijadwalkan',
                    ]);

                    $pkg2 = TrPkg::create([
                        'NIP_KARYAWAN' =>
                            $item['guru_dinilai']->NIP_KARYAWAN,

                        'TGL_TR_PKG' =>
                            $item['tanggal_penilaian'],

                        'NIP_EVALUATOR_PKG' =>
                            $item['penilai_2']->NIP_KARYAWAN,

                        'STATUS_TR_PKG' =>
                            'Dijadwalkan',
                    ]);

                    $response[] = [
                        'tanggal_penilaian' =>
                            $item['tanggal_penilaian'],

                        'guru_dinilai' => [
                            'nip_karyawan' =>
                                $item['guru_dinilai']->NIP_KARYAWAN,

                            'nama_karyawan' =>
                                $item['guru_dinilai']->NAMA_KARYAWAN,
                        ],

                        'penilai_1' => [
                            'id_tr_pkg' =>
                                $pkg1->ID_TR_PKG,

                            'nip_karyawan' =>
                                $item['penilai_1']->NIP_KARYAWAN,

                            'nama_karyawan' =>
                                $item['penilai_1']->NAMA_KARYAWAN,
                        ],

                        'penilai_2' => [
                            'id_tr_pkg' =>
                                $pkg2->ID_TR_PKG,

                            'nip_karyawan' =>
                                $item['penilai_2']->NIP_KARYAWAN,

                            'nama_karyawan' =>
                                $item['penilai_2']->NAMA_KARYAWAN,
                        ],
                    ];
                }

                return $response;
            }
        );

        return ApiResponse::success(
            $hasil,
            'Berhasil mengatur jadwal'
        );
    }

    public function getJadwal(Request $request, $nip_karyawan, JadwalGuruService $jadwalGuruService): JsonResponse {
        $exceptDate = $request->query('except_date');
        $jadwal = $jadwalGuruService
            ->getAvailableJadwal($nip_karyawan, $exceptDate);

        return ApiResponse::success(
            $jadwal->map(fn ($item) => [
                'id_tr_jadwal' => $item->ID_TR_JADWAL,
                'hari_jadwal' => $item->HARI_JADWAL,
                'tgl_jadwal' => $item->TGL_JADWAL,
                'jam_mulai_mapel' => $item->JAM_MULAI_MAPEL,
                'jam_selesai_mapel' => $item->JAM_SELESAI_MAPEL,
            ]),
            'Berhasil mendapatkan jadwal'
        );
    }

    public function availableEvaluator(
        int $id_tr_jadwal,
        JadwalGuruService $jadwalGuruService
    ): JsonResponse {

        return ApiResponse::success(
            $jadwalGuruService->getAvailableEvaluator(
                $id_tr_jadwal
            ),
            'Berhasil mendapatkan kandidat penilai'
        );
    }

    public function updateSchedule(
        UpdatePkgScheduleRequest $request,
        JadwalGuruService $jadwalGuruService
    ): JsonResponse {
        $hasil = DB::transaction(
            function () use (
                $request,
                $jadwalGuruService
            ) {

                $jadwal = $jadwalGuruService
                    ->getJadwalById(
                        $request->id_tr_jadwal
                    );

                $pkg1 = TrPkg::findOrFail(
                    $request->ID_TR_PKG_1
                );

                $pkg2 = TrPkg::findOrFail(
                    $request->ID_TR_PKG_2
                );

                $tanggalPenilaian = Carbon::parse(
                    $jadwal->tgl_jadwal
                )->toDateString();

                $pkg1->update([
                    'TGL_TR_PKG' => $tanggalPenilaian,
                    'NIP_EVALUATOR_PKG' =>
                        $request->nip_penilai_pertama,
                ]);

                $pkg2->update([
                    'TGL_TR_PKG' => $tanggalPenilaian,
                    'NIP_EVALUATOR_PKG' =>
                        $request->nip_penilai_kedua,
                ]);

                return [
                    'id_tr_pkg_1' =>
                        $pkg1->ID_TR_PKG,

                    'id_tr_pkg_2' =>
                        $pkg2->ID_TR_PKG,

                    'tanggal_penilaian' =>
                        $tanggalPenilaian,
                ];
            }
        );

        return ApiResponse::success(
            $hasil,
            'Berhasil memperbarui jadwal PKG'
        );
    }

    public function allSchedule(Request $request): JsonResponse
    {
        TrPkg::updateStatusMenungguIfPassed();

        $filter = $request->query("filter");
        $tanggal = $request->query("tanggal");
        $status = $request->query("status");
        $perPage = $request->query("per_page");

        $query = TrPkg::with(["guru"])->where("STATUS_TR_PKG", "!=", "Dihapus");

        if ($filter != "") {
            $query->where(function ($q) use ($filter) {
                $q->where("NIP_KARYAWAN", "like", "%$filter%")
                  ->orWhereHas("guru", function ($gq) use ($filter) {
                      $gq->where("NAMA_KARYAWAN", "like", "%$filter%");
                  });
            });
        }

        if ($status != "") {
            $query->where("STATUS_TR_PKG", $status);
        }

        if ($tanggal != "") {
            $query->whereDate("TGL_TR_PKG", $tanggal);
        }

        $query->orderBy("ID_TR_PKG", "desc")->orderBy("NIP_KARYAWAN");

        if ($request->has('per_page')) {
            $items = $query->paginate($perPage);
            $list = (new TrPkgCollection($items))->resolve()['data'] ?? [];
            $paginationData = [
                'current_page' => $items->currentPage(),
                'last_page' => $items->lastPage(),
                'per_page' => $items->perPage(),
                'total' => $items->total(),
                'next_page_url' => $items->nextPageUrl(),
                'prev_page_url' => $items->previousPageUrl(),
            ];
        } else {
            $items = $query->get();
            $list = (new TrPkgCollection($items))->resolve()['data'] ?? [];
            $paginationData = null;
        }

        if ($items->isEmpty()) {
            return ApiResponse::success([
                'items' => [],
                'pagination' => null
            ], 'Data tidak ditemukan');
        }

        return ApiResponse::success([
            'items' => $list,
            'pagination' => $paginationData
        ], 'Data berhasil diambil');
    }

    public function deleteSchedule($id_tr_pkg): JsonResponse
    {
        $data = TrPkg::find($id_tr_pkg);

        if (!$data) {
            return ApiResponse::notFound(
                "Data PKG tidak ditemukan"
            );
        }

        if ($data->STATUS_TR_PKG !== "Dijadwalkan") {
            return ApiResponse::error("Tidak bisa hapus");
        }

        $data->update([
            'STATUS_TR_PKG' => 'Dihapus'
        ]);

        return ApiResponse::success(
            null,
            "Jadwal PKG berhasil dihapus"
        );
    }

    public function createManualSchedule(CreateManualSchedule $request): JsonResponse
    {
        $validated = $request->validated();
        $tanggal = $request->input('TGL_TR_PKG') ?? now()->toDateString();

        $hasil = DB::transaction(function () use ($validated, $tanggal) {
            $pkg1 = TrPkg::create([
                'NIP_KARYAWAN'      => $validated['nip_guru_dinilai'],
                'TGL_TR_PKG'        => $tanggal,
                'NIP_EVALUATOR_PKG' => $validated['nip_penilai_1'],
                'STATUS_TR_PKG'     => 'Dijadwalkan',
            ]);

            $pkg2 = TrPkg::create([
                'NIP_KARYAWAN'      => $validated['nip_guru_dinilai'],
                'TGL_TR_PKG'        => $tanggal,
                'NIP_EVALUATOR_PKG' => $validated['nip_penilai_2'],
                'STATUS_TR_PKG'     => 'Dijadwalkan',
            ]);

            return [
                'nip_guru_dinilai' => $validated['nip_guru_dinilai'],
                'tanggal_penilaian' => $tanggal,
                'penilai_1' => [
                    'id_tr_pkg' => $pkg1->ID_TR_PKG,
                    'nip_karyawan' => $pkg1->NIP_EVALUATOR_PKG,
                ],
                'penilai_2' => [
                    'id_tr_pkg' => $pkg2->ID_TR_PKG,
                    'nip_karyawan' => $pkg2->NIP_EVALUATOR_PKG,
                ],
            ];
        });

        return ApiResponse::success(
            $hasil,
            'Jadwal PKG manual berhasil dibuat',
            201
        );
    }

    public function updateSingleSchedule(UpdateSingleSchedule $request, $id_tr_pkg): JsonResponse
    {
        $validated = $request->validated();

        $pkg = TrPkg::find($id_tr_pkg);
        if (!$pkg) {
            return ApiResponse::notFound('Data PKG tidak ditemukan');
        }

        if ($pkg->STATUS_TR_PKG !== 'Dijadwalkan') {
            return ApiResponse::error('Hanya jadwal dengan status Dijadwalkan yang boleh diupdate', 400);
        }

        if ($pkg->NIP_KARYAWAN === $validated['nip_penilai']) {
            return ApiResponse::error('Guru tidak boleh menilai dirinya sendiri', 400);
        }

        $targetTanggal = $validated['tanggal'] ?? $pkg->TGL_TR_PKG;

        // Pastikan penilai 1 dan penilai 2 tidak sama untuk jadwal guru yang sama pada tanggal tersebut
        $anotherPkgExists = TrPkg::where('NIP_KARYAWAN', $pkg->NIP_KARYAWAN)
            ->where('TGL_TR_PKG', $targetTanggal)
            ->where('ID_TR_PKG', '!=', $pkg->ID_TR_PKG)
            ->where('NIP_EVALUATOR_PKG', $validated['nip_penilai'])
            ->exists();

        if ($anotherPkgExists) {
            return ApiResponse::error('Evaluator 1 dan Evaluator 2 harus berbeda', 400);
        }

        $pkg->update([
            'NIP_EVALUATOR_PKG' => $validated['nip_penilai'],
            'TGL_TR_PKG'        => $targetTanggal,
        ]);

        return ApiResponse::success(
            $pkg,
            'Jadwal PKG berhasil diperbarui'
        );
    }

    public function getGuru(Request $request): JsonResponse
    {
        $filter = $request->query('filter', '');

        $query = Karyawan::query()
            ->where('IS_DELETE', false)
            ->whereHas('jabatanStr.si_menu', function ($q) {
                $q->where('NAMA_MENU', 'pkg_create');
            });

        if ($filter !== '') {
            $query->where(function ($q) use ($filter) {
                $q->where('NIP_KARYAWAN', 'like', "%$filter%")
                  ->orWhere('NAMA_KARYAWAN', 'like', "%$filter%");
            });
        }

        $items = $query->orderBy('NAMA_KARYAWAN')
            ->get(['NIP_KARYAWAN', 'NAMA_KARYAWAN', 'NAMA_LENGKAP_GELAR']);

        return ApiResponse::success($items, 'Daftar guru berhasil diambil');
    }

    public function myAssignments(Request $request): JsonResponse
    {
        TrPkg::updateStatusMenungguIfPassed();

        $user = Auth::user();
        $filter = $request->query('filter', '');
        $status = $request->query('status', '');

        $query = TrPkg::with(['guru'])
            ->where('NIP_EVALUATOR_PKG', $user->NIP_KARYAWAN)
            ->where('STATUS_TR_PKG', '!=', 'Dihapus')
            ->when($status !== '', function ($q) use ($status) {
                $q->where('STATUS_TR_PKG', $status);
            })
            ->when($filter !== '', function ($q) use ($filter) {
                $q->where(function ($inner) use ($filter) {
                    $inner->where('NIP_KARYAWAN', 'like', "%$filter%")
                          ->orWhereHas('guru', fn($gq) => $gq->where('NAMA_KARYAWAN', 'like', "%$filter%"));
                });
            })
            ->orderBy('ID_TR_PKG', 'desc');

        $items = $query->get()->map(function ($item) {
            $statusParts = explode('#', $item->STATUS_TR_PKG ?? '');
            $status = $statusParts[0];
            $alasan = $statusParts[1] ?? null;

            return [
                'id_tr_pkg'         => $item->ID_TR_PKG,
                'nip_karyawan'      => (string) $item->NIP_KARYAWAN,
                'nama_karyawan'     => $item->guru?->NAMA_KARYAWAN ?? null,
                'nip_evaluator_pkg' => (string) $item->NIP_EVALUATOR_PKG,
                'tgl_tr_pkg'        => $item->TGL_TR_PKG?->toDateString(),
                'nilai_akhir_pkg'   => $item->NILAI_AKHIR_PKG,
                'nilai_akhir_pkg_label' => \App\Models\DtTrPkg::getLabel($item->NILAI_AKHIR_PKG),
                'nilai_akhir_pkg_keterangan' => \App\Models\DtTrPkg::getKeterangan($item->NILAI_AKHIR_PKG),
                'status_tr_pkg'     => $status,
                'catatan_evaluator' => $item->CATATAN_EVALUATOR,
                'alasan_penolakan'  => $alasan,
            ];
        });

        return ApiResponse::success($items->values(), 'Daftar penugasan PKG berhasil diambil');
    }

    public function retract(Request $request, $id_tr_pkg): JsonResponse
    {
        $user = Auth::user();
        $pkg = TrPkg::find($id_tr_pkg);

        if (!$pkg) {
            return ApiResponse::notFound('Data PKG tidak ditemukan');
        }

        if ($pkg->NIP_EVALUATOR_PKG !== $user->NIP_KARYAWAN) {
            return ApiResponse::forbidden('Anda tidak berhak menarik penilaian ini');
        }

        if ($pkg->STATUS_TR_PKG !== 'Diajukan') {
            return ApiResponse::error('Penilaian hanya dapat ditarik jika statusnya Diajukan', 400);
        }

        DB::beginTransaction();
        try {
            $pkg->update([
                'STATUS_TR_PKG'     => 'Menunggu',
                'NILAI_AKHIR_PKG'   => null,
                'CATATAN_EVALUATOR' => null,
            ]);

            $pkg->detailPkg()->delete();

            DB::commit();
            return ApiResponse::success(null, 'Penilaian berhasil ditarik kembali menjadi Menunggu');
        } catch (\Exception $e) {
            DB::rollBack();
            return ApiResponse::error('Gagal menarik penilaian: ' . $e->getMessage(), 500);
        }
    }

    public function repair(StorePkgRequest $request, $id_tr_pkg): JsonResponse
    {
        $data = $request->validated();
        $user = Auth::user();
        $pkg = TrPkg::find($id_tr_pkg);

        if (!$pkg) {
            return ApiResponse::notFound('Data PKG tidak ditemukan');
        }

        if ($pkg->NIP_EVALUATOR_PKG !== $user->NIP_KARYAWAN) {
            return ApiResponse::forbidden('Anda tidak berhak memperbaiki penilaian ini');
        }

        if (!str_starts_with($pkg->STATUS_TR_PKG, 'Ditolak')) {
            return ApiResponse::error('Hanya penilaian dengan status Ditolak yang dapat diperbaiki', 400);
        }

        DB::beginTransaction();
        try {
            $pkg->update([
                'STATUS_TR_PKG'     => 'Diajukan',
                'CATATAN_EVALUATOR' => $data['catatan_evaluator'] ?? null,
            ]);

            $pkg->detailPkg()->delete();

            $sumWeighted = 0;
            $totalBobot = 0;
            foreach ($data['detail'] as $d) {
                DtTrPkg::create([
                    'ID_TR_PKG'            => $pkg->ID_TR_PKG,
                    'ID_MST_PKG'           => $d['id_mst_pkg'],
                    'NILAI_KOMPETENSI_PKG' => $d['nilai_kompetensi_pkg'],
                ]);
                $mstPkg = \App\Models\MstPkg::find($d['id_mst_pkg']);
                $bobot = $mstPkg ? (float) $mstPkg->BOBOT_KOMPETENSI_PKG : 0;
                $sumWeighted += ($d['nilai_kompetensi_pkg'] * $bobot);
                $totalBobot += $bobot;
            }

            $pkg->NILAI_AKHIR_PKG = $totalBobot > 0 ? ($sumWeighted / $totalBobot) : 0;
            $pkg->save();

            DB::commit();
            $pkg->load('detailPkg.kompetensi');

            return ApiResponse::success(new TrPkgResource($pkg), 'Perbaikan penilaian PKG berhasil diajukan');
        } catch (\Exception $e) {
            DB::rollBack();
            return ApiResponse::error('Gagal memproses perbaikan: ' . $e->getMessage(), 500);
        }
    }
}
