<?php

namespace App\Http\Controllers\Keuangan;

use App\Exports\Keuangan\RktExport;
use App\Http\Requests\Keuangan\StoreRktRequest;
use App\Http\Requests\Keuangan\UpdateRktRequest;
use App\Http\Resources\Keuangan\RktResource;
use App\Models\Keuangan\MstProgramKerja;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;

class RktController extends Controller
{
    public function index(Request $request)
    {
        $perPage = $this->getPerPage($request);
        $rktList = $this->buildFilteredQuery($request)->paginate($perPage);

        return $this->paginated(RktResource::collection($rktList)->resolve(), $rktList);
    }

    public function store(StoreRktRequest $request)
    {
        $validated = $this->normalizeRktPayload($request->validated());
        $validated['IS_DELETE'] = 0;

        $rkt = MstProgramKerja::create($validated);
        $rkt->load($this->relations());

        return $this->created(new RktResource($rkt), 'RKT berhasil ditambahkan.');
    }

    public function show($id)
    {
        $rkt = $this->buildBaseQuery()
            ->with($this->relations())
            ->withCount($this->statusCounts())
            ->find($id);

        if (!$rkt) {
            return $this->error('RKT tidak ditemukan.', 404);
        }

        return $this->success(new RktResource($rkt));
    }

    public function eligibleForEvaluasi(Request $request)
    {
        $perPage = $this->getPerPage($request);

        $query = $this->buildBaseQuery()
            ->select('mst_program_kerja.*')
            ->leftJoin('mst_kegiatan', 'mst_program_kerja.ID_KEGIATAN', '=', 'mst_kegiatan.ID_KEGIATAN')
            ->leftJoin('ref_tahun_anggaran', 'mst_program_kerja.ID_TA_ANGGARAN', '=', 'ref_tahun_anggaran.ID_TA_ANGGARAN')
            ->leftJoin('mst_karyawan', 'mst_program_kerja.NIP_PENANGGUNG_JAWAB', '=', 'mst_karyawan.NIP_KARYAWAN')
            ->with($this->relations())
            ->withCount($this->statusCounts())
            // Must have RKA (detail program kerja)
            ->whereHas('detailProgramKerjas')
            // Must have at least one validated FPD
            ->whereHas('fpdAnggarans', fn ($q) => $q->whereNotNull('NIP_VALIDATOR_FPD'))
            // Must have FPD approved by Kepala Sekolah (ID_JABATAN = 1)
            ->whereHas('fpdAnggarans', fn ($q) => $q
                ->whereNotNull('NIP_VALIDATOR_FPD')
                ->whereHas('validator.currentJabatan', fn ($j) => $j->where('ID_JABATAN', 1))
            )
            // Must NOT already have a verified evaluation
            ->whereDoesntHave('trPms', fn ($q) => $q->whereNotNull('NIP_VALIDATOR_PM'));

        if ($request->filled('search')) {
            $search = '%' . $request->input('search') . '%';

            $query->where(function ($q) use ($search) {
                $q->where('PROGRAM_KERJA', 'like', $search)
                    ->orWhere('INDIKATOR', 'like', $search)
                    ->orWhere('SASARAN', 'like', $search)
                    ->orWhereHas('penanggungJawab', function ($nested) use ($search) {
                        $nested->where('NAMA_KARYAWAN', 'like', $search)
                            ->orWhere('NAMA_LENGKAP_GELAR', 'like', $search);
                    })
                    ->orWhereHas('kegiatan', function ($nested) use ($search) {
                        $nested->where('DESKRIPSI_KEGIATAN', 'like', $search);
                    });
            });
        }

        if ($request->filled('id_ta_anggaran')) {
            $query->where('ID_TA_ANGGARAN', $request->input('id_ta_anggaran'));
        }

        if ($request->filled('id_unit')) {
            $query->where('ID_UNIT', $request->input('id_unit'));
        }

        if ($request->filled('id_tan')) {
            $query->where('ID_TAN', $request->input('id_tan'));
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id' => 'mst_program_kerja.ID_PROGRAM_KERJA',
                'program_kerja' => 'mst_program_kerja.PROGRAM_KERJA',
                'kegiatan' => 'mst_kegiatan.DESKRIPSI_KEGIATAN',
                'tahun_anggaran' => 'ref_tahun_anggaran.DESKRIPSI_TAHUN_ANGGARAN',
                'penanggung_jawab' => 'mst_karyawan.NAMA_KARYAWAN',
                'total_progker' => 'mst_program_kerja.TOTAL_PROGKER',
            ];

            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderByDesc('mst_program_kerja.ID_PROGRAM_KERJA');
        }

