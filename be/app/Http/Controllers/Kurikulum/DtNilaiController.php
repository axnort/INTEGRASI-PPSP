<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreDtNilaiRequest;
use App\Http\Requests\Kurikulum\UpdateDtNilaiRequest;
use App\Http\Resources\Kurikulum\DtNilaiResource;
use App\Models\Kurikulum\DtNilai;
use App\Models\Kurikulum\MstKelas;
use App\Models\Kurikulum\MstMapel;
use App\Models\Kurikulum\RefTa;
use App\Models\Kurikulum\SiswaKelas;
use Illuminate\Http\Request;
use App\Services\AutoIncrementManual;

class DtNilaiController extends Controller
{
    public function index(Request $request)
    {
        $query = DtNilai::with([
            'siswaKelas.siswa',
            'siswaKelas.kelas',
            'mapel',
        ]);

        if ($request->filled('KODE_MAPEL')) {
            $query->where('KODE_MAPEL', $request->KODE_MAPEL);
        }

        if ($request->filled('JENIS_NILAI')) {
            $query->where('JENIS_NILAI', $request->JENIS_NILAI);
        }

        if ($request->filled('ID_KELAS') || $request->filled('KODE_TA')) {
            $query->whereHas('siswaKelas', function ($q) use ($request) {
                if ($request->filled('ID_KELAS')) {
                    $q->where('ID_KELAS', $request->ID_KELAS);
                }

                if ($request->filled('KODE_TA')) {
                    $q->where('KODE_TA', $request->KODE_TA);
                }
            });
        }

        $dtNilai = $query->orderBy('ID_DT_NILAI', 'asc')->get();

        return response()->json([
            'message' => 'Daftar semua nilai',
            'data' => DtNilaiResource::collection($dtNilai)
        ]);
    }

    public function store(StoreDtNilaiRequest $request)
    {
        $data = $request->validated();
        $data['ID_DT_NILAI'] = AutoIncrementManual::generateId('dt_nilai', 'ID_DT_NILAI');

        $existingNilaiList = DtNilai::where('ID_SISWA_KELAS', $data['ID_SISWA_KELAS'])
            ->where('KODE_MAPEL', $data['KODE_MAPEL'])
            ->where('JENIS_NILAI', $data['JENIS_NILAI'])
            ->orderByDesc('ID_DT_NILAI')
            ->get();

        if ($existingNilaiList->isNotEmpty()) {
            $targetNilai = $existingNilaiList->first();
            $oldValue = $targetNilai->NILAI_KOMPONEN;

            $targetNilai->update([
                'NILAI_KOMPONEN' => $data['NILAI_KOMPONEN'],
            ]);

            DtNilai::where('ID_SISWA_KELAS', $data['ID_SISWA_KELAS'])
                ->where('KODE_MAPEL', $data['KODE_MAPEL'])
                ->where('JENIS_NILAI', $data['JENIS_NILAI'])
                ->where('ID_DT_NILAI', '!=', $targetNilai->ID_DT_NILAI)
                ->delete();

            $targetNilai->load(['siswaKelas.siswa', 'siswaKelas.kelas', 'mapel']);

            return response()->json([
                'message' => 'Nilai berhasil diperbarui',
                'mode' => 'update',
                'detail' => [
                    'jenis_nilai' => $data['JENIS_NILAI'],
                    'old_value' => $oldValue,
                    'new_value' => $targetNilai->NILAI_KOMPONEN,
                    'siswa_name' => $targetNilai->siswaKelas?->siswa?->NAMA_SISWA_TETAP,
                ],
                'data' => new DtNilaiResource($targetNilai),
            ], 200);
        }

        $dtNilai = new DtNilai($data);
        $dtNilai->ID_DT_NILAI = $data['ID_DT_NILAI'];
        $dtNilai->save();
        $dtNilai->load(['siswaKelas.siswa', 'siswaKelas.kelas', 'mapel']);

        return response()->json([
            'message' => 'Nilai berhasil ditambahkan',
            'mode' => 'create',
            'detail' => [
                'jenis_nilai' => $data['JENIS_NILAI'],
                'old_value' => null,
                'new_value' => $dtNilai->NILAI_KOMPONEN,
                'siswa_name' => $dtNilai->siswaKelas?->siswa?->NAMA_SISWA_TETAP,
            ],
            'data' => new DtNilaiResource($dtNilai)
        ], 201);
    }

