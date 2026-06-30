<?php

namespace App\Http\Controllers\Keuangan;

use App\Exports\Keuangan\EvaluasiRktExport;
use App\Http\Requests\Keuangan\StoreTrPmRequest;
use App\Http\Requests\Keuangan\UpdateTrPmRequest;
use App\Http\Resources\Keuangan\TrPmResource;
use App\Models\Keuangan\MstProgramKerja;
use App\Models\Keuangan\RefPm;
use App\Models\Keuangan\TrPm;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;

class EvaluasiRktController extends Controller
{

    public function index(Request $request)
    {
        $perPage = $this->getPerPage($request);

        $query = TrPm::select('tr_pm.*')
            ->leftJoin('mst_program_kerja', 'tr_pm.ID_PROGRAM_KERJA', '=', 'mst_program_kerja.ID_PROGRAM_KERJA')
            ->leftJoin('ref_pm', 'tr_pm.ID_REF_PM', '=', 'ref_pm.ID_REF_PM')
            ->with([
                'programKerja',
                'refPm.parent',
                'validator',
            ]);

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');

            $sortMap = [
                'id' => 'tr_pm.ID_PM',
                'program_kerja' => 'mst_program_kerja.PROGRAM_KERJA',
                'standar_pm' => 'ref_pm.NAMA_PM',
                'tanggal' => 'tr_pm.TGL_PM',
                'deskripsi' => 'tr_pm.DESKRIPSI_TR_PM',
                'status_verifikasi' => 'tr_pm.NIP_VALIDATOR_PM',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('ID_PM', 'desc');
        }

        if ($request->filled('id_program_kerja')) {
            $query->where('ID_PROGRAM_KERJA', $request->id_program_kerja);
        }

        if ($request->filled('id_ref_pm')) {
            $query->where('ID_REF_PM', $request->id_ref_pm);
        }

        if ($request->filled('tgl_dari')) {
            $query->whereDate('TGL_PM', '>=', $request->tgl_dari);
        }

        if ($request->filled('tgl_sampai')) {
            $query->whereDate('TGL_PM', '<=', $request->tgl_sampai);
        }

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';

            $query->where(function ($q) use ($search) {
                $q->where('DESKRIPSI_TR_PM', 'like', $search)
                ->orWhereHas('programKerja', function ($q2) use ($search) {
                    $q2->where('PROGRAM_KERJA', 'like', $search)
                        ->orWhere('INDIKATOR', 'like', $search)
                        ->orWhere('SASARAN', 'like', $search);
                })
                ->orWhereHas('programKerja.kegiatan', function ($q3) use ($search) {
                    $q3->where('DESKRIPSI_KEGIATAN', 'like', $search)
                        ->orWhereHas('parent', function ($q4) use ($search) {
                            $q4->where('DESKRIPSI_KEGIATAN', 'like', $search);
                        });
                })
                ->orWhereHas('refPm', function ($q3) use ($search) {
                    $q3->where('NAMA_PM', 'like', $search);
                })
                ->orWhereHas('refPm.parent', function ($q3) use ($search) {
                    $q3->where('NAMA_PM', 'like', $search);
                });
            });
        }

        if ($request->filled('tahun')) {
            $query->whereYear('TGL_PM', $request->tahun);
        }