        $data = $query->paginate($perPage);

        return $this->paginated(RktResource::collection($data)->resolve(), $data);
    }

    public function exportExcel(Request $request)
    {
        return Excel::download(
            new RktExport($this->buildFilteredQuery($request)->get()),
            'export_rkt_' . date('Ymd_His') . '.xlsx'
        );
    }

    public function update(UpdateRktRequest $request, $id)
    {
        $rkt = $this->buildBaseQuery()
            ->withCount($this->statusCounts())
            ->find($id);

        if (!$rkt) {
            return $this->error('RKT tidak ditemukan.', 404);
        }

        if ($guardResponse = $this->ensureCanUpdate($rkt)) {
            return $guardResponse;
        }

        $rkt->fill($this->normalizeRktPayload($request->validated()));

        if (!$rkt->isDirty()) {
            $rkt->load($this->relations());

            return $this->success(new RktResource($rkt), 'Tidak ada perubahan data RKT.');
        }

        $rkt->save();

        $rkt->refresh();
        $rkt->load($this->relations());

        return $this->success(new RktResource($rkt), 'RKT berhasil diubah.');
    }

    public function destroy($id)
    {
        $rkt = $this->buildBaseQuery()
            ->with(['detailProgramKerjas', 'fpdAnggarans', 'fpdAnggarans.validator.currentJabatan.jabatan', 'trPms'])
            ->withCount($this->statusCounts())
            ->find($id);

        if (!$rkt) {
            return $this->error('RKT tidak ditemukan.', 404);
        }

        if ($guardResponse = $this->ensureCanDelete($rkt)) {
            return $guardResponse;
        }

        $rkt->update(['IS_DELETE' => 1]);

        return $this->success(null, 'RKT berhasil dihapus.');
    }

    public function verifikasi(Request $request, $id)
    {
        $rkt = $this->buildBaseQuery()
            ->with($this->relations())
            ->withCount($this->statusCounts())
            ->find($id);

        if (!$rkt) {
            return $this->error('RKT tidak ditemukan.', 404);
        }

        if ($guardResponse = $this->ensureRktCanBeVerified($request, $rkt)) {
            return $guardResponse;
        }

        $validatorNip = $request->user()->NIP_KARYAWAN;

        $verified = MstProgramKerja::whereKey($rkt->getKey())
            ->whereNull('NIP_VALIDATOR_PROGKER')
            ->update(['NIP_VALIDATOR_PROGKER' => $validatorNip]);

        if ($verified === 0) {
            return $this->error('RKT sudah diverifikasi.', 403);
        }

        $rkt->refresh();
        $rkt->load($this->relations());
        $rkt->loadCount($this->statusCounts());

        return $this->success(
            new RktResource($rkt),
            'RKT berhasil diverifikasi.'
        );
    }

    private function buildFilteredQuery(Request $request): Builder
    {
        $query = $this->buildBaseQuery()
            ->select('mst_program_kerja.*')
            ->leftJoin('mst_kegiatan', 'mst_program_kerja.ID_KEGIATAN', '=', 'mst_kegiatan.ID_KEGIATAN')
            ->leftJoin('ref_tahun_anggaran', 'mst_program_kerja.ID_TA_ANGGARAN', '=', 'ref_tahun_anggaran.ID_TA_ANGGARAN')
            ->leftJoin('mst_karyawan', 'mst_program_kerja.NIP_PENANGGUNG_JAWAB', '=', 'mst_karyawan.NIP_KARYAWAN')
            ->with($this->relations())
            ->withCount($this->statusCounts());

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id' => 'mst_program_kerja.ID_PROGRAM_KERJA',
                'program_kerja' => 'mst_program_kerja.PROGRAM_KERJA',
                'kegiatan' => 'mst_kegiatan.DESKRIPSI_KEGIATAN',
                'tahun_anggaran' => 'ref_tahun_anggaran.DESKRIPSI_TAHUN_ANGGARAN',
                'penanggung_jawab' => 'mst_karyawan.NAMA_KARYAWAN',
                'total_progker' => 'mst_program_kerja.TOTAL_PROGKER',
            ];
            
            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderByDesc('mst_program_kerja.ID_PROGRAM_KERJA');
        }

        if ($request->filled('search')) {
            $search = '%' . $request->input('search') . '%';

            $query->where(function ($q) use ($search) {
                $q->where('PROGRAM_KERJA', 'like', $search)
                    ->orWhere('INDIKATOR', 'like', $search)
                    ->orWhere('SASARAN', 'like', $search)
                    ->orWhere('KELUARAN_PROGKER', 'like', $search)
                    ->orWhere('NIP_PENANGGUNG_JAWAB', 'like', $search)
                    ->orWhereHas('penanggungJawab', function ($nested) use ($search) {
                        $nested->where('NAMA_KARYAWAN', 'like', $search)
                            ->orWhere('NAMA_LENGKAP_GELAR', 'like', $search);
                    })
                    ->orWhereHas('tahunAnggaran', function ($nested) use ($search) {
                        $nested->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', $search);
                    })
                    ->orWhereHas('unit', function ($nested) use ($search) {
                        $nested->where('NAMA_UNIT', 'like', $search)
                            ->orWhere('KODE_UNIT', 'like', $search);
                    })
                    ->orWhereHas('tahunAjaran', function ($nested) use ($search) {
                        $nested->where('DESKRIPSI_TAN', 'like', $search)
                            ->orWhere('TAHUN', 'like', $search);
                    })
                    ->orWhereHas('coa', function ($nested) use ($search) {
                        $nested->where('KODE_COA', 'like', $search)
                            ->orWhere('DESKRIPSI_COA', 'like', $search);
                    })
                    ->orWhereHas('kegiatan', function ($nested) use ($search) {
                        $nested->where('DESKRIPSI_KEGIATAN', 'like', $search);
                    });
            });
        }

        if ($request->filled('program')) {
            $query->where('PROGRAM_KERJA', 'like', '%' . $request->input('program') . '%');
        }

        if ($request->filled('indikator')) {
            $query->where('INDIKATOR', 'like', '%' . $request->input('indikator') . '%');
        }

        if ($request->filled('sasaran')) {
            $query->where('SASARAN', 'like', '%' . $request->input('sasaran') . '%');
        }

        if ($request->filled('nip_penanggung_jawab')) {
            $query->where('NIP_PENANGGUNG_JAWAB', $request->input('nip_penanggung_jawab'));
        }

        if ($request->filled('penanggung_jawab')) {
            $search = '%' . $request->input('penanggung_jawab') . '%';

            $query->whereHas('penanggungJawab', function ($nested) use ($search) {
                $nested->where('NAMA_KARYAWAN', 'like', $search)
                    ->orWhere('NAMA_LENGKAP_GELAR', 'like', $search);
            });
        }

        if ($request->filled('id_ta_anggaran')) {
            $query->where('ID_TA_ANGGARAN', $request->input('id_ta_anggaran'));
        }

        if ($request->filled('tahun_anggaran')) {
            $search = '%' . $request->input('tahun_anggaran') . '%';

            $query->whereHas('tahunAnggaran', function ($nested) use ($search) {
                $nested->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', $search);
            });
        }

        if ($request->filled('id_unit')) {
            $query->where('ID_UNIT', $request->input('id_unit'));
        }

        if ($request->filled('id_tan')) {
            $query->where('ID_TAN', $request->input('id_tan'));
        }

        if ($request->filled('id_master_coa')) {
            $query->where('ID_MASTER_COA', $request->input('id_master_coa'));
        }

        if ($request->filled('id_kegiatan')) {
            $query->where('ID_KEGIATAN', $request->input('id_kegiatan'));
        }

        if ($request->filled('snp')) {
            $search = '%' . $request->input('snp') . '%';

            $query->whereHas('kegiatan', function ($nested) use ($search) {
                $nested->where('DESKRIPSI_KEGIATAN', 'like', $search)
                    ->orWhereHas('parent', function ($parentQuery) use ($search) {
                        $parentQuery->where('DESKRIPSI_KEGIATAN', 'like', $search);
                    });
            });
        }

        if ($request->filled('status')) {
            $this->applyStatusFilter($query, $request->input('status'));
        }

        return $query;
    }

    private function buildBaseQuery(): Builder
    {
        return MstProgramKerja::query()->active();
    }

    private function ensureCanUpdate(MstProgramKerja $rkt)
    {
        $status = $rkt->status;

        if (!in_array($status, ['Draft', 'Diajukan'])) {
            return $this->error(
                "RKT tidak dapat diubah karena status sudah {$status}.",
                403
            );
        }

        return null;
    }

    private function ensureCanDelete(MstProgramKerja $rkt)
    {
        if ($rkt->detail_program_kerjas_count > 0) {
            return $this->error('RKT tidak dapat dihapus karena sudah memiliki RKA.', 403);
        }

        $status = $rkt->status;

        if ($status !== 'Draft') {
            return $this->error(
                "RKT tidak dapat dihapus karena status sudah {$status}.",
                403
            );
        }

        return null;
    }

    private function ensureRktCanBeVerified(Request $request, MstProgramKerja $rkt)
    {
        if ($this->isVerified($rkt)) {
            return $this->error('RKT sudah diverifikasi.', 403);
        }

        $validatorNip = $request->user()?->NIP_KARYAWAN;

        if (empty($validatorNip)) {
            return $this->error('User login tidak valid untuk memverifikasi RKT.', 403);
        }

        $activeJabatanId = $this->resolveActiveJabatanId($request);

        if ($activeJabatanId !== 1) {
            return $this->error('Hanya Kepala Sekolah yang dapat memverifikasi RKT.', 403);
        }

        $status = $rkt->status;
        $allowedStatuses = ['Diajukan', 'Di Acc Bendahara', 'Di Acc Waka'];

        if (!in_array($status, $allowedStatuses, true)) {
            return $this->error(
                "RKT tidak dapat diverifikasi karena status saat ini {$status}.",
                403
            );
        }

        $missingFields = $this->determineMissingVerificationFields($rkt);

        if (!empty($missingFields)) {
            return $this->error(
                'RKT belum dapat diverifikasi karena data berikut wajib dilengkapi: ' . implode(', ', $missingFields) . '.',
                422
            );
        }

        return null;
    }

    private function resolveActiveJabatanId(Request $request): ?int
    {
        $token = $request->user()->currentAccessToken();
        $roleAbility = collect($token ? $token->abilities : [])
            ->first(fn($a) => str_starts_with($a, 'role_id:'));

        $jabatanId = $roleAbility ? (int) str_replace('role_id:', '', $roleAbility) : null;

        if ($jabatanId === null) {
            $jabatanId = $request->user()?->currentJabatan?->ID_JABATAN;
        }

        return $jabatanId !== null ? (int) $jabatanId : null;
    }

    private function determineMissingVerificationFields(MstProgramKerja $rkt): array
    {
        $requiredFields = [
            'PROGRAM_KERJA' => 'PROGRAM_KERJA',
            'INDIKATOR' => 'INDIKATOR',
            'SASARAN' => 'SASARAN',
            'NIP_PENANGGUNG_JAWAB' => 'NIP_PENANGGUNG_JAWAB',
            'WAKTU_AWAL' => 'WAKTU_AWAL',
            'WAKTU_AKHIR' => 'WAKTU_AKHIR',
            'TOTAL_PROGKER' => 'TOTAL_PROGKER',
            'KELUARAN_PROGKER' => 'KELUARAN_PROGKER',
        ];

        return collect($requiredFields)
            ->filter(function ($label, $field) use ($rkt) {
                $value = $rkt->{$field};

                if (is_string($value)) {
                    return trim($value) === '';
                }

                return $value === null;
            })
            ->values()
            ->all();
    }

    private function normalizeRktPayload(array $validated): array
    {
        if (!array_key_exists('TOTAL_PROGKER', $validated) && array_key_exists('NOMINAL', $validated)) {
            $validated['TOTAL_PROGKER'] = $validated['NOMINAL'];
        }

        unset($validated['NOMINAL']);

        return $validated;
    }

    private function relations(): array
    {
        return [
            'tahunAnggaran',
            'unit',
            'tahunAjaran',
            'coa',
            'kegiatan',
            'kegiatan.parent',
            'penanggungJawab',
            'validatorProgramKerja.currentJabatan.jabatan',
            'fpdAnggarans.validator.currentJabatan.jabatan',
        ];
    }

    private function applyStatusFilter(Builder $query, string $status): void
    {
        match ($status) {
            'Draft' => $query->whereDoesntHave('detailProgramKerjas')
                ->whereNull('NIP_VALIDATOR_PROGKER')
                ->whereDoesntHave('trPms')
                ->whereDoesntHave('fpdAnggarans', fn ($q) => $q->whereNotNull('NIP_VALIDATOR_FPD')),
            'Diajukan' => $query->whereHas('detailProgramKerjas')
                ->whereNull('NIP_VALIDATOR_PROGKER')
                ->whereDoesntHave('fpdAnggarans', fn ($q) => $q->whereNotNull('NIP_VALIDATOR_FPD'))
                ->whereDoesntHave('trPms'),
            'Di Acc Bendahara' => $query
                ->whereNull('NIP_VALIDATOR_PROGKER')
                ->whereHas('fpdAnggarans', fn ($q) => $q->whereNotNull('NIP_VALIDATOR_FPD')
                    ->whereHas('validator.currentJabatan.jabatan', fn ($jq) =>
                        $jq->whereRaw('LOWER(DESKRIPSI_JABATAN) LIKE ?', ['%bendahara%'])
                    ))
                ->whereDoesntHave('trPms'),
            'Di Acc Waka' => $query
                ->whereNull('NIP_VALIDATOR_PROGKER')
                ->whereHas('fpdAnggarans', fn ($q) => $q->whereNotNull('NIP_VALIDATOR_FPD')
                    ->whereHas('validator.currentJabatan.jabatan', fn ($jq) =>
                        $jq->whereRaw('LOWER(DESKRIPSI_JABATAN) LIKE ?', ['%waka%'])
                            ->orWhereRaw('LOWER(DESKRIPSI_JABATAN) LIKE ?', ['%wakil kepala%'])
                    ))
                ->whereDoesntHave('trPms'),
            'Disetujui' => $query
                ->where(function ($q) {
                    $q->whereNotNull('NIP_VALIDATOR_PROGKER')
                        ->orWhereHas('fpdAnggarans', fn ($nested) => $nested->whereNotNull('NIP_VALIDATOR_FPD')
                            ->whereHas('validator.currentJabatan.jabatan', fn ($jq) =>
                                $jq->whereRaw('LOWER(DESKRIPSI_JABATAN) LIKE ?', ['%kepala sekolah%'])
                                    ->orWhereRaw('LOWER(DESKRIPSI_JABATAN) LIKE ?', ['%kepsek%'])
                            ));
                })
                ->whereDoesntHave('trPms'),
            'Terkunci' => $query->whereHas('trPms'),
            default => null,
        };
    }

    private function statusCounts(): array
    {
        return [
            'detailProgramKerjas',
            'trPms',
        ];
    }

    private function isVerified(MstProgramKerja $rkt): bool
    {
        return !empty($rkt->NIP_VALIDATOR_PROGKER);
    }
}