    public function deleteByKomponen(Request $request)
    {
        $data = $request->validate([
            'ID_SISWA_KELAS' => 'required|exists:siswa_kelas,ID_SISWA_KELAS',
            'KODE_MAPEL' => 'required|exists:mst_mapel,KODE_MAPEL',
            'JENIS_NILAI' => 'required|string|max:100',
        ]);

        $nilaiList = DtNilai::where('ID_SISWA_KELAS', $data['ID_SISWA_KELAS'])
            ->where('KODE_MAPEL', $data['KODE_MAPEL'])
            ->where('JENIS_NILAI', $data['JENIS_NILAI'])
            ->orderByDesc('ID_DT_NILAI')
            ->get();

        if ($nilaiList->isEmpty()) {
            return response()->json([
                'message' => 'Nilai tidak ditemukan untuk dihapus.',
            ], 404);
        }

        $targetNilai = $nilaiList->first();
        $deletedValue = $targetNilai->NILAI_KOMPONEN;
        $siswaName = optional(optional($targetNilai->siswaKelas)->siswa)->NAMA_SISWA_TETAP;

        DtNilai::where('ID_SISWA_KELAS', $data['ID_SISWA_KELAS'])
            ->where('KODE_MAPEL', $data['KODE_MAPEL'])
            ->where('JENIS_NILAI', $data['JENIS_NILAI'])
            ->delete();

        return response()->json([
            'message' => 'Nilai berhasil dihapus',
            'mode' => 'delete',
            'detail' => [
                'jenis_nilai' => $data['JENIS_NILAI'],
                'deleted_value' => $deletedValue,
                'siswa_name' => $siswaName,
            ],
        ], 200);
    }

    public function show(DtNilai $dtNilai)
    {
        return response()->json([
            'message' => 'Detail nilai ditemukan',
            'data' => new DtNilaiResource($dtNilai->load(['siswaKelas.siswa', 'siswaKelas.kelas', 'mapel']))
        ]);
    }

    public function update(UpdateDtNilaiRequest $request, DtNilai $dtNilai)
    {
        $data = $request->validated();

        $dtNilai->update($data);

        return response()->json([
            'message' => 'Nilai berhasil diperbarui',
            'data' => new DtNilaiResource($dtNilai->load(['siswaKelas.siswa', 'siswaKelas.kelas', 'mapel']))
        ]);
    }

    public function destroy(DtNilai $dtNilai)
    {
        $dtNilai->delete();

        return response()->json([
            'message' => 'Nilai berhasil dihapus'
        ]);
    }

    public function search(Request $request)
    {
        $request->validate([
            'keyword' => 'required|string|max:255',
        ]);

        $keyword = $request->keyword;

        $nilai = DtNilai::with([
            'siswaKelas.siswa',
            'siswaKelas.kelas',
            'mapel'
        ])
            ->where(function ($query) use ($keyword) {
                $query->where('JENIS_NILAI', 'like', "%{$keyword}%")
                    ->orWhere('KODE_MAPEL', 'like', "%{$keyword}%")
                    ->orWhereHas('mapel', function ($q) use ($keyword) {
                        $q->where('NAMA_MAPEL', 'like', "%{$keyword}%");
                    })
                    ->orWhereHas('siswaKelas.siswa', function ($q) use ($keyword) {
                        $q->where('NAMA_SISWA_TETAP', 'like', "%{$keyword}%")
                            ->orWhere('NISN_SISWA', 'like', "%{$keyword}%");
                    });
            })
            ->orderBy('ID_DT_NILAI', 'asc')
            ->get();

        return response()->json([
            'message' => $nilai->isEmpty() ? 'Data nilai tidak ditemukan' : 'Data nilai ditemukan',
            'data' => DtNilaiResource::collection($nilai)
        ], 200);
    }

