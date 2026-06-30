<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\DetailKehadiranPerMapelRequest;
use App\Http\Requests\Kurikulum\RekapPresensiKelasRequest;
use App\Http\Requests\Kurikulum\SearchPresensiSiswaRequest;
use App\Http\Requests\Kurikulum\StorePresensiJadwalRequest;
use App\Http\Requests\Kurikulum\StorePresensiSiswaRequest;
use App\Http\Requests\Kurikulum\UpdatePresensiSiswaRequest;
use App\Http\Resources\Kurikulum\PresensiSiswaResource;
use App\Models\Kurikulum\TrJadwal;
use App\Models\Kurikulum\PresensiSiswa;
use App\Models\Kurikulum\RefTa;
use App\Models\Kurikulum\SiswaKelas;
use App\Models\Kurikulum\MstKelas;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\RekapPresensiKelasExport;

class PresensiSiswaController extends Controller
{
    private function countAttendanceStatus($items, array $statuses)
    {
        return $items->whereIn('STATUS_PRESENSI_SISWA', $statuses)->count();
    }

    private function getAuthenticatedStudentId(Request $request)
    {
        $user = $request->user();

        return $user?->ID_SISWA_TETAP
            ?? $user?->id
            ?? null;
    }

    private function getCurrentStudentClassId(Request $request)
    {
        $studentId = $this->getAuthenticatedStudentId($request);

        if (!$studentId) {
            return null;
        }

        $currentTa = RefTa::where('IS_CURRENT', 1)->first();

        $query = SiswaKelas::where('ID_SISWA_TETAP', $studentId);

        if ($currentTa) {
            $activeClassId = (clone $query)
                ->where('KODE_TA', $currentTa->KODE_TA)
                ->orderByDesc('KODE_TA')
                ->value('ID_SISWA_KELAS');

            if ($activeClassId) {
                return $activeClassId;
            }
        }

        return $query->orderByDesc('KODE_TA')->value('ID_SISWA_KELAS');
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $presensiSiswa = PresensiSiswa::with([
            'siswaKelas.kelas',
            'jadwal.mapel'
        ]);

        if ($request->filled('KODE_KELAS')) {
            $presensiSiswa->whereHas('siswaKelas.kelas', function ($query) use ($request) {
                $query->where('KODE_KELAS', $request->KODE_KELAS);
            });
        }

        if ($request->filled('NAMA_MAPEL')) {
            $presensiSiswa->whereHas('jadwal.mapel', function ($query) use ($request) {
                $query->where('NAMA_MAPEL', $request->NAMA_MAPEL);
            });
        }

        return response()->json([
            'message' => 'Daftar semua presensi siswa',
            'data' => PresensiSiswaResource::collection($presensiSiswa->get()),
        ], 200);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(StorePresensiSiswaRequest $request)
    {
        $validated = $request->validated();
        $presensiSiswa = PresensiSiswa::create($validated);

        return response()->json([
            'message' => 'Presensi siswa berhasil ditambahkan',
            'data' => new PresensiSiswaResource($presensiSiswa->load(['siswaKelas.kelas', 'jadwal.mapel'])),
        ], 201);
    }

    /**
     * Display the specified resource.
     */
    public function show(PresensiSiswa $presensiSiswa)
    {
        $presensiSiswa->load(['siswaKelas.kelas', 'jadwal.mapel']);

        return response()->json([
            'message' => 'Detail presensi siswa ditemukan',
            'data' => new PresensiSiswaResource($presensiSiswa)
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdatePresensiSiswaRequest $request, PresensiSiswa $presensiSiswa)
    {
        $validated = $request->validated();
        $presensiSiswa->update($validated);
        $presensiSiswa->load(['siswaKelas.kelas', 'jadwal.mapel']);

        return response()->json([
            'message' => 'Status presensi siswa berhasil di ubah',
            'data' => new PresensiSiswaResource($presensiSiswa)
        ]);

    }

    public function daftarSiswaJadwal(TrJadwal $trJadwal)
    {
        $currentTa = RefTa::where('IS_CURRENT', 1)->first();

        $siswaKelas = SiswaKelas::with(['siswa', 'kelas'])
            ->where('ID_KELAS', $trJadwal->ID_KELAS)
            ->when($currentTa, function ($query) use ($currentTa) {
                $query->where('KODE_TA', $currentTa->KODE_TA);
            })
            ->orderBy('ID_SISWA_KELAS', 'asc')
            ->get();

        $presensiBySiswaKelas = PresensiSiswa::where('ID_TR_JADWAL', $trJadwal->ID_TR_JADWAL)
            ->get()
            ->keyBy('ID_SISWA_KELAS');

        $data = $siswaKelas->map(function ($item) use ($presensiBySiswaKelas) {
            $presensi = $presensiBySiswaKelas->get($item->ID_SISWA_KELAS);

            return [
                'ID_SISWA_KELAS' => $item->ID_SISWA_KELAS,
                'ID_SISWA_TETAP' => $item->ID_SISWA_TETAP,
                'NISN_SISWA' => optional($item->siswa)->NISN_SISWA,
                'NAMA_SISWA_TETAP' => optional($item->siswa)->NAMA_SISWA_TETAP,
                'NO_HP_SISWA' => optional($item->siswa)->NO_HP_SISWA,
                'ID_PRESENSI_SISWA' => $presensi?->ID_PRESENSI_SISWA,
                'STATUS_PRESENSI_SISWA' => $presensi?->STATUS_PRESENSI_SISWA ?? 'Hadir',
            ];
        })->values();

        return response()->json([
            'message' => 'Daftar siswa untuk jadwal berhasil diambil',
            'data' => $data,
        ], 200);
    }

    public function simpanPresensiJadwal(StorePresensiJadwalRequest $request, TrJadwal $trJadwal)
    {
        $validated = $request->validated();

        $currentTa = RefTa::where('IS_CURRENT', 1)->first();

        $allowedSiswaKelas = SiswaKelas::where('ID_KELAS', $trJadwal->ID_KELAS)
            ->when($currentTa, function ($query) use ($currentTa) {
                $query->where('KODE_TA', $currentTa->KODE_TA);
            })
            ->pluck('ID_SISWA_KELAS')
            ->all();

        foreach ($validated['presensi'] as $item) {
            if (!in_array($item['ID_SISWA_KELAS'], $allowedSiswaKelas, true)) {
                return response()->json([
                    'message' => 'Ada siswa yang tidak sesuai dengan kelas jadwal ini.',
                ], 422);
            }

            PresensiSiswa::updateOrCreate(
                [
                    'ID_TR_JADWAL' => $trJadwal->ID_TR_JADWAL,
                    'ID_SISWA_KELAS' => $item['ID_SISWA_KELAS'],
                ],
                [
                    'STATUS_PRESENSI_SISWA' => $item['STATUS_PRESENSI_SISWA'],
                ]
            );
        }

        return response()->json([
            'message' => 'Presensi siswa berhasil disimpan',
        ], 200);
    }

    /**
     * . Generate presensi harian per minggu untuk semua jadwal dan siswa kelas tertentu.
     */
    // public function generatePresensiHarianPerMinggu(Request $request)
    // {
    //     $data = $request->validate([
    //         'tanggal_mulai' => 'required|date',
    //         'tanggal_selesai' => 'required|date|after_or_equal:tanggal_mulai',
    //         'ID_SISWA_KELAS' => 'nullable|array',
    //         'ID_SISWA_KELAS.*' => 'exists:siswa_kelas,ID_SISWA_KELAS',
    //     ]);

    //     $jadwalList = TrJadwal::whereBetween('TGL_JADWAL', [
    //         $data['tanggal_mulai'],
    //         $data['tanggal_selesai']
    //     ])->get();

    //     if ($jadwalList->isEmpty()) {
    //         return response()->json([
    //             'message' => 'Tidak ada jadwal pada rentang tanggal tersebut'
    //         ], 404);
    //     }

    //     $siswaList = isset($data['ID_SISWA_KELAS'])
    //         ? SiswaKelas::whereIn('ID_SISWA_KELAS', $data['ID_SISWA_KELAS'])->get()
    //         : SiswaKelas::all();

    //     if ($siswaList->isEmpty()) {
    //         return response()->json([
    //             'message' => 'Data siswa kelas tidak ditemukan'
    //         ], 404);
    //     }

    //     $generated = [];

    //     foreach ($jadwalList as $jadwal) {
    //         foreach ($siswaList as $siswa) {
    //             $presensi = PresensiSiswa::firstOrCreate(
    //                 [
    //                     'ID_TR_JADWAL' => $jadwal->ID_TR_JADWAL,
    //                     'ID_SISWA_KELAS' => $siswa->ID_SISWA_KELAS,
    //                 ],
    //                 [
    //                     'STATUS_PRESENSI_SISWA' => 'A'
    //                 ]
    //             );

    //             $generated[] = $presensi;
    //         }
    //     }

    //     return response()->json([
    //         'message' => 'Generate presensi harian per minggu berhasil',
    //         'total_data' => count($generated),
    //         'data' => $generated
    //     ], 201);
    // }

     /**
     * Mencari Status Presensi Siswa
     * Berdasarkan NISN atau nama siswa
     */
    public function searchPresensi(SearchPresensiSiswaRequest $request)
    {
        $keyword = $request->validated()['keyword'];

        $data = PresensiSiswa::with(['jadwal.mapel', 'siswaKelas.siswa', 'siswaKelas.kelas'])
            ->whereHas('siswaKelas.siswa', function ($query) use ($keyword) {
                $query->where('NISN_SISWA', 'like', "%{$keyword}%")
                      ->orWhere('NAMA_SISWA_TETAP', 'like', "%{$keyword}%");
            })
            ->get();

        if ($data->isEmpty()) {
            return response()->json([
                'message' => 'Data presensi siswa tidak ditemukan'
            ], 404);
        }

        return response()->json([
            'message' => 'Data presensi siswa ditemukan',
            'data' => PresensiSiswaResource::collection($data)
        ], 200);
    }


    /**
     * Melihat Detail Kehadiran Per Mapel
     * Filter berdasarkan nama mata pelajaran
     */
    public function detailKehadiranPerMapel(DetailKehadiranPerMapelRequest $request)
    {
        $studentId = $this->getAuthenticatedStudentId($request);

        if (!$studentId) {
            return response()->json([
                'message' => 'Identitas siswa tidak ditemukan',
            ], 401);
        }

        $idSiswaKelas = $this->getCurrentStudentClassId($request);

        if (!$idSiswaKelas) {
            return response()->json([
                'message' => 'Data kelas aktif siswa tidak ditemukan',
            ], 404);
        }

        $namaMapel = trim((string) $request->NAMA_MAPEL);

        $query = PresensiSiswa::with([
                'jadwal.mapel',
                'siswaKelas.siswa',
                'siswaKelas.kelas',
                'siswaKelas.tahunAjaran',
            ])
            ->where('ID_SISWA_KELAS', $idSiswaKelas);

        if ($namaMapel !== '') {
            $query->whereHas('jadwal.mapel', function ($subQuery) use ($namaMapel) {
                $subQuery->where('NAMA_MAPEL', 'like', "%{$namaMapel}%");
            });
        }

        $data = $query->get();

        if ($data->isEmpty()) {
            return response()->json([
                'message' => 'Detail kehadiran per mata pelajaran tidak ditemukan'
            ], 404);
        }

        $rekapPerMapel = $data->groupBy(function ($item) {
                return optional(optional($item->jadwal)->mapel)->KODE_MAPEL ?? 'UNKNOWN';
            })
            ->map(function ($items) {
                $first = $items->first();
                $hadir = $this->countAttendanceStatus($items, ['Hadir', 'H']);
                $izin = $this->countAttendanceStatus($items, ['Izin', 'I']);
                $sakit = $this->countAttendanceStatus($items, ['Sakit', 'S']);
                $alpha = $this->countAttendanceStatus($items, ['Alpha', 'A']);
                $total = $items->count();

                return [
                    'KODE_MAPEL' => optional(optional($first->jadwal)->mapel)->KODE_MAPEL,
                    'NAMA_MAPEL' => optional(optional($first->jadwal)->mapel)->NAMA_MAPEL,
                    'SEMESTER_MAPEL' => optional(optional(optional($first->jadwal)->mapel)->tahunAjaran)->SEMESTER,
                    'kelas' => optional(optional($first->siswaKelas)->kelas)->KODE_KELAS,
                    'kode_ta' => optional($first->siswaKelas)->KODE_TA,
                    'hadir' => $hadir,
                    'izin' => $izin,
                    'sakit' => $sakit,
                    'alpha' => $alpha,
                    'total_presensi' => $total,
                    'persentase_kehadiran' => $total > 0 ? round(($hadir / $total) * 100, 2) : 0,
                    'detail_presensi' => $items->map(function ($presensi) {
                        return [
                            'ID_PRESENSI_SISWA' => $presensi->ID_PRESENSI_SISWA,
                            'ID_TR_JADWAL' => $presensi->ID_TR_JADWAL,
                            'tanggal_jadwal' => optional($presensi->jadwal)->TGL_JADWAL,
                            'hari_jadwal' => optional($presensi->jadwal)->HARI_JADWAL,
                            'jam_mulai' => optional($presensi->jadwal)->JAM_MULAI_MAPEL,
                            'jam_selesai' => optional($presensi->jadwal)->JAM_SELESAI_MAPEL,
                            'status_presensi' => $presensi->STATUS_PRESENSI_SISWA,
                        ];
                    })->values(),
                ];
            })
            ->sortBy('NAMA_MAPEL')
            ->values();

        return response()->json([
            'message' => 'Detail kehadiran per mata pelajaran berhasil diambil',
            'filter' => [
                'NAMA_MAPEL' => $namaMapel !== '' ? $namaMapel : null,
            ],
            'data' => $rekapPerMapel,
        ], 200);
    }

    public function rekapPresensiSiswaKelas(Request $request, SiswaKelas $siswaKelas)
    {
        $semester = $request->filled('SEMESTER') ? (string) $request->SEMESTER : null;
        $semesterLabel = $semester === '1' ? 'Ganjil' : ($semester === '2' ? 'Genap' : $semester);

        $items = PresensiSiswa::with(['jadwal.mapel.tahunAjaran'])
            ->where('ID_SISWA_KELAS', $siswaKelas->ID_SISWA_KELAS)
            ->when($semesterLabel, function ($query) use ($semesterLabel) {
                $query->whereHas('jadwal.mapel.tahunAjaran', function ($subQuery) use ($semesterLabel) {
                    $subQuery->where('SEMESTER', $semesterLabel);
                });
            })
            ->get();

        $hadir = $this->countAttendanceStatus($items, ['Hadir', 'H']);
        $izin = $this->countAttendanceStatus($items, ['Izin', 'I']);
        $sakit = $this->countAttendanceStatus($items, ['Sakit', 'S']);
        $alpha = $this->countAttendanceStatus($items, ['Alpha', 'A']);
        $total = $items->count();

        $detailMapel = $items
            ->groupBy(fn ($presensi) => optional(optional($presensi->jadwal)->mapel)->KODE_MAPEL ?? 'UNKNOWN')
            ->map(function ($mapelItems) {
                $first = $mapelItems->first();
                $hadir = $this->countAttendanceStatus($mapelItems, ['Hadir', 'H']);
                $izin = $this->countAttendanceStatus($mapelItems, ['Izin', 'I']);
                $sakit = $this->countAttendanceStatus($mapelItems, ['Sakit', 'S']);
                $alpha = $this->countAttendanceStatus($mapelItems, ['Alpha', 'A']);
                $total = $mapelItems->count();

                return [
                    'KODE_MAPEL' => optional(optional($first->jadwal)->mapel)->KODE_MAPEL,
                    'NAMA_MAPEL' => optional(optional($first->jadwal)->mapel)->NAMA_MAPEL ?? '-',
                    'SEMESTER_MAPEL' => optional(optional(optional($first->jadwal)->mapel)->tahunAjaran)->SEMESTER,
                    'hadir' => $hadir,
                    'izin' => $izin,
                    'sakit' => $sakit,
                    'alpha' => $alpha,
                    'total_presensi' => $total,
                    'persentase_kehadiran' => $total > 0 ? round(($hadir / $total) * 100, 2) : 0,
                ];
            })
            ->sortBy('NAMA_MAPEL')
            ->values();

        return response()->json([
            'message' => 'Rekap presensi siswa berhasil diambil',
            'data' => [
                'ID_SISWA_KELAS' => $siswaKelas->ID_SISWA_KELAS,
                'KODE_TA' => $siswaKelas->KODE_TA,
                'hadir' => $hadir,
                'izin' => $izin,
                'sakit' => $sakit,
                'alpha' => $alpha,
                'tanpa_keterangan' => $alpha,
                'total_presensi' => $total,
                'persentase_kehadiran' => $total > 0 ? round(($hadir / $total) * 100, 2) : 0,
                'detail_mapel' => $detailMapel,
            ],
        ], 200);
    }

    /**
     * 143. Rekap Presensi per Kelas
     * Filter by kelas dan optional tahun ajaran.
     *
     * export = json  -> response JSON
     * export = excel -> download file CSV (bisa dibuka di Excel)
     */
    public function rekapPresensiKelas(RekapPresensiKelasRequest $request)
    {
        $request->validated();

        $nipKaryawan = $request->user()?->NIP_KARYAWAN;

        if (!$nipKaryawan) {
            return response()->json([
                'message' => 'Identitas wali kelas tidak ditemukan',
            ], 401);
        }

        $kelasQuery = MstKelas::where('NIP_KARYAWAN', $nipKaryawan);

        if ($request->filled('ID_KELAS')) {
            $kelasQuery->where('ID_KELAS', $request->ID_KELAS);
        }

        $kelasIds = $kelasQuery->pluck('ID_KELAS');

        if ($kelasIds->isEmpty()) {
            return response()->json([
                'message' => 'Kelas wali tidak ditemukan atau bukan kelas yang Anda tanggung',
            ], 404);
        }

        $requestedKodeTa = $request->filled('KODE_TA') ? $request->KODE_TA : null;
        $effectiveKodeTa = $requestedKodeTa;

        $siswaKelasRows = SiswaKelas::with(['siswa', 'kelas', 'tahunAjaran'])
            ->whereIn('ID_KELAS', $kelasIds)
            ->when($effectiveKodeTa, function ($query) use ($effectiveKodeTa) {
                $query->where('KODE_TA', $effectiveKodeTa);
            })
            ->get()
            ->sortBy(fn ($row) => optional($row->siswa)->NAMA_SISWA_TETAP)
            ->values();

        if ($siswaKelasRows->isEmpty() && $requestedKodeTa) {
            $effectiveKodeTa = SiswaKelas::whereIn('ID_KELAS', $kelasIds)
                ->orderByDesc('KODE_TA')
                ->value('KODE_TA');

            if ($effectiveKodeTa) {
                $siswaKelasRows = SiswaKelas::with(['siswa', 'kelas', 'tahunAjaran'])
                    ->whereIn('ID_KELAS', $kelasIds)
                    ->where('KODE_TA', $effectiveKodeTa)
                    ->get()
                    ->sortBy(fn ($row) => optional($row->siswa)->NAMA_SISWA_TETAP)
                    ->values();
            }
        }

        $presensiBySiswaKelas = PresensiSiswa::with(['jadwal.mapel'])
            ->whereIn('ID_SISWA_KELAS', $siswaKelasRows->pluck('ID_SISWA_KELAS'))
            ->get()
            ->groupBy('ID_SISWA_KELAS');

        if ($siswaKelasRows->isEmpty()) {
            return response()->json([
                'message' => 'Data siswa kelas wali tidak ditemukan',
                'filter' => [
                    'ID_KELAS' => $request->ID_KELAS,
                    'kelas_wali' => $kelasIds->values(),
                    'NIP_KARYAWAN' => $nipKaryawan,
                    'KODE_TA' => $effectiveKodeTa,
                    'KODE_TA_REQUESTED' => $requestedKodeTa,
                ],
                'summary' => [
                    'total_siswa' => 0,
                    'total_hadir' => 0,
                    'total_izin' => 0,
                    'total_sakit' => 0,
                    'total_alpha' => 0,
                    'total_presensi' => 0,
                    'persentase_kehadiran_kelas' => 0,
                ],
                'data' => [],
            ], 200);
        }

        $rekap = $siswaKelasRows
            ->map(function ($siswaKelas) use ($presensiBySiswaKelas) {
                $items = $presensiBySiswaKelas->get($siswaKelas->ID_SISWA_KELAS, collect());

                $hadir = $this->countAttendanceStatus($items, ['Hadir', 'H']);
                $izin = $this->countAttendanceStatus($items, ['Izin', 'I']);
                $sakit = $this->countAttendanceStatus($items, ['Sakit', 'S']);
                $alpha = $this->countAttendanceStatus($items, ['Alpha', 'A']);
                $total = $items->count();

                $detailMapel = $items
                    ->groupBy(fn ($presensi) => optional(optional($presensi->jadwal)->mapel)->KODE_MAPEL ?? 'UNKNOWN')
                    ->map(function ($mapelItems) {
                        $first = $mapelItems->first();
                        $hadir = $this->countAttendanceStatus($mapelItems, ['Hadir', 'H']);
                        $izin = $this->countAttendanceStatus($mapelItems, ['Izin', 'I']);
                        $sakit = $this->countAttendanceStatus($mapelItems, ['Sakit', 'S']);
                        $alpha = $this->countAttendanceStatus($mapelItems, ['Alpha', 'A']);
                        $total = $mapelItems->count();

                        return [
                            'KODE_MAPEL' => optional(optional($first->jadwal)->mapel)->KODE_MAPEL,
                            'NAMA_MAPEL' => optional(optional($first->jadwal)->mapel)->NAMA_MAPEL ?? '-',
                            'SEMESTER_MAPEL' => optional(optional(optional($first->jadwal)->mapel)->tahunAjaran)->SEMESTER,
                            'hadir' => $hadir,
                            'izin' => $izin,
                            'sakit' => $sakit,
                            'alpha' => $alpha,
                            'total_presensi' => $total,
                            'persentase_kehadiran' => $total > 0 ? round(($hadir / $total) * 100, 2) : 0,
                        ];
                    })
                    ->sortBy('NAMA_MAPEL')
                    ->values();

                return [
                    'ID_SISWA_KELAS' => $siswaKelas->ID_SISWA_KELAS,
                    'ID_SISWA_TETAP' => $siswaKelas->ID_SISWA_TETAP,
                    'nama_siswa' => optional($siswaKelas->siswa)->NAMA_SISWA_TETAP,
                    'nisn_siswa' => optional($siswaKelas->siswa)->NISN_SISWA,
                    'kelas' => optional($siswaKelas->kelas)->KODE_KELAS,
                    'kode_ta' => $siswaKelas->KODE_TA,
                    'hadir' => $hadir,
                    'izin' => $izin,
                    'sakit' => $sakit,
                    'alpha' => $alpha,
                    'total_presensi' => $total,
                    'persentase_kehadiran' => $total > 0 ? round(($hadir / $total) * 100, 2) : 0,
                    'detail_mapel' => $detailMapel,
                ];
            })->values();

        $summary = [
            'total_siswa' => $rekap->count(),
            'total_hadir' => $rekap->sum('hadir'),
            'total_izin' => $rekap->sum('izin'),
            'total_sakit' => $rekap->sum('sakit'),
            'total_alpha' => $rekap->sum('alpha'),
            'total_presensi' => $rekap->sum('total_presensi'),
        ];

        $summary['persentase_kehadiran_kelas'] = $summary['total_presensi'] > 0
            ? round(($summary['total_hadir'] / $summary['total_presensi']) * 100, 2)
            : 0;

        $export = $request->query('export', 'json');

        /**
         * Export Excel sederhana dalam format CSV.
         * File CSV ini bisa langsung dibuka di Microsoft Excel.
         */
        if ($export === 'excel') {
            $kelasLabel = $request->filled('ID_KELAS') ? $request->ID_KELAS : 'wali_' . $nipKaryawan;
            $filename = 'rekap_presensi_kelas_' . $kelasLabel . '.xlsx';

            return Excel::download(
                new RekapPresensiKelasExport($rekap->toArray()),
                $filename
            );
        }

        return response()->json([
            'message' => 'Rekap presensi per kelas berhasil diambil',
            'filter' => [
                'ID_KELAS' => $request->ID_KELAS,
                'kelas_wali' => $kelasIds->values(),
                'NIP_KARYAWAN' => $nipKaryawan,
                'KODE_TA' => $effectiveKodeTa,
                'KODE_TA_REQUESTED' => $requestedKodeTa,
            ],
            'summary' => $summary,
            'data' => $rekap,
        ], 200);
    }
 }
