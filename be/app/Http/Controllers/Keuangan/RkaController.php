<?php

namespace App\Http\Controllers\Keuangan;

use App\Models\Keuangan\DtlProgramKerja;
use App\Models\Keuangan\MstProgramKerja;
use App\Http\Requests\Keuangan\StoreRkaRequest;
use App\Http\Requests\Keuangan\UpdateRkaRequest;
use App\Http\Resources\Keuangan\RkaResource;
use App\Exports\Keuangan\RkaExport;
use Maatwebsite\Excel\Facades\Excel;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;

class RkaController extends Controller
{

    public function index(Request $request)
    {
        $query = DtlProgramKerja::select('dtl_program_kerja.*')
            ->leftJoin('mst_program_kerja', 'dtl_program_kerja.ID_PROGRAM_KERJA', '=', 'mst_program_kerja.ID_PROGRAM_KERJA')
            ->leftJoin('mst_kegiatan', 'mst_program_kerja.ID_KEGIATAN', '=', 'mst_kegiatan.ID_KEGIATAN')
            ->leftJoin('mst_coa', 'mst_program_kerja.ID_MASTER_COA', '=', 'mst_coa.ID_MASTER_COA')
            ->leftJoin('ref_tahun_anggaran', 'mst_program_kerja.ID_TA_ANGGARAN', '=', 'ref_tahun_anggaran.ID_TA_ANGGARAN')
            ->with([
                'programKerja.kegiatan', 
                'programKerja.coa', 
                'programKerja.tahunAnggaran',
                'programKerja.trPms',
                'programKerja.detailProgramKerjas',
                'programKerja.fpdAnggarans.validator.currentJabatan.jabatan',
                'programKerja.validatorProgramKerja.currentJabatan',
                'sumberDana'
            ])->withCount('detailFpds');

        if ($request->filled('search')) {
            $search = '%' . $request->search . '%';
            $query->where(function ($q) use ($search) {
                $q->whereHas('programKerja.kegiatan', function ($q2) use ($search) {
                    $q2->where('DESKRIPSI_KEGIATAN', 'like', $search);
                })->orWhereHas('programKerja', function ($q2) use ($search) {
                    $q2->where('PROGRAM_KERJA', 'like', $search)
                       ->orWhere('SASARAN', 'like', $search)
                       ->orWhere('KELUARAN_PROGKER', 'like', $search);
                })->orWhereHas('programKerja.coa', function ($q2) use ($search) {
                    $q2->where('DESKRIPSI_COA', 'like', $search)
                       ->orWhere('KODE_COA', 'like', $search);
                })->orWhereHas('programKerja.tahunAnggaran', function ($q2) use ($search) {
                    $q2->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', $search);
                })->orWhere('SATUAN', 'like', $search);
            });
        }

        if ($request->filled('kegiatan')) {
            $query->whereHas('programKerja.kegiatan', function ($q) use ($request) {
                $q->where('DESKRIPSI_KEGIATAN', 'like', '%' . $request->kegiatan . '%'); 
            });
        }

        if ($request->filled('coa')) {
            $query->whereHas('programKerja.coa', function ($q) use ($request) {
                $q->where('DESKRIPSI_COA', 'like', '%' . $request->coa . '%')
                  ->orWhere('KODE_COA', 'like', '%' . $request->coa . '%'); 
            });
        }

        if ($request->filled('sumber_dana')) {
            $query->where('ID_REF_DANA', $request->sumber_dana);
        }

        if ($request->filled('id_program_kerja')) {
            $query->where('dtl_program_kerja.ID_PROGRAM_KERJA', $request->id_program_kerja);
        }

        if ($request->filled('tahun')) {
            $query->whereHas('programKerja.tahunAnggaran', function ($q) use ($request) {
                $q->where('DESKRIPSI_TAHUN_ANGGARAN', 'like', '%' . $request->tahun . '%'); 
            });
        }
        
        if ($request->has('is_verified')) {
            $isVerified = filter_var($request->is_verified, FILTER_VALIDATE_BOOLEAN);
            if ($isVerified) {
                $query->whereNotNull('mst_program_kerja.NIP_VALIDATOR_PROGKER');
            } else {
                $query->whereNull('mst_program_kerja.NIP_VALIDATOR_PROGKER');
            }
        }

        if ($request->filled('sort_by')) {
            $sortBy = $request->sort_by;
            $sortDir = $request->input('sort_dir', 'asc');
            $sortMap = [
                'id' => 'dtl_program_kerja.ID_DT_PROGKER',
                'program_kerja' => 'mst_program_kerja.PROGRAM_KERJA',
                'kegiatan' => 'mst_kegiatan.DESKRIPSI_KEGIATAN',
                'coa' => 'mst_coa.KODE_COA',
                'tahun' => 'ref_tahun_anggaran.DESKRIPSI_TAHUN_ANGGARAN',
                'qty' => 'dtl_program_kerja.QTY',
                'volume' => 'dtl_program_kerja.VOLUME',
                'satuan' => 'dtl_program_kerja.SATUAN',
                'harga' => 'dtl_program_kerja.HARGA_SATUAN',
                'total' => 'dtl_program_kerja.NOMINAL',
            ];
            if (array_key_exists($sortBy, $sortMap)) {
                $query->orderBy($sortMap[$sortBy], $sortDir);
            }
        } else {
            $query->orderBy('dtl_program_kerja.ID_DT_PROGKER', 'desc');
        }

        $perPage = $this->getPerPage($request);
        $rkaList = $query->paginate($perPage);

        return $this->paginated(RkaResource::collection($rkaList)->resolve(), $rkaList);
    }

