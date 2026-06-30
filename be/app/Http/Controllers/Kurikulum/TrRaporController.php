<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreTrRaporRequest;
use App\Http\Requests\Kurikulum\UpdateTrRaporRequest;
use App\Http\Resources\Kurikulum\TrRaporResource;
use App\Models\Kurikulum\DtNilai;
use App\Models\Kurikulum\SiswaKelas;
use App\Models\Kurikulum\TrRapor;
use App\Models\Karyawan;
use App\Services\AutoIncrementManual;
use App\Services\AiRaporService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Barryvdh\DomPDF\Facade\Pdf;
use Maatwebsite\Excel\Facades\Excel;
use App\Exports\RekapNilaiAkademikKelasExport;
use RuntimeException;

class TrRaporController extends Controller
{
    /**
     * List semua data tr_rapor dengan filter.
     */
    public function index(Request $request)
    {
        $query = TrRapor::with([
            'siswaKelas.siswa',
            'siswaKelas.kelas',
            'siswaKelas.tahunAjaran',
            'mapel',
        ]);

        if ($request->filled('ID_SISWA_KELAS')) {
            $query->where('ID_SISWA_KELAS', $request->ID_SISWA_KELAS);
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

        if ($request->filled('SEMESTER')) {
            $query->whereHas('mapel', function ($q) use ($request) {
                $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $request->SEMESTER));
            });
        }

        $data = $query->get();