    public function kelasOptionsByMapel(Request $request)
    {
        $request->validate([
            'KODE_MAPEL' => 'required|exists:mst_mapel,KODE_MAPEL',
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
        ]);

        $kodeMapel = $request->KODE_MAPEL;
        $kodeTa = $request->KODE_TA;

        $mapel = MstMapel::with(['tingkat', 'programKeahlian'])->findOrFail($kodeMapel);

        $kelas = MstKelas::with([
            'tingkat',
        ])->withCount([
            'siswaKelas as total_siswa' => function ($q) use ($kodeTa, $mapel) {
                $q->where('KODE_TA', $kodeTa)
                  ->whereHas('nilai', function ($sq) use ($mapel) {
                      $sq->where('KODE_MAPEL', $mapel->KODE_MAPEL);
                  });
            }
        ])
            ->where('ID_TINGKAT', $mapel->ID_TINGKAT)
            ->whereHas('siswaKelas', function ($q) use ($kodeTa, $mapel) {
                $q->where('KODE_TA', $kodeTa)
                  ->whereHas('nilai', function ($sq) use ($mapel) {
                      $sq->where('KODE_MAPEL', $mapel->KODE_MAPEL);
                  });
            })
            ->orderBy('KODE_KELAS', 'asc')
            ->get([
                'ID_KELAS',
                'ID_TINGKAT',
                'KODE_KELAS',
                'NIP_KARYAWAN',
            ]);

        $ta = RefTa::find($kodeTa);

        return response()->json([
            'message' => 'Daftar kelas untuk mapel berhasil diambil',
            'data' => $kelas,
            'meta' => [
                'mapel' => [
                    'KODE_MAPEL' => $mapel->KODE_MAPEL,
                    'NAMA_MAPEL' => $mapel->NAMA_MAPEL,
                    'SEMESTER_MAPEL' => optional($mapel->tahunAjaran)->SEMESTER,
                    'FASE' => $mapel->FASE,
                    'ID_TINGKAT' => $mapel->ID_TINGKAT,
                    'ID_PROG_KEAHLIAN' => $mapel->ID_PROG_KEAHLIAN,
                    'PROGRAM_KEAHLIAN' => optional($mapel->programKeahlian)->NAMA_PROG_KEAHLIAN ?? optional($mapel->programKeahlian)->NAMA_PROGRAM_KEAHLIAN,
                    'TINGKAT' => optional($mapel->tingkat)->NAMA_TINGKAT ?? optional($mapel->tingkat)->TINGKAT,
                ],
                'tahun_ajaran' => [
                    'KODE_TA' => $ta?->KODE_TA,
                    'TA' => $ta?->TA,
                    'SEMESTER' => $ta?->SEMESTER,
                ],
            ],
        ]);
    }

    public function daftarNilaiKelasMapel(Request $request)
    {
        $request->validate([
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'KODE_MAPEL' => 'required|exists:mst_mapel,KODE_MAPEL',
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'keyword' => 'nullable|string|max:255',
        ]);

        $idKelas = $request->ID_KELAS;
        $kodeMapel = $request->KODE_MAPEL;
        $kodeTa = $request->KODE_TA;
        $keyword = $request->keyword;

        $kelas = MstKelas::findOrFail($idKelas);
        $mapel = MstMapel::with(['tingkat', 'programKeahlian'])->findOrFail($kodeMapel);
        $ta = RefTa::find($kodeTa);

        $hasMatchingSiswa = $kelas->siswaKelas()
            ->where('KODE_TA', $kodeTa)
            ->whereHas('nilai', function ($q) use ($mapel) {
                $q->where('KODE_MAPEL', $mapel->KODE_MAPEL);
            })
            ->exists();

        if ((int) $kelas->ID_TINGKAT !== (int) $mapel->ID_TINGKAT || !$hasMatchingSiswa) {
            return response()->json([
                'message' => 'Kelas tidak sesuai dengan program keahlian atau tingkat mapel.',
            ], 422);
        }

        $siswaKelas = SiswaKelas::with([
            'siswa',
            'nilai' => function ($q) use ($kodeMapel) {
                $q->where('KODE_MAPEL', $kodeMapel)
                    ->orderBy('ID_DT_NILAI', 'desc');
            }
        ])
            ->where('ID_KELAS', $idKelas)
            ->where('KODE_TA', $kodeTa)
            ->whereHas('nilai', function ($q) use ($kodeMapel) {
                $q->where('KODE_MAPEL', $kodeMapel);
            })
            ->when($keyword, function ($q) use ($keyword) {
                $q->whereHas('siswa', function ($sub) use ($keyword) {
                    $sub->where('NAMA_SISWA_TETAP', 'like', "%{$keyword}%")
                        ->orWhere('NISN_SISWA', 'like', "%{$keyword}%");
                });
            })
            ->orderBy('ID_SISWA_KELAS', 'asc')
            ->get();

        $rows = $siswaKelas->map(function ($item, $index) {
            $nilaiCollection = $item->nilai ?? collect();

            return [
                'id' => $item->ID_SISWA_KELAS,
                'no' => $index + 1,
                'nisn' => $item->siswa?->NISN_SISWA,
                'nama' => $item->siswa?->NAMA_SISWA_TETAP,
                'tp1' => $this->getNilaiKomponen($nilaiCollection, ['TP1']),
                'tp2' => $this->getNilaiKomponen($nilaiCollection, ['TP2']),
                'tp3' => $this->getNilaiKomponen($nilaiCollection, ['TP3']),
                'tp4' => $this->getNilaiKomponen($nilaiCollection, ['TP4']),
                'tp5' => $this->getNilaiKomponen($nilaiCollection, ['TP5']),
                'tp6' => $this->getNilaiKomponen($nilaiCollection, ['TP6']),
                'tp7' => $this->getNilaiKomponen($nilaiCollection, ['TP7']),
                'tp8' => $this->getNilaiKomponen($nilaiCollection, ['TP8']),
                'tp9' => $this->getNilaiKomponen($nilaiCollection, ['TP9']),
                'tp10' => $this->getNilaiKomponen($nilaiCollection, ['TP10']),
                'naSumatif' => $this->getNilaiKomponen($nilaiCollection, ['NA_SUMATIF', 'NA SUMATIF']),
                'nonTes' => $this->getNilaiKomponen($nilaiCollection, ['NON_TES', 'NON TES']),
                'tes' => $this->getNilaiKomponen($nilaiCollection, ['TES']),
                'naSas' => $this->getNilaiKomponen($nilaiCollection, ['NA_SAS', 'NA SAS']),
                'nilaiRapor' => $this->getNilaiKomponen($nilaiCollection, ['NILAI_RAPOR', 'RAPOR']),
                'baikDiTpNo' => '-',
                'cukupDiTpNo' => '-',
                'deskripsi1' => '-',
                'deskripsi2' => '-',
            ];
        })->values();

        return response()->json([
            'message' => 'Daftar nilai kelas mapel berhasil diambil',
            'data' => $rows,
            'meta' => [
                'kelas' => [
                    'ID_KELAS' => $kelas->ID_KELAS,
                    'KODE_KELAS' => $kelas->KODE_KELAS,
                    'ID_TINGKAT' => $kelas->ID_TINGKAT,
                    'ID_PROG_KEAHLIAN' => $mapel->ID_PROG_KEAHLIAN,
                    'TINGKAT' => optional($kelas->tingkat)->NAMA_TINGKATAN ?? optional($kelas->tingkat)->NAMA_TINGKAT,
                    'PROGRAM_KEAHLIAN' => optional($mapel->programKeahlian)->NAMA_PROG_KEAHLIAN ?? optional($mapel->programKeahlian)->NAMA_PROGRAM_KEAHLIAN,
                ],
            'mapel' => [
                    'KODE_MAPEL' => $mapel->KODE_MAPEL,
                    'NAMA_MAPEL' => $mapel->NAMA_MAPEL,
                    'SEMESTER_MAPEL' => optional($mapel->tahunAjaran)->SEMESTER,
                    'FASE' => $mapel->FASE,
                    'ID_TINGKAT' => $mapel->ID_TINGKAT,
                    'ID_PROG_KEAHLIAN' => $mapel->ID_PROG_KEAHLIAN,
                    'PROGRAM_KEAHLIAN' => optional($mapel->programKeahlian)->NAMA_PROG_KEAHLIAN ?? optional($mapel->programKeahlian)->NAMA_PROGRAM_KEAHLIAN,
                    'TINGKAT' => optional($mapel->tingkat)->NAMA_TINGKAT ?? optional($mapel->tingkat)->TINGKAT,
                ],
                'tahun_ajaran' => [
                    'KODE_TA' => $ta?->KODE_TA,
                    'TA' => $ta?->TA,
                    'SEMESTER' => $ta?->SEMESTER,
                ],
                'total' => $rows->count(),
            ],
        ]);
    }

