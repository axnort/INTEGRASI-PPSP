<?php

namespace App\Http\Controllers\Keuangan;

use App\Exports\Keuangan\FpdExport;
use App\Http\Requests\Keuangan\StoreFpdRequest;
use App\Http\Requests\Keuangan\UpdateFpdRequest;
use App\Http\Resources\Keuangan\FpdResource;
use App\Models\Keuangan\DtlFpd;
use App\Models\Keuangan\FpdAnggaran;
use App\Models\Keuangan\MstProgramKerja;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Maatwebsite\Excel\Facades\Excel;

class FpdController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $fpdList = $this->buildFilteredQuery($request)->paginate($perPage);

        return $this->paginated(
            FpdResource::collection($fpdList)->resolve(),
            $fpdList
        );
    }

    public function show($id)
    {
        $fpd = FpdAnggaran::with($this->relations())
            ->withCount($this->statusCounts())
            ->find($id);

        if (!$fpd) {
            return $this->error('FPD tidak ditemukan.', 404);
        }

        return $this->success(new FpdResource($fpd));
    }

    public function store(StoreFpdRequest $request)
    {
        $validated = $request->validated();

        try {
            DB::beginTransaction();

            $progker = MstProgramKerja::where('ID_PROGRAM_KERJA', $validated['ID_PROGRAM_KERJA'])
                ->lockForUpdate()
                ->first();

            $pagu = (float) $progker->TOTAL_PROGKER;

            $terpakai = FpdAnggaran::where('ID_PROGRAM_KERJA', $validated['ID_PROGRAM_KERJA'])
                ->sum('NOMINAL_FPD');

            $nominalFpd = collect($validated['detail'])->sum(function ($item) {
                return (int) $item['QTY'] * (int) $item['VOLUME'] * (float) $item['HARGA_SATUAN'];
            });

            $sisaPagu = $pagu - $terpakai;

            if ($nominalFpd > $sisaPagu) {
                DB::rollBack();
                return $this->error(
                    sprintf(
                        'Total FPD (Rp %s) melebihi sisa pagu (Rp %s). Kemungkinan ada FPD lain yang baru disimpan.',
                        number_format($nominalFpd, 0, ',', '.'),
                        number_format($sisaPagu, 0, ',', '.')
                    ),
                    422
                );
            }

            $fpd = FpdAnggaran::create([
                'ID_PROGRAM_KERJA' => $validated['ID_PROGRAM_KERJA'],
                'TGL_FPD' => $validated['TGL_FPD'],
                'NOMINAL_ANGGARAN' => $pagu,
                'NOMINAL_FPD' => $nominalFpd,
                'NOMINAL_SISA' => $sisaPagu - $nominalFpd,
                'NIP_VALIDATOR_FPD' => null,
            ]);

            foreach ($validated['detail'] as $item) {
                DtlFpd::create([
                    'ID_FPD' => $fpd->ID_FPD,
                    'ID_DT_PROGKER' => $item['ID_DT_PROGKER'],
                    'QTY' => $item['QTY'],
                    'VOLUME' => $item['VOLUME'],
                    'HARGA_SATUAN' => $item['HARGA_SATUAN'],
                    'SATUAN' => $item['SATUAN'] ?? null,
                    'LINK_BUKTI_NOTA_FPD' => $item['LINK_BUKTI_NOTA_FPD'] ?? null,
                ]);
            }

            DB::commit();

            $fpd->load($this->relations());

            return $this->created(new FpdResource($fpd), 'FPD berhasil ditambahkan.');
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return $this->error('Gagal menyimpan FPD.', 500);
        }
    }

    public function update(UpdateFpdRequest $request, $id)
    {
        $fpd = FpdAnggaran::withCount($this->statusCounts())->find($id);

        if (!$fpd) {
            return $this->error('FPD tidak ditemukan.', 404);
        }

        if (!$fpd->isEditable()) {
            return $this->error("FPD tidak dapat diubah karena status sudah {$fpd->status}.", 403);
        }

        $validated = $request->validated();

        try {
            DB::beginTransaction();

            $headerUpdate = [];
            foreach (['ID_PROGRAM_KERJA', 'TGL_FPD'] as $field) {
                if (array_key_exists($field, $validated)) {
                    $headerUpdate[$field] = $validated[$field];
                }
            }

            if (array_key_exists('detail', $validated)) {
                $idProgker = $validated['ID_PROGRAM_KERJA'] ?? $fpd->ID_PROGRAM_KERJA;
                $progker = MstProgramKerja::where('ID_PROGRAM_KERJA', $idProgker)
                    ->lockForUpdate()
                    ->first();

                $detailPayload = $validated['detail'];
                $nominalFpd = collect($detailPayload)->sum(function ($item) {
                    return (int) $item['QTY'] * (int) $item['VOLUME'] * (float) $item['HARGA_SATUAN'];
                });

                if ($progker) {
                    $pagu = (float) $progker->TOTAL_PROGKER;
                    $terpakai = FpdAnggaran::where('ID_PROGRAM_KERJA', $idProgker)
                        ->where('ID_FPD', '!=', $fpd->ID_FPD)
                        ->sum('NOMINAL_FPD');

                    $sisaPagu = $pagu - $terpakai;

                    if ($nominalFpd > $sisaPagu) {
                        DB::rollBack();
                        return $this->error(
                            sprintf(
                                'Total FPD (Rp %s) melebihi sisa pagu (Rp %s).',
                                number_format($nominalFpd, 0, ',', '.'),
                                number_format($sisaPagu, 0, ',', '.')
                            ),
                            422
                        );
                    }

                    $headerUpdate['NOMINAL_ANGGARAN'] = $pagu;
                    $headerUpdate['NOMINAL_FPD'] = $nominalFpd;
                    $headerUpdate['NOMINAL_SISA'] = $sisaPagu - $nominalFpd;
                }

                $existingDetails = $fpd->detailFpds()
                    ->get()
                    ->keyBy('ID_DT_FPD');

                $keptIds = [];

                foreach ($detailPayload as $item) {
                    $detailData = [
                        'ID_DT_PROGKER' => $item['ID_DT_PROGKER'],
                        'QTY' => $item['QTY'],
                        'VOLUME' => $item['VOLUME'],
                        'HARGA_SATUAN' => $item['HARGA_SATUAN'],
                        'SATUAN' => $item['SATUAN'] ?? null,
                        'LINK_BUKTI_NOTA_FPD' => $item['LINK_BUKTI_NOTA_FPD'] ?? null,
                    ];

                    if (!empty($item['ID_DT_FPD'])) {
                        $detail = $existingDetails->get((int) $item['ID_DT_FPD']);

                        if (!$detail) {
                            DB::rollBack();
                            return $this->error('Detail FPD tidak milik FPD yang sedang diubah.', 422);
                        }

                        $detail->update($detailData);
                        $keptIds[] = (int) $detail->ID_DT_FPD;
                        continue;
                    }

                    $detailBaru = DtlFpd::create([
                        'ID_FPD' => $fpd->ID_FPD,
                        ...$detailData,
                    ]);

                    $keptIds[] = (int) $detailBaru->ID_DT_FPD;
                }

                $detailIdsToDelete = $existingDetails
                    ->keys()
                    ->reject(fn($id) => in_array((int) $id, $keptIds, true));

                if ($detailIdsToDelete->isNotEmpty()) {
                    $fpd->detailFpds()->whereIn('ID_DT_FPD', $detailIdsToDelete->all())->delete();
                }
            }

            if (!empty($headerUpdate)) {
                $fpd->update($headerUpdate);
            }

            DB::commit();

            $fpd->refresh();
            $fpd->load($this->relations());

            return $this->success(new FpdResource($fpd), 'FPD berhasil diubah.');
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return $this->error('Gagal mengubah FPD.', 500);
        }
    }

    public function destroy($id)
    {
        $fpd = FpdAnggaran::withCount($this->statusCounts())->find($id);

        if (!$fpd) {
            return $this->error('FPD tidak ditemukan.', 404);
        }

        if (!$fpd->isDeletable()) {
            return $this->error("FPD tidak dapat dihapus karena status sudah {$fpd->status}.", 403);
        }

        try {
            DB::beginTransaction();

            $fpd->detailFpds()->delete();
            $fpd->delete();

            DB::commit();

            return $this->success(null, 'FPD berhasil dihapus.');
        } catch (\Throwable $e) {
            DB::rollBack();
            report($e);
            return $this->error('Gagal menghapus FPD.', 500);
        }
    }

    public function verifikasi(Request $request, $id)
    {
        $fpd = FpdAnggaran::with([
            'detailFpds',
            'validator.currentJabatan.jabatan',
            'programKerja.trPms',
        ])
            ->withCount($this->statusCounts())
            ->find($id);

        if (!$fpd) {
            return $this->error('FPD tidak ditemukan.', 404);
        }

        if (!$fpd->isValidatable()) {
            return $this->error("FPD tidak dapat diverifikasi karena status sudah {$fpd->status}.", 403);
        }

        $validatorNip = $request->user()?->NIP_KARYAWAN;
        if (empty($validatorNip)) {
            return $this->error('User login tidak valid untuk memverifikasi FPD.', 403);
        }

        $actorLevel = $this->getApprovalLevelFromUser($request);
        if ($actorLevel === null) {
            return $this->error(
                'Hanya Waka, Bendahara, atau Kepala Sekolah yang dapat memverifikasi FPD.',
                403
            );
        }

        if ($fpd->detailFpds->isEmpty()) {
            return $this->error('FPD belum memenuhi syarat verifikasi.', 422, [
                'FPD belum memiliki detail item pengajuan.',
            ]);
        }

        $missingBukti = $fpd->detailFpds
            ->filter(fn($detail) => empty(trim((string) $detail->LINK_BUKTI_NOTA_FPD)))
            ->pluck('ID_DT_FPD')
            ->values()
            ->all();

        if (!empty($missingBukti)) {
            return $this->error('FPD belum memenuhi syarat verifikasi.', 422, [
                'Dokumen TOR/invoice wajib diunggah untuk seluruh detail FPD sebelum approval.',
                'Detail tanpa dokumen: ' . implode(', ', $missingBukti),
            ]);
        }

        $currentLevel = $this->getApprovalLevelForFpd($fpd);
        if ($currentLevel >= 3) {
            return $this->error('FPD sudah mendapatkan final approval Kepala Sekolah.', 403);
        }

        $requiredLevel = $currentLevel + 1;
        if ($actorLevel !== $requiredLevel) {
            return $this->error(
                sprintf(
                    'Urutan verifikasi tidak sesuai. Tahap saat ini: %s. Tahap berikutnya harus: %s.',
                    $this->approvalLevelLabel($currentLevel),
                    $this->approvalLevelLabel($requiredLevel)
                ),
                422
            );
        }

        $verified = FpdAnggaran::whereKey($fpd->getKey())
            ->when(
                empty($fpd->NIP_VALIDATOR_FPD),
                fn($q) => $q->whereNull('NIP_VALIDATOR_FPD'),
                fn($q) => $q->where('NIP_VALIDATOR_FPD', $fpd->NIP_VALIDATOR_FPD)
            )
            ->update(['NIP_VALIDATOR_FPD' => $validatorNip]);

        if ($verified === 0) {
            return $this->error('FPD gagal diverifikasi karena data berubah. Silakan muat ulang dan coba lagi.', 409);
        }

        $fpd->refresh();
        $fpd->load($this->relations());

        return $this->success(
            new FpdResource($fpd),
            'FPD berhasil diverifikasi tahap ' . $this->approvalLevelLabel($actorLevel) . '.'
        );
    }

    public function exportExcel(Request $request)
    {
        $fpdList = $this->buildFilteredQuery($request)->get();
        $query = $this->buildFilteredQuery($request);

        // Default: filter TA aktif jika tidak ada filter periode/status khusus
        if (!$request->filled('id_progker') && !$request->filled('tanggal_mulai')) {
            $idTaAktif = \App\Models\Keuangan\RefTahunAnggaran::where('IS_CURRENT', 1)->value('ID_TA_ANGGARAN');
            if ($idTaAktif) {
                $query->whereHas('programKerja', function ($q) use ($idTaAktif) {
                    $q->where('ID_TA_ANGGARAN', $idTaAktif);
                });
            }
        }

        $fpdList = $query->limit(10000)->get();
        return Excel::download(
            new FpdExport($fpdList),
            'export_fpd_' . date('Ymd_His') . '.xlsx'
        );
    }

    private function buildFilteredQuery(Request $request): Builder
    {
        $query = FpdAnggaran::query()
            ->select('fpd_anggaran.*')
            ->leftJoin('mst_program_kerja', 'fpd_anggaran.ID_PROGRAM_KERJA', '=', 'mst_program_kerja.ID_PROGRAM_KERJA')
            ->leftJoin('mst_kegiatan', 'mst_program_kerja.ID_KEGIATAN', '=', 'mst_kegiatan.ID_KEGIATAN')
            ->leftJoin('mst_coa', 'mst_program_kerja.ID_MASTER_COA', '=', 'mst_coa.ID_MASTER_COA')
            ->with($this->relations())
            ->withCount($this->statusCounts());

        if ($request->filled('search')) {
            $search = '%' . $request->input('search') . '%';

            $query->where(function ($q) use ($search) {
                $q->whereHas('programKerja', function ($nested) use ($search) {
                    $nested->where('PROGRAM_KERJA', 'like', $search)
                        ->orWhere('NIP_PENANGGUNG_JAWAB', 'like', $search);
                })->orWhereHas('programKerja.kegiatan', function ($nested) use ($search) {
                    $nested->where('DESKRIPSI_KEGIATAN', 'like', $search);
                })->orWhereHas('programKerja.penanggungJawab', function ($nested) use ($search) {
                    $nested->where('NAMA_KARYAWAN', 'like', $search)
                        ->orWhere('NAMA_LENGKAP_GELAR', 'like', $search);
                })->orWhereHas('programKerja.coa', function ($nested) use ($search) {
                    $nested->where('KODE_COA', 'like', $search)
                        ->orWhere('DESKRIPSI_COA', 'like', $search);
                })->orWhereHas('validator', function ($nested) use ($search) {
                    $nested->where('NAMA_KARYAWAN', 'like', $search)
                        ->orWhere('NAMA_LENGKAP_GELAR', 'like', $search);
                });
            });
        }

        if ($request->filled('kegiatan')) {
            $query->whereHas('programKerja.kegiatan', function ($q) use ($request) {
                $q->where('DESKRIPSI_KEGIATAN', 'like', '%' . $request->input('kegiatan') . '%');
            });
        }

        if ($request->filled('pemohon')) {
            $query->byPemohon($request->input('pemohon'));
        }

        if ($request->filled('id_progker')) {
            $query->byProgker((int) $request->input('id_progker'));
        }

        $query->byPeriode($request->input('tanggal_mulai'), $request->input('tanggal_selesai'));

        if ($request->filled('status')) {
            $this->applyStatusFilter($query, $request->input('status'));
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->input('sort_by');
            $sortDir = strtolower($request->input('sort_dir', 'asc')) === 'desc' ? 'desc' : 'asc';

            $sortMap = [
                'program_kerja' => 'mst_program_kerja.PROGRAM_KERJA',
                'kegiatan' => 'mst_kegiatan.DESKRIPSI_KEGIATAN',
                'coa' => 'mst_coa.KODE_COA',
                'tgl_fpd' => 'fpd_anggaran.TGL_FPD',
                'nominal_fpd' => 'fpd_anggaran.NOMINAL_FPD',
                'nominal_sisa' => 'fpd_anggaran.NOMINAL_SISA',
            ];

            if ($sortBy === 'status') {
                $statusOrder = "CASE
                    WHEN EXISTS (
                        SELECT 1
                        FROM tr_pm
                        WHERE tr_pm.ID_PROGRAM_KERJA = fpd_anggaran.ID_PROGRAM_KERJA
                    ) THEN 5
                    WHEN fpd_anggaran.NIP_VALIDATOR_FPD IS NOT NULL AND EXISTS (
                        SELECT 1
                        FROM tr_jabatan TJ
                        WHERE TJ.NIP_KARYAWAN = fpd_anggaran.NIP_VALIDATOR_FPD
                          AND TJ.ID_JABATAN = 1
                          AND TJ.TGL_MULAI_JABATAN <= CURDATE()
                          AND (TJ.TGL_SELESAI_JABATAN IS NULL OR TJ.TGL_SELESAI_JABATAN >= CURDATE())
                    ) THEN 4
                    WHEN fpd_anggaran.NIP_VALIDATOR_FPD IS NOT NULL AND EXISTS (
                        SELECT 1
                        FROM tr_jabatan TJ
                        WHERE TJ.NIP_KARYAWAN = fpd_anggaran.NIP_VALIDATOR_FPD
                          AND TJ.ID_JABATAN = 3
                          AND TJ.TGL_MULAI_JABATAN <= CURDATE()
                          AND (TJ.TGL_SELESAI_JABATAN IS NULL OR TJ.TGL_SELESAI_JABATAN >= CURDATE())
                    ) THEN 3
                    WHEN fpd_anggaran.NIP_VALIDATOR_FPD IS NOT NULL AND EXISTS (
                        SELECT 1
                        FROM tr_jabatan TJ
                        WHERE TJ.NIP_KARYAWAN = fpd_anggaran.NIP_VALIDATOR_FPD
                          AND TJ.ID_JABATAN = 2
                          AND TJ.TGL_MULAI_JABATAN <= CURDATE()
                          AND (TJ.TGL_SELESAI_JABATAN IS NULL OR TJ.TGL_SELESAI_JABATAN >= CURDATE())
                    ) THEN 2
                    WHEN detail_fpds_count > 0 THEN 1
                    ELSE 0
                END";

                $query->orderByRaw("{$statusOrder} {$sortDir}")
                    ->orderByDesc('fpd_anggaran.ID_FPD');
            } elseif (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir)
                    ->orderByDesc('fpd_anggaran.ID_FPD');
            }
        } else {
            $query->orderByDesc('fpd_anggaran.TGL_FPD')
                ->orderByDesc('fpd_anggaran.ID_FPD');
        }

        return $query;
    }

    private function applyStatusFilter(Builder $query, string $status): void
    {
        match ($status) {
            'Draft' => $query->whereDoesntHave('detailFpds')
                ->whereNull('NIP_VALIDATOR_FPD')
                ->whereDoesntHave('programKerja.trPms'),
            'Diajukan' => $query->whereHas('detailFpds')
                ->whereNull('NIP_VALIDATOR_FPD')
                ->whereDoesntHave('programKerja.trPms'),
            'Di Acc Waka' => $query->whereNotNull('NIP_VALIDATOR_FPD')
                ->whereHas('validator.currentJabatan', fn($j) => $j->where('ID_JABATAN', 2))
                ->whereDoesntHave('programKerja.trPms'),
            'Di Acc Bendahara' => $query->whereNotNull('NIP_VALIDATOR_FPD')
                ->whereHas('validator.currentJabatan', fn($j) => $j->where('ID_JABATAN', 3))
                ->whereDoesntHave('programKerja.trPms'),
            'Disetujui' => $query->whereNotNull('NIP_VALIDATOR_FPD')
                ->whereHas('validator.currentJabatan', fn($j) => $j->where('ID_JABATAN', 1))
                ->whereDoesntHave('programKerja.trPms'),
            'Dicairkan' => $query->whereHas('programKerja.trPms'),
            default => null,
        };
    }

    private function relations(): array
    {
        return [
            'detailFpds.detailProgramKerja',
            'programKerja.kegiatan',
            'programKerja.coa',
            'programKerja.tahunAnggaran',
            'programKerja.penanggungJawab',
            'programKerja.trPms',
            'validator.currentJabatan.jabatan',
        ];
    }

    private function statusCounts(): array
    {
        return [
            'detailFpds',
        ];
    }

    private function getApprovalLevelForFpd(FpdAnggaran $fpd): int
    {
        if (empty($fpd->NIP_VALIDATOR_FPD)) {
            return 0;
        }

        $jabatanId = $fpd->validator?->currentJabatan?->ID_JABATAN;
        if ((int) $jabatanId === 2) {
            return 1; // Waka
        }
        if ((int) $jabatanId === 3) {
            return 2; // Bendahara
        }
        if ((int) $jabatanId === 1) {
            return 3; // Kepala Sekolah
        }

        $jabatanDesc = strtolower(
            $fpd->validator?->currentJabatan?->jabatan?->DESKRIPSI_JABATAN ?? ''
        );
        if (str_contains($jabatanDesc, 'waka') || str_contains($jabatanDesc, 'wakil kepala')) {
            return 1;
        }
        if (str_contains($jabatanDesc, 'bendahara')) {
            return 2;
        }
        if (str_contains($jabatanDesc, 'kepala sekolah') || str_contains($jabatanDesc, 'kepsek')) {
            return 3;
        }

        return 3;
    }

    private function getApprovalLevelFromUser(Request $request): ?int
    {
        $user = $request->user();
        if (!$user || empty($user->NIP_KARYAWAN)) {
            return null;
        }

        $token = $request->user()->currentAccessToken();
        $roleAbility = collect($token ? $token->abilities : [])
            ->first(fn($a) => str_starts_with($a, 'role_id:'));

        $jabatanId = $roleAbility ? (int) str_replace('role_id:', '', $roleAbility) : null;

        $jabatanDesc = '';
        if ($jabatanId) {
            $jabatan = \App\Models\JabatanStr::find($jabatanId);
            $jabatanDesc = strtolower($jabatan?->DESKRIPSI_JABATAN ?? '');
        } else {
            $user->loadMissing('currentJabatan.jabatan');
            $jabatanDesc = strtolower($user->currentJabatan?->jabatan?->DESKRIPSI_JABATAN ?? '');
        }

        if (str_contains($jabatanDesc, 'waka') || str_contains($jabatanDesc, 'wakil kepala sekolah')) {
            return 1;
        }
        if (str_contains($jabatanDesc, 'bendahara')) {
            return 2;
        }
        if (str_contains($jabatanDesc, 'kepala sekolah') || str_contains($jabatanDesc, 'kepsek')) {
            return 3;
        }

        return null;
    }

    private function approvalLevelLabel(int $level): string
    {
        return match ($level) {
            0 => 'Diajukan',
            1 => 'Waka',
            2 => 'Bendahara',
            3 => 'Kepala Sekolah',
            default => 'Unknown',
        };
    }
}