    public function exportExcel(Request $request)
    {
        $query = DtlProgramKerja::with([
            'programKerja.kegiatan', 
            'programKerja.coa', 
            'programKerja.tahunAnggaran', 
            'sumberDana'
        ])->get();

        return Excel::download(new RkaExport($query), 'export_rka_' . date('Ymd_His') . '.xlsx');
    }

    public function exportPdf(Request $request)
    {
        $query = DtlProgramKerja::with([
            'programKerja.kegiatan', 
            'programKerja.coa', 
            'programKerja.tahunAnggaran', 
            'sumberDana'
        ])->get();

        $pdf = Pdf::loadView('exports.rka_pdf', ['rkaList' => $query])->setPaper('a4', 'landscape');
        return $pdf->download('export_rka_' . date('Ymd_His') . '.pdf');
    }

    public function store(StoreRkaRequest $request)
    {
        $validated = $request->validated();

        $programKerja = MstProgramKerja::find($validated['ID_PROGRAM_KERJA']);
        if ($programKerja) {
            $status = $programKerja->status;
            if (in_array($status, ['Disetujui', 'Terkunci'])) {
                return $this->error("RKA tidak dapat ditambahkan karena status program kerja sudah \"{$status}\".", 403);
            }
        }

        $validated['NOMINAL'] = (int) $validated['QTY']
            * (int) $validated['VOLUME']
            * (float) $validated['HARGA_SATUAN'];

        $rka = DtlProgramKerja::create($validated);
        $rka->load('programKerja');

        return $this->created(new RkaResource($rka), 'RKA berhasil ditambahkan.');
    }

    public function show($id)
    {
        $rka = DtlProgramKerja::with([
            'programKerja.kegiatan', 
            'programKerja.coa', 
            'programKerja.tahunAnggaran', 
            'sumberDana'
        ])->find($id);

        if (!$rka) {
            return $this->error('RKA tidak ditemukan.', 404);
        }

        return $this->success(new RkaResource($rka));
    }

    public function byProgramKerja($idProgramKerja)
    {
        $programKerja = MstProgramKerja::with(['kegiatan', 'coa', 'tahunAnggaran'])
            ->find($idProgramKerja);

        if (!$programKerja) {
            return $this->error('Program kerja (RKT) tidak ditemukan.', 404);
        }

        $rkaList = DtlProgramKerja::with([
            'programKerja.kegiatan',
            'programKerja.coa',
            'programKerja.tahunAnggaran',
            'sumberDana'
        ])
            ->withCount('detailFpds')
            ->where('ID_PROGRAM_KERJA', $idProgramKerja)
            ->orderBy('ID_DT_PROGKER')
            ->get();

        $totalPagu = (float) $programKerja->TOTAL_PROGKER;
        $totalDipakai = (float) $rkaList->sum('NOMINAL');

        return $this->success([
            'program_kerja' => [
                'ID_PROGRAM_KERJA' => $programKerja->ID_PROGRAM_KERJA,
                'PROGRAM_KERJA' => $programKerja->PROGRAM_KERJA,
                'NAMA_KEGIATAN' => optional($programKerja->kegiatan)->DESKRIPSI_KEGIATAN,
                'KODE_COA' => optional($programKerja->coa)->KODE_COA,
                'NAMA_COA' => optional($programKerja->coa)->DESKRIPSI_COA,
                'TAHUN_ANGGARAN' => optional($programKerja->tahunAnggaran)->DESKRIPSI_TAHUN_ANGGARAN,
            ],
            'anggaran' => [
                'TOTAL_PAGU' => $totalPagu,
                'TOTAL_DIPAKAI' => $totalDipakai,
                'SISA_PAGU' => $totalPagu - $totalDipakai,
            ],
            'rka' => RkaResource::collection($rkaList),
        ]);
    }