        if ($request->filled('status')) {
            $query->whereHas('programKerja', function ($q) use ($request) {
                match ($request->status) {
                    'Draft' => $q->whereDoesntHave('detailProgramKerjas')
                                ->whereDoesntHave('fpdAnggarans', fn($f) => $f
                                ->whereNotNull('NIP_VALIDATOR_FPD'))
                                ->whereDoesntHave('trPms'),

                    'Diajukan' => $q->has('detailProgramKerjas')
                                    ->whereDoesntHave('fpdAnggarans', fn($f) => $f
                                    ->whereNotNull('NIP_VALIDATOR_FPD'))
                                    ->whereDoesntHave('trPms'),

                    'Di Acc Bendahara' => $q->whereHas('fpdAnggarans', fn($f) => $f
                                            ->whereNotNull('NIP_VALIDATOR_FPD')
                                            ->whereHas('validator.currentJabatan', fn($j) => $j
                                            ->where('ID_JABATAN', 3)))->whereDoesntHave('trPms'),

                    'Di Acc Waka' => $q->whereHas('fpdAnggarans', fn($f) => $f
                                        ->whereNotNull('NIP_VALIDATOR_FPD')
                                        ->whereHas('validator.currentJabatan', fn($j) => $j
                                        ->where('ID_JABATAN', 2)))->whereDoesntHave('trPms'),

                    'Disetujui' => $q->whereHas('fpdAnggarans', fn($f) => $f
                                    ->whereNotNull('NIP_VALIDATOR_FPD')
                                    ->whereHas('validator.currentJabatan', fn($j) => $j
                                    ->where('ID_JABATAN', 1)))->whereDoesntHave('trPms'),

                    'Terkunci' => $q->has('trPms'),

                    default => null,
                };
            });
        }

        if ($request->filled('status_verifikasi')) {
            match ($request->status_verifikasi) {
                'Terverifikasi' => $query->whereNotNull('tr_pm.NIP_VALIDATOR_PM'),

                'Belum Diverifikasi' => $query->whereNull('tr_pm.NIP_VALIDATOR_PM')
                    ->where('tr_pm.DESKRIPSI_TR_PM', '!=', '')
                    ->whereNotNull('tr_pm.ID_REF_PM')
                    ->whereHas('programKerja', function ($q) {
                        $q->whereHas('detailProgramKerjas')
                            ->whereHas('fpdAnggarans', fn ($f) => $f
                                ->whereNotNull('NIP_VALIDATOR_FPD')
                                ->whereHas('validator.currentJabatan', fn ($j) => $j->where('ID_JABATAN', 1))
                            );
                    }),

                'Belum Bisa Diverifikasi' => $query->whereNull('tr_pm.NIP_VALIDATOR_PM')
                    ->where(function ($q) {
                        $q->where(function ($inner) {
                            $inner->whereNull('tr_pm.DESKRIPSI_TR_PM')
                                ->orWhere('tr_pm.DESKRIPSI_TR_PM', '');
                        })
                        ->orWhereNull('tr_pm.ID_REF_PM')
                        ->orWhereDoesntHave('programKerja.detailProgramKerjas')
                        ->orWhereDoesntHave('programKerja.fpdAnggarans', fn ($f) => $f
                            ->whereNotNull('NIP_VALIDATOR_FPD')
                            ->whereHas('validator.currentJabatan', fn ($j) => $j->where('ID_JABATAN', 1))
                        );
                    }),

                default => null,
            };
        }

        $data = $query->paginate($perPage);