    public function transkripNilaiKelas(Request $request)
    {
        $request->validate([
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'JENIS_NILAI' => 'nullable|string|max:100',
            'sort' => 'nullable|in:asc,desc',
        ]);

        $idKelas = $request->query('ID_KELAS');
        $kodeTa = $request->query('KODE_TA');
        $jenisNilai = $request->query('JENIS_NILAI');
        $sort = $request->query('sort', 'desc');

        $query = DtNilai::with([
            'siswaKelas.siswa',
            'siswaKelas.kelas',
            'mapel'
        ])->whereHas('siswaKelas', function ($q) use ($idKelas, $kodeTa) {
            $q->where('ID_KELAS', $idKelas)
                ->where('KODE_TA', $kodeTa);
        });

        if ($jenisNilai) {
            $query->where('JENIS_NILAI', $jenisNilai);
        }

        $nilai = $query->orderBy('NILAI_KOMPONEN', $sort)->get();

        return response()->json([
            'message' => 'Transkrip nilai kelas berhasil diambil',
            'filter' => [
                'ID_KELAS' => $idKelas,
                'KODE_TA' => $kodeTa,
                'JENIS_NILAI' => $jenisNilai,
                'sort' => $sort,
            ],
            'data' => DtNilaiResource::collection($nilai)
        ]);
    }

    private function getNilaiKomponen($nilaiCollection, array $aliases)
    {
        foreach ($aliases as $alias) {
            $item = $nilaiCollection->first(function ($nilai) use ($alias) {
                return strtoupper(trim((string) $nilai->JENIS_NILAI)) === strtoupper(trim($alias));
            });

            if ($item) {
                return $item->NILAI_KOMPONEN;
            }
        }

        return '-';
    }
}