    public function update(UpdateRkaRequest $request, $id)
    {
        $rka = DtlProgramKerja::find($id);

        if (!$rka) {
            return $this->error('RKA tidak ditemukan.', 404);
        }

        // Cek status program kerja — tidak boleh edit jika sudah Disetujui/Terkunci
        $programKerja = $rka->programKerja;
        if ($programKerja) {
            $status = $programKerja->status;
            if (in_array($status, ['Disetujui', 'Terkunci'])) {
                return $this->error("RKA tidak dapat diubah karena status program kerja sudah \"{$status}\".", 403);
            }
        }

        $validated = $request->validated();
        $validated['NOMINAL'] = (int) ($validated['QTY'] ?? $rka->QTY)
            * (int) ($validated['VOLUME'] ?? $rka->VOLUME)
            * (float) ($validated['HARGA_SATUAN'] ?? $rka->HARGA_SATUAN);

        $rka->update($validated);

        $rka->refresh()->load('programKerja');

        return $this->success(new RkaResource($rka), 'RKA berhasil diubah.');
    }

    public function verifikasi(Request $request, $idProgramKerja)
    {
        $programKerja = MstProgramKerja::with(['detailProgramKerjas.sumberDana', 'validatorProgramKerja'])
            ->active()
            ->find($idProgramKerja);

        if (!$programKerja) {
            return $this->error('Program Kerja (RKT) tidak ditemukan.', 404);
        }

        // Constraint 1: RKT sudah disetujui (punya NIP_VALIDATOR_PROGKER)
        // Berdasarkan keterangan dosen: verifikasi RKA mengisi NIP_VALIDATOR_PROGKER
        // Jadi jika sudah terisi, berarti sudah diverifikasi
        if (!empty($programKerja->NIP_VALIDATOR_PROGKER)) {
            return $this->error('Program Kerja ini sudah diverifikasi sebelumnya.', 403);
        }

        // Constraint 2: RKA (Detail Program Kerja) harus sudah ada minimal 1
        $rkaList = $programKerja->detailProgramKerjas;
        if ($rkaList->isEmpty()) {
            return $this->error(
                'Verifikasi gagal: Program Kerja belum memiliki rincian kegiatan (RKA). Tambahkan minimal 1 item RKA terlebih dahulu.',
                422
            );
        }

        // Constraint 3: Total RKA tidak boleh melebihi pagu RKT
        $totalRka = (float) $rkaList->sum('NOMINAL');
        $totalPagu = (float) $programKerja->TOTAL_PROGKER;
        if ($totalRka > $totalPagu) {
            return $this->error(
                sprintf(
                    'Verifikasi gagal: Total RKA (%s) melebihi Pagu RKT (%s). Sesuaikan nominal rincian kegiatan.',
                    number_format($totalRka, 0, ',', '.'),
                    number_format($totalPagu, 0, ',', '.')
                ),
                422
            );
        }

        // Constraint 4: Semua item RKA harus memiliki sumber dana yang valid
        $invalidRka = $rkaList->filter(fn ($item) => empty($item->ID_REF_DANA));
        if ($invalidRka->isNotEmpty()) {
            return $this->error(
                'Verifikasi gagal: Terdapat ' . $invalidRka->count() . ' item RKA yang belum memiliki sumber dana. Lengkapi data sumber dana terlebih dahulu.',
                422
            );
        }

        // Cek user merupakan Kepala Sekolah (jabatan_id = 1)
        $validatorNip = $request->user()?->NIP_KARYAWAN;
        if (empty($validatorNip)) {
            return $this->error('User login tidak valid.', 403);
        }

        $token = $request->user()->currentAccessToken();
        $roleAbility = collect($token ? $token->abilities : [])
            ->first(fn($a) => str_starts_with($a, 'role_id:'));

        $jabatanId = $roleAbility ? (int) str_replace('role_id:', '', $roleAbility) : null;

        if ($jabatanId !== 1) {
            return $this->error('Hanya Kepala Sekolah yang dapat memverifikasi RKA.', 403);
        }

        // Simpan validator
        $updated = MstProgramKerja::whereKey($idProgramKerja)
            ->whereNull('NIP_VALIDATOR_PROGKER')
            ->update(['NIP_VALIDATOR_PROGKER' => $validatorNip]);

        if ($updated === 0) {
            return $this->error('Program Kerja sudah diverifikasi.', 403);
        }

        return $this->success(null, 'RKA berhasil diverifikasi.');
    }

    public function destroy($id)
    {
        $rka = DtlProgramKerja::with('detailFpds')->find($id);

        if (!$rka) {
            return $this->error('RKA tidak ditemukan.', 404);
        }

        // Cek status program kerja — tidak boleh hapus jika sudah Disetujui/Terkunci
        $programKerja = $rka->programKerja;
        if ($programKerja) {
            $status = $programKerja->status;
            if (in_array($status, ['Disetujui', 'Terkunci'])) {
                return $this->error("RKA tidak dapat dihapus karena status program kerja sudah \"{$status}\".", 403);
            }
        }

        if ($rka->detailFpds()->count() > 0) {
            return $this->error('Akses Ditolak. RKA tidak dapat dihapus karena sudah dipakai dalam transaksi (FPD).', 403);
        }

        $rka->delete();

        return $this->success(null, 'RKA berhasil dihapus.');
    }
}