        return response()->json([
            'message' => 'Daftar data rapor',
            'data' => TrRaporResource::collection($data),
        ]);
    }

    /**
     * 136. Proses Kalkulasi Rapor
     * Menghitung rata-rata otomatis dari DT_NILAI untuk setiap mapel.
     *
     * Karena ERD fix dan tr_rapor hanya punya:
     * - ID_SISWA_KELAS
     * - KODE_MAPEL
     * - NILAI_AKHIR_MAPEL
     *
     * maka semester difilter dari mst_mapel.SEMESTER_MAPEL
     * dan tahun ajaran difilter dari siswa_kelas.KODE_TA
     */
    public function prosesKalkulasiRapor(Request $request)
    {
        $request->validate([
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
        ]);

        $hasil = DtNilai::select(
            'ID_SISWA_KELAS',
            'KODE_MAPEL',
            DB::raw('ROUND(AVG(NILAI_KOMPONEN), 2) as NILAI_AKHIR_MAPEL')
        )
            ->whereHas('siswaKelas', function ($q) use ($request) {
                $q->where('ID_KELAS', $request->ID_KELAS)
                    ->where('KODE_TA', $request->KODE_TA);
            })
            ->whereHas('mapel', function ($q) use ($request) {
                $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $request->SEMESTER));
            })
            ->groupBy('ID_SISWA_KELAS', 'KODE_MAPEL')
            ->get();

        if ($hasil->isEmpty()) {
            return response()->json([
                'message' => 'Tidak ada data nilai untuk diproses',
            ], 404);
        }

        DB::beginTransaction();

        try {
            TrRapor::whereHas('siswaKelas', function ($q) use ($request) {
                $q->where('ID_KELAS', $request->ID_KELAS)
                    ->where('KODE_TA', $request->KODE_TA);
            })
                ->whereHas('mapel', function ($q) use ($request) {
                    $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $request->SEMESTER));
                })
                ->delete();

            foreach ($hasil as $item) {
                $rapor = new TrRapor([
                    'ID_SISWA_KELAS' => $item->ID_SISWA_KELAS,
                    'KODE_MAPEL' => $item->KODE_MAPEL,
                    'NILAI_AKHIR_MAPEL' => $item->NILAI_AKHIR_MAPEL,
                ]);
                $rapor->ID_TR_RAPOR = AutoIncrementManual::generateId('tr_rapor', 'ID_TR_RAPOR');
                $rapor->save();
            }

            DB::commit();

            return response()->json([
                'message' => 'Proses kalkulasi rapor berhasil',
                'filter' => [
                    'ID_KELAS' => $request->ID_KELAS,
                    'KODE_TA' => $request->KODE_TA,
                    'SEMESTER' => $request->SEMESTER,
                ],
                'total_data' => $hasil->count(),
                'data' => $hasil,
            ]);
        } catch (\Throwable $e) {
            DB::rollBack();

            return response()->json([
                'message' => 'Gagal memproses kalkulasi rapor',
                'error' => $e->getMessage(),
            ], 500);
        }
    }

    /**
     * 137. Menampilkan Daftar Rapor Kelas
     */
    public function daftarRaporKelas(Request $request)
    {
        $request->validate([
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
        ]);

        $rapor = TrRapor::with([
            'siswaKelas.siswa',
            'siswaKelas.kelas',
            'siswaKelas.tahunAjaran',
            'mapel',
        ])
            ->whereHas('siswaKelas', function ($q) use ($request) {
                $q->where('ID_KELAS', $request->ID_KELAS)
                    ->where('KODE_TA', $request->KODE_TA);
            })
            ->whereHas('mapel', function ($q) use ($request) {
                $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $request->SEMESTER));
            })
            ->orderBy('ID_SISWA_KELAS', 'asc')
            ->get()
            ->groupBy('ID_SISWA_KELAS')
            ->map(function ($items) {
                $first = $items->first();

                return [
                    'ID_SISWA_KELAS' => $first->ID_SISWA_KELAS,
                    'ID_SISWA_TETAP' => optional($first->siswaKelas)->ID_SISWA_TETAP,
                    'nama_siswa' => optional(optional($first->siswaKelas)->siswa)->NAMA_SISWA,
                    'kelas' => optional(optional($first->siswaKelas)->kelas)->NAMA_KELAS,
                    'kode_ta' => optional($first->siswaKelas)->KODE_TA,
                    'semester' => optional(optional($first->mapel)->tahunAjaran)->SEMESTER,
                    'rata_rata_rapor' => round($items->avg('NILAI_AKHIR_MAPEL'), 2),
                    'detail_mapel' => $items->map(function ($rapor) {
                        return [
                            'ID_TR_RAPOR' => $rapor->ID_TR_RAPOR,
                            'KODE_MAPEL' => $rapor->KODE_MAPEL,
                            'NAMA_MAPEL' => optional($rapor->mapel)->NAMA_MAPEL,
                            'NILAI_AKHIR_MAPEL' => $rapor->NILAI_AKHIR_MAPEL,
                        ];
                    })->values(),
                ];
            })->values();

        return response()->json([
            'message' => 'Daftar rapor kelas berhasil diambil',
            'filter' => [
                'ID_KELAS' => $request->ID_KELAS,
                'KODE_TA' => $request->KODE_TA,
                'SEMESTER' => $request->SEMESTER,
            ],
            'data' => $rapor,
        ]);
    }

    /**
     * 142. Rekap Nilai Akademik per Kelas per Semester
     * Menampilkan leger / rekap nilai per kelas per semester.
     *
     * export = json  -> response JSON
     * export = excel -> download file CSV (bisa dibuka di Excel)
     */
    public function rekapNilaiAkademikKelas(Request $request)
    {
        $request->validate([
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
            'export' => 'nullable|in:json,excel',
        ]);

        $semesterLabel = (string) $request->SEMESTER === '1' ? 'Ganjil' : 'Genap';
        $semesterValues = [(string) $request->SEMESTER, $semesterLabel];

        $targetKodeTa = $request->KODE_TA;
        $hasStudents = SiswaKelas::where('ID_KELAS', $request->ID_KELAS)->where('KODE_TA', $targetKodeTa)->exists();

        if (!$hasStudents) {
            $activeTaRow = DB::table('ref_ta')->where('KODE_TA', $targetKodeTa)->first();
            if ($activeTaRow) {
                $siblingTaCodes = DB::table('ref_ta')
                    ->where('TA', $activeTaRow->TA)
                    ->pluck('KODE_TA')
                    ->toArray();

                foreach ($siblingTaCodes as $altTaCode) {
                    if (SiswaKelas::where('ID_KELAS', $request->ID_KELAS)->where('KODE_TA', $altTaCode)->exists()) {
                        $targetKodeTa = $altTaCode;
                        break;
                    }
                }
            }
        }

        $siswaKelas = SiswaKelas::with([
            'siswa',
            'kelas',
            'tahunAjaran',
        ])
            ->where('ID_KELAS', $request->ID_KELAS)
            ->where('KODE_TA', $targetKodeTa)
            ->get();

        if ($siswaKelas->isEmpty()) {
            return response()->json([
                'message' => 'Daftar siswa kelas tidak ditemukan',
                'filter' => [
                    'ID_KELAS' => $request->ID_KELAS,
                    'KODE_TA' => $request->KODE_TA,
                    'SEMESTER' => $request->SEMESTER,
                ],
                'data' => [],
            ], 200);
        }

        $siswaKelas = $siswaKelas
            ->sortBy(fn($item) => optional($item->siswa)->NAMA_SISWA_TETAP
                ?? optional($item->siswa)->NAMA_SISWA
                ?? '')
            ->values();

        $idSiswaKelas = $siswaKelas->pluck('ID_SISWA_KELAS');

        $nilaiRows = TrRapor::with(['mapel'])
            ->whereIn('ID_SISWA_KELAS', $idSiswaKelas)
            ->whereHas('mapel', function ($q) use ($request, $semesterValues) {
                $q->where('KODE_TA', $request->KODE_TA)
                    ->orWhereHas('tahunAjaran', fn($sq) => $sq->whereIn('SEMESTER', $semesterValues));
            })
            ->orderBy('KODE_MAPEL', 'asc')
            ->get();

        if ($nilaiRows->isEmpty()) {
            $nilaiRows = DtNilai::with(['mapel'])
                ->select(
                    'ID_SISWA_KELAS',
                    'KODE_MAPEL',
                    DB::raw('ROUND(AVG(NILAI_KOMPONEN), 2) as NILAI_AKHIR_MAPEL')
                )
                ->whereIn('ID_SISWA_KELAS', $idSiswaKelas)
                ->whereHas('mapel', function ($q) use ($request, $semesterValues) {
                    $q->where('KODE_TA', $request->KODE_TA)
                        ->orWhereHas('tahunAjaran', fn($sq) => $sq->whereIn('SEMESTER', $semesterValues));
                })
                ->groupBy('ID_SISWA_KELAS', 'KODE_MAPEL')
                ->orderBy('KODE_MAPEL', 'asc')
                ->get();
        }

        $nilaiBySiswa = $nilaiRows->groupBy('ID_SISWA_KELAS');

        $rekap = $siswaKelas
            ->map(function ($item) use ($nilaiBySiswa, $semesterLabel) {
                $items = $nilaiBySiswa->get($item->ID_SISWA_KELAS, collect());

                return [
                    'ID_SISWA_KELAS' => $item->ID_SISWA_KELAS,
                    'ID_SISWA_TETAP' => $item->ID_SISWA_TETAP,
                    'nama_siswa' => optional($item->siswa)->NAMA_SISWA_TETAP
                        ?? optional($item->siswa)->NAMA_SISWA
                        ?? '-',
                    'kelas' => optional($item->kelas)->KODE_KELAS
                        ?? optional($item->kelas)->NAMA_KELAS
                        ?? '-',
                    'kode_ta' => $item->KODE_TA,
                    'semester' => $semesterLabel,
                    'rata_rata_semester' => $items->isNotEmpty()
                        ? round($items->avg('NILAI_AKHIR_MAPEL'), 2)
                        : null,
                    'detail_mapel' => $items->map(function ($nilai) {
                        return [
                            'ID_TR_RAPOR' => $nilai->ID_TR_RAPOR ?? null,
                            'KODE_MAPEL' => $nilai->KODE_MAPEL,
                            'NAMA_MAPEL' => optional($nilai->mapel)->NAMA_MAPEL,
                            'NILAI_AKHIR_MAPEL' => $nilai->NILAI_AKHIR_MAPEL,
                        ];
                    })->values(),
                ];
            })->values();

        $export = $request->query('export', 'json');

        if ($export === 'excel') {
            $mapelColumns = $nilaiRows->map(function ($item) {
                return [
                    'KODE_MAPEL' => $item->KODE_MAPEL,
                    'NAMA_MAPEL' => optional($item->mapel)->NAMA_MAPEL ?? $item->KODE_MAPEL,
                ];
            })
                ->unique('KODE_MAPEL')
                ->sortBy('KODE_MAPEL')
                ->values()
                ->toArray();

            $filename = 'rekap_nilai_kelas_' . $request->ID_KELAS . '_semester_' . $request->SEMESTER . '.xlsx';

            return Excel::download(
                new RekapNilaiAkademikKelasExport($rekap->toArray(), $mapelColumns),
                $filename
            );
        }

        return response()->json([
            'message' => 'Rekap nilai akademik per kelas per semester berhasil diambil',
            'filter' => [
                'ID_KELAS' => $request->ID_KELAS,
                'KODE_TA' => $request->KODE_TA,
                'SEMESTER' => $request->SEMESTER,
            ],
            'data' => $rekap,
        ]);
    }

    /**
     * 145. Menampilkan Rapor per Kelas per Semester
     * Alias/versi khusus untuk fungsionalitas 145.
     */
    public function raporPerKelas(Request $request)
    {
        $request->validate([
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
        ]);

        $rapor = TrRapor::with([
            'siswaKelas.siswa',
            'siswaKelas.kelas',
            'siswaKelas.tahunAjaran',
            'mapel',
        ])
            ->whereHas('siswaKelas', function ($q) use ($request) {
                $q->where('ID_KELAS', $request->ID_KELAS)
                    ->where('KODE_TA', $request->KODE_TA);
            })
            ->whereHas('mapel', function ($q) use ($request) {
                $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $request->SEMESTER));
            })
            ->orderBy('ID_SISWA_KELAS', 'asc')
            ->get()
            ->groupBy('ID_SISWA_KELAS')
            ->map(function ($items) {
                $first = $items->first();

                return [
                    'ID_SISWA_KELAS' => $first->ID_SISWA_KELAS,
                    'ID_SISWA_TETAP' => optional($first->siswaKelas)->ID_SISWA_TETAP,
                    'nama_siswa' => optional(optional($first->siswaKelas)->siswa)->NAMA_SISWA,
                    'kelas' => optional(optional($first->siswaKelas)->kelas)->NAMA_KELAS,
                    'kode_ta' => optional($first->siswaKelas)->KODE_TA,
                    'semester' => optional(optional($first->mapel)->tahunAjaran)->SEMESTER,
                    'rata_rata_rapor' => round($items->avg('NILAI_AKHIR_MAPEL'), 2),
                    'detail_mapel' => $items->map(function ($rapor) {
                        return [
                            'ID_TR_RAPOR' => $rapor->ID_TR_RAPOR,
                            'KODE_MAPEL' => $rapor->KODE_MAPEL,
                            'NAMA_MAPEL' => optional($rapor->mapel)->NAMA_MAPEL,
                            'NILAI_AKHIR_MAPEL' => $rapor->NILAI_AKHIR_MAPEL,
                        ];
                    })->values(),
                ];
            })->values();

        return response()->json([
            'message' => 'Rapor per kelas per semester berhasil diambil',
            'filter' => [
                'ID_KELAS' => $request->ID_KELAS,
                'KODE_TA' => $request->KODE_TA,
                'SEMESTER' => $request->SEMESTER,
            ],
            'data' => $rapor,
        ]);
    }

    public function updateCatatanWaliKelas(Request $request, $idSiswaKelas)
    {
        return response()->json([
            'message' => 'Fungsi update catatan wali kelas tidak dapat diimplementasikan pada ERD saat ini.',
            'reason' => 'Tabel tr_rapor tidak memiliki kolom CATATAN_WALI_KELAS dan tidak ada tabel lain yang diberikan untuk menyimpan catatan.',
            'ID_SISWA_KELAS' => $idSiswaKelas,
        ], 422);
    }

    public function resetFinalisasiRapor(Request $request, $idSiswaKelas)
    {
        return response()->json([
            'message' => 'Fungsi reset finalisasi rapor tidak dapat diimplementasikan pada ERD saat ini.',
            'reason' => 'Tabel tr_rapor tidak memiliki kolom STATUS_FINALISASI / FINALIZED_AT atau tabel status finalisasi terpisah.',
            'ID_SISWA_KELAS' => $idSiswaKelas,
        ], 422);
    }

    public function cetakRaporSiswa(Request $request, $idSiswaKelas)
    {
        $request->validate([
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
        ]);

        $semesterLabel = (string) $request->SEMESTER === '1' ? 'Ganjil' : 'Genap';

        $siswaKelas = SiswaKelas::with([
            'siswa',
            'kelas.waliKelas',
            'tahunAjaran',
        ])
            ->where('ID_SISWA_KELAS', $idSiswaKelas)
            ->where('KODE_TA', $request->KODE_TA)
            ->first();

        if (! $siswaKelas) {
            return response()->json([
                'message' => 'Data siswa kelas tidak ditemukan',
            ], 404);
        }

        $raporSiswa = TrRapor::with(['mapel'])
            ->where('ID_SISWA_KELAS', $idSiswaKelas)
            ->whereHas('siswaKelas', function ($q) use ($request) {
                $q->where('KODE_TA', $request->KODE_TA);
            })
            ->whereHas('mapel', function ($q) use ($semesterLabel) {
                $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $semesterLabel));
            })
            ->orderBy('KODE_MAPEL', 'asc')
            ->get();

        $kepalaSekolah = Karyawan::query()
            ->where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
            ->orderBy('NAMA_KARYAWAN')
            ->first();
        $waliKelas = $siswaKelas->kelas?->waliKelas;
        Carbon::setLocale('id');
        $waktuCetak = Carbon::now('Asia/Jakarta')->format('d-m-Y H:i:s');
        $tanggalCetak = Carbon::now('Asia/Jakarta')->translatedFormat('d F Y');

        $kepalaSekolahName = $kepalaSekolah?->NAMA_LENGKAP_GELAR ?? $kepalaSekolah?->NAMA_KARYAWAN ?? 'Kepala Sekolah';
        $nipKepalaSekolah = $kepalaSekolah?->NIP_KARYAWAN ?? '-';
        $waliKelasName = $waliKelas?->NAMA_LENGKAP_GELAR ?? $waliKelas?->NAMA_KARYAWAN ?? 'Wali Kelas';
        $nipWaliKelas = $waliKelas?->NIP_KARYAWAN ?? '-';

        $qrKepalaSekolahBase64 = $this->generateSignatureQrBase64(
            "Ditandatangani secara digital oleh:\nNama: {$kepalaSekolahName}\nNIP/NIY: {$nipKepalaSekolah}\nJabatan: Kepala Sekolah\nWaktu Cetak: {$waktuCetak}"
        );
        $qrWaliKelasBase64 = $this->generateSignatureQrBase64(
            "Ditandatangani secara digital oleh:\nNama: {$waliKelasName}\nNIP/NIY: {$nipWaliKelas}\nJabatan: Wali Kelas\nWaktu Cetak: {$waktuCetak}"
        );

        $data = [
            'siswa' => $siswaKelas->siswa,
            'kelas' => $siswaKelas->kelas,
            'tahunAjaran' => $siswaKelas->tahunAjaran,
            'semester' => (int) $request->SEMESTER,
            'raporSiswa' => $raporSiswa,
            'kepalaSekolahName' => $kepalaSekolahName,
            'nipKepalaSekolah' => $nipKepalaSekolah,
            'waliKelasName' => $waliKelasName,
            'nipWaliKelas' => $nipWaliKelas,
            'tanggalCetak' => $tanggalCetak,
            'qrKepalaSekolahBase64' => $qrKepalaSekolahBase64,
            'qrWaliKelasBase64' => $qrWaliKelasBase64,
            'draftWaliKelas' => $this->getDraftWaliKelas(
                $idSiswaKelas,
                $request->KODE_TA,
                $request->SEMESTER
            ),
        ];

        $pdf = Pdf::loadView('exports.kurikulum.cetakraport', $data)->setPaper('a4', 'portrait');

        return $pdf->stream('rapor-' . $idSiswaKelas . '.pdf');
    }

    protected function generateSignatureQrBase64(string $content): ?string
    {
        try {
            $qr = new \Endroid\QrCode\QrCode($content);
            $writer = new \Endroid\QrCode\Writer\PngWriter();
            $res = $writer->write($qr);
            return base64_encode($res->getString());
        } catch (\Throwable $e) {
            return null;
        }
    }

    /**
     * 145. Cetak Rapor per Kelas per Semester
     * Generate page atau export PDF per kelas
     */
    public function cetakRaporPerKelas(Request $request)
    {
        $request->validate([
            'ID_KELAS' => 'required|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
            'export' => 'nullable|in:page,pdf',
        ]);

        $rapor = TrRapor::with([
            'siswaKelas.siswa',
            'siswaKelas.kelas',
            'siswaKelas.tahunAjaran',
            'mapel',
        ])
            ->whereHas('siswaKelas', function ($q) use ($request) {
                $q->where('ID_KELAS', $request->ID_KELAS)
                    ->where('KODE_TA', $request->KODE_TA);
            })
            ->whereHas('mapel', function ($q) use ($request) {
                $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $request->SEMESTER));
            })
            ->orderBy('ID_SISWA_KELAS', 'asc')
            ->get()
            ->groupBy('ID_SISWA_KELAS')
            ->map(function ($items) {
                $first = $items->first();

                return [
                    'ID_SISWA_KELAS' => $first->ID_SISWA_KELAS,
                    'ID_SISWA_TETAP' => optional($first->siswaKelas)->ID_SISWA_TETAP,
                    'nama_siswa' => optional(optional($first->siswaKelas)->siswa)->NAMA_SISWA,
                    'kelas' => optional(optional($first->siswaKelas)->kelas)->NAMA_KELAS,
                    'kode_ta' => optional($first->siswaKelas)->KODE_TA,
                    'semester' => optional(optional($first->mapel)->tahunAjaran)->SEMESTER,
                    'rata_rata_rapor' => round($items->avg('NILAI_AKHIR_MAPEL'), 2),
                    'detail_mapel' => $items->map(function ($rapor) {
                        return [
                            'ID_TR_RAPOR' => $rapor->ID_TR_RAPOR,
                            'KODE_MAPEL' => $rapor->KODE_MAPEL,
                            'NAMA_MAPEL' => optional($rapor->mapel)->NAMA_MAPEL,
                            'NILAI_AKHIR_MAPEL' => $rapor->NILAI_AKHIR_MAPEL,
                        ];
                    })->values(),
                ];
            })->values();

        if ($rapor->isEmpty()) {
            return response()->json([
                'message' => 'Data rapor kelas tidak ditemukan',
            ], 404);
        }

        $first = $rapor->first();

        $data = [
            'kelas' => $first['kelas'] ?? null,
            'kode_ta' => $request->KODE_TA,
            'semester' => $request->SEMESTER,
            'detail_rapor_kelas' => $rapor,
        ];

        return view('rapor.cetak_per_kelas', $data);
    }

    public function show($id)
    {
        $trRapor = TrRapor::with([
            'siswaKelas.siswa',
            'siswaKelas.kelas',
            'siswaKelas.tahunAjaran',
            'mapel',
        ])->find($id);

        if (! $trRapor) {
            return response()->json([
                'message' => 'Data rapor tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Detail rapor ditemukan',
            'data' => new TrRaporResource($trRapor),
        ]);
    }

    public function store(StoreTrRaporRequest $request)
    {
        $data = $request->validated();
        $data['ID_TR_RAPOR'] = AutoIncrementManual::generateId('tr_rapor', 'ID_TR_RAPOR');

        $trRapor = new TrRapor($data);
        $trRapor->ID_TR_RAPOR = $data['ID_TR_RAPOR'];
        $trRapor->save();

        return response()->json([
            'message' => 'Data rapor berhasil ditambahkan',
            'data' => new TrRaporResource($trRapor),
        ], 201);
    }

    public function update(UpdateTrRaporRequest $request, $id)
    {
        $trRapor = TrRapor::find($id);

        if (! $trRapor) {
            return response()->json([
                'message' => 'Data rapor tidak ditemukan',
            ], 404);
        }

        $data = $request->validated();

        $trRapor->update($data);

        return response()->json([
            'message' => 'Data rapor berhasil diperbarui',
            'data' => new TrRaporResource($trRapor),
        ]);
    }

    public function destroy($id)
    {
        $trRapor = TrRapor::find($id);

        if (! $trRapor) {
            return response()->json([
                'message' => 'Data rapor tidak ditemukan',
            ], 404);
        }

        $trRapor->delete();

        return response()->json([
            'message' => 'Data rapor berhasil dihapus',
        ]);
    }

    public function daftarSiswa(Request $request)
    {
        $request->validate([
            'ID_KELAS' => 'nullable|exists:mst_kelas,ID_KELAS',
            'KODE_TA' => 'nullable|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'nullable|in:1,2',
        ]);

        $semester = (int) $request->query('SEMESTER', 1);
        $semesterLabel = $semester === 1 ? 'Ganjil' : 'Genap';

        $siswaKelas = SiswaKelas::with([
            'siswa',
            'kelas',
            'tahunAjaran',
        ])
            ->when($request->filled('ID_KELAS'), function ($query) use ($request) {
                $query->where('ID_KELAS', $request->ID_KELAS);
            })
            ->when($request->filled('KODE_TA'), function ($query) use ($request) {
                $query->where('KODE_TA', $request->KODE_TA);
            })
            ->get()
            ->sortBy(function ($item) {
                return strtolower(
                    optional($item->siswa)->NAMA_SISWA_TETAP
                        ?? optional($item->siswa)->NAMA_SISWA
                        ?? ''
                );
            })
            ->values();

        if ($siswaKelas->isEmpty()) {
            return response()->json([
                'message' => 'Daftar siswa tidak ditemukan',
                'filter' => [
                    'ID_KELAS' => $request->ID_KELAS,
                    'KODE_TA' => $request->KODE_TA,
                    'SEMESTER' => $semester,
                ],
                'meta' => [
                    'jumlah_siswa' => 0,
                    'kelas' => null,
                    'kode_ta' => $request->KODE_TA,
                    'semester' => $semester,
                    'jurusan' => null,
                    'tingkat' => null,
                ],
                'data' => [],
            ], 200);
        }

        $raporGrouped = TrRapor::with(['mapel'])
            ->whereIn('ID_SISWA_KELAS', $siswaKelas->pluck('ID_SISWA_KELAS'))
            ->whereHas('mapel', function ($query) use ($semesterLabel) {
                $query->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $semesterLabel));
            })
            ->get()
            ->groupBy('ID_SISWA_KELAS');

        $data = $siswaKelas->map(function ($item) use ($raporGrouped, $semester) {
            $detailRapor = $raporGrouped->get($item->ID_SISWA_KELAS, collect());

            $draftWaliKelas = $this->getDraftWaliKelas(
                $item->ID_SISWA_KELAS,
                $item->KODE_TA,
                $semester
            );

            $isVerified = (bool) ($draftWaliKelas['is_verified'] ?? false);

            $namaSiswa = optional($item->siswa)->NAMA_SISWA_TETAP
                ?? optional($item->siswa)->NAMA_SISWA
                ?? '-';

            $nisnSiswa = optional($item->siswa)->NISN_SISWA ?? '-';

            $kelasLabel = optional($item->kelas)->KODE_KELAS
                ?? optional($item->kelas)->NAMA_KELAS
                ?? '-';

            return [
                'id' => $item->ID_SISWA_KELAS,
                'ID_SISWA_KELAS' => $item->ID_SISWA_KELAS,
                'ID_SISWA_TETAP' => $item->ID_SISWA_TETAP,
                'nama' => $namaSiswa,
                'nisn' => $nisnSiswa,
                'kelas' => $kelasLabel,
                'kode_ta' => $item->KODE_TA,
                'semester' => $semester,

                'totalAlpha' => (int) ($draftWaliKelas['kehadiran']['tanpa_keterangan'] ?? 0),

                'statusRaport' => $isVerified
                    ? 'Terverifikasi'
                    : ($detailRapor->isNotEmpty() ? 'Menunggu Verifikasi' : 'Belum Siap'),

                'rataRataRapor' => $detailRapor->isNotEmpty()
                    ? round($detailRapor->avg('NILAI_AKHIR_MAPEL'), 2)
                    : null,

                'jumlahMapel' => $detailRapor->count(),
            ];
        })->values();

        $first = $siswaKelas->first();

        return response()->json([
            'message' => 'Daftar siswa berhasil diambil',
            'filter' => [
                'ID_KELAS' => $request->ID_KELAS,
                'KODE_TA' => $request->KODE_TA,
                'SEMESTER' => $semester,
            ],
            'meta' => [
                'jumlah_siswa' => $data->count(),
                'kelas' => optional($first->kelas)->KODE_KELAS
                    ?? optional($first->kelas)->NAMA_KELAS
                    ?? 'Semua Kelas',
                'kode_ta' => $first->KODE_TA ?? $request->KODE_TA,
                'semester' => $semester,
                'jurusan' => null,
                'tingkat' => null,
            ],
            'data' => $data,
        ], 200);
    }

    public function kelolaNilaiSiswa(Request $request, $idSiswaKelas)
    {
        $request->validate([
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
        ]);

        $semesterLabel = (string) $request->SEMESTER === '1' ? 'Ganjil' : 'Genap';

        $siswaKelas = SiswaKelas::with([
            'siswa',
            'kelas',
            'tahunAjaran',
        ])
            ->where('ID_SISWA_KELAS', $idSiswaKelas)
            ->first();

        if (! $siswaKelas) {
            return response()->json([
                'message' => 'Data siswa kelas tidak ditemukan',
            ], 404);
        }

        $nilai = TrRapor::with(['mapel'])
            ->where('ID_SISWA_KELAS', $idSiswaKelas)
            ->whereHas('siswaKelas', function ($q) use ($siswaKelas) {
                $q->where('KODE_TA', $siswaKelas->KODE_TA);
            })
            ->whereHas('mapel', function ($q) use ($semesterLabel) {
                $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $semesterLabel));
            })
            ->orderBy('KODE_MAPEL', 'asc')
            ->get();

        if ($nilai->isEmpty()) {
            $nilai = DtNilai::with(['mapel'])
                ->select(
                    'ID_SISWA_KELAS',
                    'KODE_MAPEL',
                    DB::raw('ROUND(AVG(NILAI_KOMPONEN), 2) as NILAI_AKHIR_MAPEL')
                )
                ->where('ID_SISWA_KELAS', $idSiswaKelas)
                ->whereHas('mapel', function ($q) use ($siswaKelas, $semesterLabel) {
                    $q->where('KODE_TA', $siswaKelas->KODE_TA)
                        ->orWhereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $semesterLabel));
                })
                ->groupBy('ID_SISWA_KELAS', 'KODE_MAPEL')
                ->orderBy('KODE_MAPEL', 'asc')
                ->get();
        }

        $nilaiMapped = $nilai->map(function ($item) {
            return [
                'ID_TR_RAPOR' => $item->ID_TR_RAPOR ?? null,
                'ID_SISWA_KELAS' => $item->ID_SISWA_KELAS,
                'KODE_MAPEL' => $item->KODE_MAPEL,
                'NAMA_MAPEL' => optional($item->mapel)->NAMA_MAPEL,
                'KELOMPOK_MAPEL' =>
                optional($item->mapel)->KELOMPOK_MAPEL
                    ?? optional($item->mapel)->JENIS_MAPEL
                    ?? 'Umum',
                'NILAI_AKHIR_MAPEL' => $item->NILAI_AKHIR_MAPEL,
                'CAPAIAN_KOMPETENSI' => 'Capaian belum tersedia',
            ];
        })->values();

        $draftWaliKelas = $this->getDraftWaliKelas(
            $idSiswaKelas,
            $request->KODE_TA,
            $request->SEMESTER
        );

        return response()->json([
            'message' => 'Data kelola nilai siswa berhasil diambil',
            'data' => [
                'siswa_kelas' => $siswaKelas,
                'siswa' => $siswaKelas->siswa,
                'kelas' => $siswaKelas->kelas,
                'tahun_ajaran' => $siswaKelas->tahunAjaran,
                'kode_ta' => $request->KODE_TA,
                'semester' => (int) $request->SEMESTER,
                'semester_label' => $semesterLabel,
                'nilai' => $nilaiMapped,
                'draft_wali_kelas' => $draftWaliKelas,
            ],
        ], 200);
    }

    public function generateCatatanPerkembangan(Request $request, AiRaporService $aiRaporService, $idSiswaKelas)
    {
        $request->validate([
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
            'karakter' => 'nullable|array',
            'prestasi' => 'nullable|array',
            'kehadiran' => 'nullable|array',
            'kenaikan_kelas' => 'nullable|in:Naik,Tidak Naik',
            'catatan_saat_ini' => 'nullable|string|max:2000',
        ]);

        $semesterLabel = (string) $request->SEMESTER === '1' ? 'Ganjil' : 'Genap';

        $siswaKelas = SiswaKelas::with([
            'siswa',
            'kelas',
            'tahunAjaran',
        ])
            ->where('ID_SISWA_KELAS', $idSiswaKelas)
            ->where('KODE_TA', $request->KODE_TA)
            ->first();

        if (! $siswaKelas) {
            return response()->json([
                'message' => 'Data siswa kelas tidak ditemukan',
            ], 404);
        }

        $nilai = TrRapor::with(['mapel'])
            ->where('ID_SISWA_KELAS', $idSiswaKelas)
            ->whereHas('siswaKelas', function ($q) use ($request) {
                $q->where('KODE_TA', $request->KODE_TA);
            })
            ->whereHas('mapel', function ($q) use ($semesterLabel) {
                $q->whereHas('tahunAjaran', fn($sq) => $sq->where('SEMESTER', $semesterLabel));
            })
            ->orderBy('KODE_MAPEL', 'asc')
            ->get()
            ->map(function ($item) {
                return [
                    'mata_pelajaran' => optional($item->mapel)->NAMA_MAPEL ?? $item->KODE_MAPEL,
                    'kelompok' => optional($item->mapel)->KELOMPOK_MAPEL
                        ?? optional($item->mapel)->JENIS_MAPEL
                        ?? 'Umum',
                    'nilai_akhir' => $item->NILAI_AKHIR_MAPEL,
                    'capaian' => 'Capaian belum tersedia',
                ];
            })
            ->values()
            ->all();

        $payload = [
            'siswa' => [
                'nama' => optional($siswaKelas->siswa)->NAMA_SISWA_TETAP
                    ?? optional($siswaKelas->siswa)->NAMA_SISWA
                    ?? '-',
                'nisn' => optional($siswaKelas->siswa)->NISN_SISWA ?? '-',
                'kelas' => optional($siswaKelas->kelas)->KODE_KELAS
                    ?? optional($siswaKelas->kelas)->NAMA_KELAS
                    ?? '-',
                'fase' => optional($siswaKelas->kelas)->FASE ?? '-',
                'tahun_ajaran' => optional($siswaKelas->tahunAjaran)->TA ?? $request->KODE_TA,
                'semester' => (int) $request->SEMESTER,
            ],
            'nilai' => $nilai,
            'karakter' => (array) $request->input('karakter', []),
            'prestasi' => (array) $request->input('prestasi', []),
            'kehadiran' => (array) $request->input('kehadiran', []),
            'kenaikan_kelas' => (string) $request->input('kenaikan_kelas', ''),
            'catatan_saat_ini' => (string) $request->input('catatan_saat_ini', ''),
        ];

        try {
            $result = $aiRaporService->generateRaporNote($payload);
        } catch (RuntimeException $exception) {
            return response()->json([
                'message' => $exception->getMessage(),
            ], 502);
        }

        return response()->json([
            'message' => 'Suggestion catatan berhasil dibuat.',
            'data' => [
                'suggestion' => $result['suggestion'] ?? '',
            ],
        ], 200);
    }

    protected function defaultDraftWaliKelas(): array
    {
        return [
            'prestasi' => [],
            'karakter' => [
                'Integritas' => '',
                'Religius' => '',
                'Nasionalis' => '',
                'Mandiri' => '',
                'Gotong Royong' => '',
            ],
            'catatan_perkembangan_karakter' => '',
            'kehadiran' => [
                'sakit' => 0,
                'izin' => 0,
                'tanpa_keterangan' => 0,
            ],
            'kenaikan_kelas' => 'Naik',
            'is_verified' => false,
            'verified_at' => null,
            'updated_at' => null,
        ];
    }

    protected function draftWaliKelasCacheKey($idSiswaKelas, $kodeTa, $semester): string
    {
        return "raport_draft_wali_kelas:{$idSiswaKelas}:{$kodeTa}:{$semester}";
    }

    protected function getDraftWaliKelas($idSiswaKelas, $kodeTa, $semester): array
    {
        $default = $this->defaultDraftWaliKelas();
        $cached = Cache::get($this->draftWaliKelasCacheKey($idSiswaKelas, $kodeTa, $semester), []);

        return array_replace_recursive($default, is_array($cached) ? $cached : []);
    }

    protected function normalizeDraftWaliKelasPayload(Request $request): array
    {
        $defaultKarakter = $this->defaultDraftWaliKelas()['karakter'];

        $prestasi = collect($request->input('prestasi', []))
            ->map(function ($item) {
                return [
                    'perolehan' => trim((string) ($item['perolehan'] ?? '')),
                    'keterangan' => trim((string) ($item['keterangan'] ?? '')),
                ];
            })
            ->filter(function ($item) {
                return $item['perolehan'] !== '' || $item['keterangan'] !== '';
            })
            ->values()
            ->all();

        $incomingKarakter = (array) $request->input('karakter', []);
        $karakter = [];

        foreach (array_keys($defaultKarakter) as $key) {
            $karakter[$key] = trim((string) ($incomingKarakter[$key] ?? ''));
        }

        return [
            'prestasi' => $prestasi,
            'karakter' => $karakter,
            'catatan_perkembangan_karakter' => trim((string) $request->input('catatan_perkembangan_karakter', '')),
            'kehadiran' => [
                'sakit' => (int) $request->input('kehadiran.sakit', 0),
                'izin' => (int) $request->input('kehadiran.izin', 0),
                'tanpa_keterangan' => (int) $request->input('kehadiran.tanpa_keterangan', 0),
            ],
            'kenaikan_kelas' => (string) $request->input('kenaikan_kelas', 'Naik'),
        ];
    }

    public function simpanDraftWaliKelas(Request $request, $idSiswaKelas)
    {
        $request->validate([
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
            'prestasi' => 'nullable|array',
            'prestasi.*.perolehan' => 'nullable|string|max:255',
            'prestasi.*.keterangan' => 'nullable|string|max:1000',
            'karakter' => 'nullable|array',
            'karakter.Integritas' => 'nullable|string|max:1000',
            'karakter.Religius' => 'nullable|string|max:1000',
            'karakter.Nasionalis' => 'nullable|string|max:1000',
            'karakter.Mandiri' => 'nullable|string|max:1000',
            'karakter.Gotong Royong' => 'nullable|string|max:1000',
            'catatan_perkembangan_karakter' => 'nullable|string|max:2000',
            'kehadiran' => 'nullable|array',
            'kehadiran.sakit' => 'nullable|integer|min:0|max:365',
            'kehadiran.izin' => 'nullable|integer|min:0|max:365',
            'kehadiran.tanpa_keterangan' => 'nullable|integer|min:0|max:365',
            'kenaikan_kelas' => 'nullable|in:Naik,Tidak Naik',
        ]);

        $siswaKelas = SiswaKelas::where('ID_SISWA_KELAS', $idSiswaKelas)
            ->where('KODE_TA', $request->KODE_TA)
            ->first();

        if (! $siswaKelas) {
            return response()->json([
                'message' => 'Data siswa kelas tidak ditemukan',
            ], 404);
        }

        $existingDraft = $this->getDraftWaliKelas($idSiswaKelas, $request->KODE_TA, $request->SEMESTER);
        $payload = $this->normalizeDraftWaliKelasPayload($request);

        $draft = array_merge($existingDraft, $payload, [
            'is_verified' => false,
            'verified_at' => null,
            'updated_at' => now()->format('Y-m-d H:i:s'),
        ]);

        Cache::put(
            $this->draftWaliKelasCacheKey($idSiswaKelas, $request->KODE_TA, $request->SEMESTER),
            $draft,
            now()->addDays(30)
        );

        return response()->json([
            'message' => 'Draft wali kelas berhasil disimpan sementara',
            'data' => [
                'draft_wali_kelas' => $draft,
            ],
        ], 200);
    }

    public function verifikasiDraftWaliKelas(Request $request, $idSiswaKelas)
    {
        $request->validate([
            'KODE_TA' => 'required|exists:ref_ta,KODE_TA',
            'SEMESTER' => 'required|in:1,2',
        ]);

        $siswaKelas = SiswaKelas::where('ID_SISWA_KELAS', $idSiswaKelas)
            ->where('KODE_TA', $request->KODE_TA)
            ->first();

        if (! $siswaKelas) {
            return response()->json([
                'message' => 'Data siswa kelas tidak ditemukan',
            ], 404);
        }

        $draft = $this->getDraftWaliKelas($idSiswaKelas, $request->KODE_TA, $request->SEMESTER);

        $draft['is_verified'] = true;
        $draft['verified_at'] = now()->format('Y-m-d H:i:s');
        $draft['updated_at'] = now()->format('Y-m-d H:i:s');

        Cache::put(
            $this->draftWaliKelasCacheKey($idSiswaKelas, $request->KODE_TA, $request->SEMESTER),
            $draft,
            now()->addDays(30)
        );

        return response()->json([
            'message' => 'Draft wali kelas berhasil diverifikasi',
            'data' => [
                'draft_wali_kelas' => $draft,
            ],
        ], 200);
    }
}