        return $this->paginated(TrPmResource::collection($data)->resolve(), $data);
    }

    public function show($id)
    {
        $trPm = TrPm::with([
            'programKerja',
            'refPm.parent',
            'validator',
        ])->find($id);

        if (!$trPm) {
            return $this->error('Data evaluasi RKT tidak ditemukan.', 404);
        }

        return $this->success(new TrPmResource($trPm));
    }

    public function store(StoreTrPmRequest $request)
    {
        $validated = $request->validated();

        $progker = MstProgramKerja::find($validated['ID_PROGRAM_KERJA']);

        if (!$progker) {
            return $this->error('Program kerja tidak ditemukan.', 404);
        }

        $alreadyVerified = TrPm::where('ID_PROGRAM_KERJA', $progker->ID_PROGRAM_KERJA)
            ->whereNotNull('NIP_VALIDATOR_PM')
            ->exists();

        if ($alreadyVerified) {
            return $this->error('Evaluasi RKT tidak dapat ditambahkan karena program kerja ini sudah diverifikasi.', 403);
        }

        $errors = $this->getProgramKerjaVerificationErrors($progker);

        if (!empty($errors)) {
            return $this->error('Evaluasi RKT belum dapat ditambahkan.', 422, $errors);
        }

        $trPm = TrPm::create($validated);
        $trPm->load(['programKerja', 'refPm.parent', 'validator']);

        return $this->created(
            new TrPmResource($trPm),
            'Evaluasi RKT berhasil ditambahkan.'
        );
    }

    public function update(UpdateTrPmRequest $request, $id)
    {
        $trPm = TrPm::with(['programKerja', 'refPm.parent', 'validator'])->find($id);

        if (!$trPm) {
            return $this->error('Data evaluasi RKT tidak ditemukan.', 404);
        }

        if ($this->isVerified($trPm)) {
            return $this->error('Evaluasi tidak dapat diubah karena sudah diverifikasi.', 403);
        }

        $updated = TrPm::whereKey($trPm->getKey())
            ->whereNull('NIP_VALIDATOR_PM')
            ->update($request->validated());

        if ($updated === 0) {
            return $this->error('Evaluasi tidak dapat diubah karena sudah diverifikasi.', 403);
        }

        $trPm->refresh();
        $trPm->load(['programKerja', 'refPm.parent', 'validator']);

        return $this->success(
            new TrPmResource($trPm),
            'Evaluasi RKT berhasil diubah.'
        );
    }

    public function destroy($id)
    {
        $trPm = TrPm::find($id);

        if (!$trPm) {
            return $this->error('Data evaluasi RKT tidak ditemukan.', 404);
        }

        if ($this->isVerified($trPm)) {
            return $this->error('Evaluasi tidak dapat dihapus karena sudah diverifikasi.', 403);
        }

        $deleted = TrPm::whereKey($trPm->getKey())
            ->whereNull('NIP_VALIDATOR_PM')
            ->delete();

        if ($deleted === 0) {
            return $this->error('Evaluasi tidak dapat dihapus karena sudah diverifikasi.', 403);
        }

        return $this->success(null, 'Evaluasi RKT berhasil dihapus.');
    }

    public function byProgramKerja($idProgramKerja)
    {
        $progker = MstProgramKerja::find($idProgramKerja);

        if (!$progker) {
            return $this->error('Program kerja tidak ditemukan.', 404);
        }

    
        $trPms = TrPm::with(['programKerja', 'refPm.parent', 'validator'])
            ->where('ID_PROGRAM_KERJA', $idProgramKerja)
            ->orderBy('TGL_PM', 'asc')
            ->get();

        return $this->success(TrPmResource::collection($trPms));
    }

    public function byProgramKerjaGrouped($idProgramKerja)
    {
        $progker = MstProgramKerja::find($idProgramKerja);

        if (!$progker) {
            return $this->error('Program kerja tidak ditemukan.', 404);
        }

        $trPms = TrPm::with(['refPm.parent'])
            ->where('ID_PROGRAM_KERJA', $idProgramKerja)
            ->orderBy('TGL_PM', 'asc')
            ->orderBy('ID_PM', 'asc')
            ->get();

        return $this->success([
            'proker' => $progker->PROGRAM_KERJA,
            'id_proker' => $progker->ID_PROGRAM_KERJA,
            'eval' => $this->buildGroupedEvaluasiPayload($trPms),
        ]);
    }

    public function export(Request $request)
    {
        $query = TrPm::with(['programKerja', 'refPm.parent', 'validator']);

        if ($request->filled('id_program_kerja')) {
            $query->where('ID_PROGRAM_KERJA', $request->id_program_kerja);
        }

        if ($request->filled('tahun')) {
            $query->whereYear('TGL_PM', $request->tahun);
        }

        $data = $query->get();

        return Excel::download(
            new EvaluasiRktExport($data),
            'evaluasi_rkt.xlsx'
        );
    }

    public function verifikasi(Request $request, $id)
    {
        $trPm = TrPm::with([
            'programKerja.fpdAnggarans.validator.currentJabatan.jabatan',
            'programKerja.detailProgramKerjas',
            'refPm.parent',
            'validator',
        ])->find($id);

        if (!$trPm) {
            return $this->error('Data evaluasi RKT tidak ditemukan.', 404);
        }

        $progker = $trPm->programKerja;

        if (!$progker) {
            return $this->error('Program kerja terkait tidak ditemukan.', 404);
        }

        if ($this->isVerified($trPm)) {
            return $this->error('Evaluasi RKT sudah diverifikasi.', 403);
        }

        $validatorNip = $request->user()?->NIP_KARYAWAN;

        if (empty($validatorNip)) {
            return $this->error('User login tidak valid untuk memverifikasi evaluasi RKT.', 403);
        }

        $errors = $this->getVerificationErrors($trPm, $progker);

        if (!empty($errors)) {
            return $this->error('Evaluasi RKT belum memenuhi syarat verifikasi.', 422, $errors);
        }

        $verified = TrPm::whereKey($trPm->getKey())
            ->whereNull('NIP_VALIDATOR_PM')
            ->update(['NIP_VALIDATOR_PM' => $validatorNip]);

        if ($verified === 0) {
            return $this->error('Evaluasi RKT sudah diverifikasi.', 403);
        }

        $trPm->refresh();
        $trPm->load(['programKerja', 'refPm.parent', 'validator']);

        return $this->success(
            new TrPmResource($trPm),
            'Evaluasi RKT berhasil diverifikasi.'
        );
    }

    private function getProgramKerjaVerificationErrors(MstProgramKerja $progker): array
    {
        $errors = [];

        if (!$progker->detailProgramKerjas()->exists()) {
            $errors[] = 'Realisasi anggaran belum ada.';
        }

        if (!$progker->fpdAnggarans()->whereNotNull('NIP_VALIDATOR_FPD')->exists()) {
            $errors[] = 'LPJ belum selesai karena belum ada FPD yang divalidasi.';
        }

        if (!$progker->fpdAnggarans()
            ->whereNotNull('NIP_VALIDATOR_FPD')
            ->whereHas('validator.currentJabatan', fn($j) => $j->where('ID_JABATAN', 1))
            ->exists()) {
            $errors[] = 'FPD belum disetujui oleh Kepala Sekolah.';
        }

        return $errors;
    }

    private function getVerificationErrors(TrPm $trPm, MstProgramKerja $progker): array
    {
        $errors = $this->getProgramKerjaVerificationErrors($progker);

        if (empty(trim((string) $trPm->DESKRIPSI_TR_PM))) {
            $errors[] = 'Koreksi/tanggapan evaluasi belum tercatat.';
        }

        if (empty($trPm->ID_REF_PM)) {
            $errors[] = 'Referensi PM belum dipilih.';
        }

        return $errors;
    }

    private function isVerified(TrPm $trPm): bool
    {
        return !empty($trPm->NIP_VALIDATOR_PM);
    }

    private function buildGroupedEvaluasiPayload($trPms): array
    {
        $payload = [];

        foreach ($trPms as $trPm) {
            $value = trim((string) $trPm->DESKRIPSI_TR_PM);

            if ($value === '') {
                continue;
            }

            if ($trPm->refPm?->parent) {
                $parentKey = $this->resolveEvaluasiKey($trPm->refPm->parent->NAMA_PM);
                $childKey = $this->resolveEvaluasiKey($trPm->refPm->NAMA_PM);

                $this->appendEvaluasiValue($payload[$parentKey][$childKey], $value);

                continue;
            }

            $key = $this->resolveEvaluasiKey($trPm->refPm?->NAMA_PM ?? 'pm');
            $this->appendEvaluasiValue($payload[$key], $value);
        }

        return $payload;
    }

    private function appendEvaluasiValue(&$target, string $value): void
    {
        if (!isset($target)) {
            $target = $value;
            return;
        }

        if (!is_array($target)) {
            $target = [$target];
        }

        $target[] = $value;
    }

    private function resolveEvaluasiKey(string $name): string
    {
        return str($name)
            ->lower()
            ->replaceMatches('/[^a-z0-9]+/', '_')
            ->trim('_')
            ->toString();
    }
}
