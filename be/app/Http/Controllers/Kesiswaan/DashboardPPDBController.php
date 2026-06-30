<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;

use App\Responses\ApiResponse;
use Illuminate\Database\Query\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardPPDBController extends Controller
{
    public function index(Request $request)
    {
        return ApiResponse::success([
            'tahun_ajaran' => $this->listTahunAjaranData(),
            'summary' => $this->summaryData($request),
            'status_penerimaan' => $this->statusPenerimaanData($request),
            'per_jurusan' => $this->perJurusanData($request),
            'tren_bulanan' => $this->trenBulananData($request),
            'per_jalur' => $this->perJalurData($request),
            'asal_sekolah' => $this->asalSekolahData($request),
            'sebaran_gender' => $this->sebaranGenderData($request),
            'sebaran_agama' => $this->sebaranAgamaData($request),
            'rata_nilai' => $this->rataRataNilaiData($request),
            'calon_siswa' => $this->listCalonSiswaData($request),
        ], 'Data dashboard PPDB berhasil dimuat');
    }

    public function summary(Request $request)
    {
        return ApiResponse::success($this->summaryData($request), 'Ringkasan PPDB berhasil dimuat');
    }

    public function statusPenerimaan(Request $request)
    {
        return ApiResponse::success($this->statusPenerimaanData($request), 'Status penerimaan berhasil dimuat');
    }

    public function perJurusan(Request $request)
    {
        return ApiResponse::success($this->perJurusanData($request), 'Data per jurusan berhasil dimuat');
    }

    public function trenBulanan(Request $request)
    {
        return ApiResponse::success($this->trenBulananData($request), 'Tren bulanan berhasil dimuat');
    }

    public function perJalur(Request $request)
    {
        return ApiResponse::success($this->perJalurData($request), 'Data per jalur berhasil dimuat');
    }

    public function asalSekolah(Request $request)
    {
        return ApiResponse::success($this->asalSekolahData($request), 'Data asal sekolah berhasil dimuat');
    }

    public function sebaranGender(Request $request)
    {
        return ApiResponse::success($this->sebaranGenderData($request), 'Sebaran gender berhasil dimuat');
    }

    public function sebaranAgama(Request $request)
    {
        return ApiResponse::success($this->sebaranAgamaData($request), 'Sebaran agama berhasil dimuat');
    }

    public function rataRataNilai(Request $request)
    {
        return ApiResponse::success($this->rataRataNilaiData($request), 'Rata-rata nilai berhasil dimuat');
    }

    public function listCalonSiswa(Request $request)
    {
        return ApiResponse::success($this->listCalonSiswaData($request), 'Data calon siswa berhasil dimuat');
    }

    public function listTahunAjaran()
    {
        return ApiResponse::success($this->listTahunAjaranData(), 'Data tahun ajaran berhasil dimuat');
    }

    private function basePendaftaranQuery(Request $request): Builder
    {
        $query = DB::table('tr_pendaftaran')
            ->leftJoin('mst_calon_siswa', 'tr_pendaftaran.KODE_CALON', '=', 'mst_calon_siswa.KODE_CALON')
            ->leftJoin('ref_jalur_pendaftaran', 'tr_pendaftaran.JALUR_PENDAF', '=', 'ref_jalur_pendaftaran.ID_JALUR_PENDAFTARAN')
            ->whereExists(function ($query) {
                $query->selectRaw('1')
                    ->from('ref_program_keahlian')
                    ->whereColumn('ref_program_keahlian.NAMA_PROG_KEAHLIAN', 'tr_pendaftaran.PILIHAN_PRODI');
            });

        if ($request->filled('kode_ta') && $request->query('kode_ta') !== 'all') {
            $query->where('tr_pendaftaran.KODE_TA', $request->query('kode_ta'));
        }

        if ($request->filled('jalur') && $request->query('jalur') !== 'all') {
            $jalur = $request->query('jalur');

            if (is_numeric($jalur)) {
                $query->where('ref_jalur_pendaftaran.ID_JALUR_PENDAFTARAN', (int) $jalur);
            } else {
                $query->where('ref_jalur_pendaftaran.NAMA_JALUR', $jalur);
            }
        }

        if ($request->filled('pilihan_prodi') && $request->query('pilihan_prodi') !== 'all') {
            $query->where('tr_pendaftaran.PILIHAN_PRODI', $request->query('pilihan_prodi'));
        }

        if ($request->filled('status') && $request->query('status') !== 'all') {
            $this->applyStatusFilter($query, $request->query('status'));
        }

        return $query;
    }

    private function applyStatusFilter(Builder $query, string $status): void
    {
        $normalized = strtoupper(str_replace([' ', '-'], '_', $status));

        if (in_array($normalized, ['DITERIMA', 'TIDAK_DITERIMA'], true)) {
            $query->where('tr_pendaftaran.STATUS_PENDAF', $normalized);
            return;
        }

        if ($normalized === 'PROSES') {
            $query->whereNotIn('tr_pendaftaran.STATUS_PENDAF', ['DITERIMA', 'TIDAK_DITERIMA']);
        }
    }

    private function statusLabel(?string $status): string
    {
        return match ($status) {
            'DITERIMA' => 'Diterima',
            'TIDAK_DITERIMA' => 'Tidak Diterima',
            default => 'Proses',
        };
    }

    private function summaryData(Request $request): array
    {
        $rows = (clone $this->basePendaftaranQuery($request))
            ->select('tr_pendaftaran.STATUS_PENDAF', DB::raw('COUNT(*) as total'))
            ->groupBy('tr_pendaftaran.STATUS_PENDAF')
            ->get();

        $summary = [
            'total' => 0,
            'diterima' => 0,
            'ditolak' => 0,
            'proses' => 0,
        ];

        foreach ($rows as $row) {
            $count = (int) $row->total;
            $summary['total'] += $count;

            if ($row->STATUS_PENDAF === 'DITERIMA') {
                $summary['diterima'] += $count;
            } elseif ($row->STATUS_PENDAF === 'TIDAK_DITERIMA') {
                $summary['ditolak'] += $count;
            } else {
                $summary['proses'] += $count;
            }
        }

        return $summary;
    }

    private function statusPenerimaanData(Request $request)
    {
        $summary = $this->summaryData($request);

        return collect([
            ['STATUS' => 'Diterima', 'total' => $summary['diterima']],
            ['STATUS' => 'Tidak Diterima', 'total' => $summary['ditolak']],
            ['STATUS' => 'Proses', 'total' => $summary['proses']],
        ]);
    }

    private function perJurusanData(Request $request)
    {
        return (clone $this->basePendaftaranQuery($request))
            ->select(
                'tr_pendaftaran.PILIHAN_PRODI',
                'tr_pendaftaran.STATUS_PENDAF',
                DB::raw('COUNT(*) as total')
            )
            ->whereNotNull('tr_pendaftaran.PILIHAN_PRODI')
            ->groupBy('tr_pendaftaran.PILIHAN_PRODI', 'tr_pendaftaran.STATUS_PENDAF')
            ->orderBy('tr_pendaftaran.PILIHAN_PRODI')
            ->get()
            ->map(fn ($row) => [
                'PILIHAN_PRODI' => $row->PILIHAN_PRODI,
                'STATUS' => $this->statusLabel($row->STATUS_PENDAF),
                'total' => (int) $row->total,
            ]);
    }

    private function trenBulananData(Request $request)
    {
        return (clone $this->basePendaftaranQuery($request))
            ->leftJoin('ref_ta', 'tr_pendaftaran.KODE_TA', '=', 'ref_ta.KODE_TA')
            ->select(
                'ref_ta.TA',
                DB::raw('COUNT(*) as total')
            )
            ->groupBy('ref_ta.TA')
            ->orderBy('ref_ta.TA')
            ->get()
            ->map(fn ($row) => [
                'tahun_ajaran' => $row->TA,
                'total' => (int) $row->total,
            ]);
    }

    private function perJalurData(Request $request)
    {
        return (clone $this->basePendaftaranQuery($request))
            ->select(
                'ref_jalur_pendaftaran.NAMA_JALUR',
                'tr_pendaftaran.STATUS_PENDAF',
                DB::raw('COUNT(*) as total')
            )
            ->whereNotNull('ref_jalur_pendaftaran.NAMA_JALUR')
            ->groupBy('ref_jalur_pendaftaran.NAMA_JALUR', 'tr_pendaftaran.STATUS_PENDAF')
            ->orderBy('ref_jalur_pendaftaran.NAMA_JALUR')
            ->get()
            ->map(fn ($row) => [
                'NAMA_JALUR' => $row->NAMA_JALUR,
                'STATUS' => $this->statusLabel($row->STATUS_PENDAF),
                'total' => (int) $row->total,
            ]);
    }

    private function asalSekolahData(Request $request)
    {
        $limit = max(1, min(25, (int) $request->query('limit', 10)));

        $rows = (clone $this->basePendaftaranQuery($request))
            ->select('mst_calon_siswa.ASAL_SEKOLAH', DB::raw('COUNT(*) as total'))
            ->whereNotNull('mst_calon_siswa.ASAL_SEKOLAH')
            ->groupBy('mst_calon_siswa.ASAL_SEKOLAH')
            ->orderByDesc('total')
            ->get();

        return $rows
            ->groupBy(fn ($row) => $this->normalizeSchoolNameKey($row->ASAL_SEKOLAH))
            ->map(function ($group, $normalizedName) {
                return [
                    'ASAL_SEKOLAH' => $this->formatSchoolName($normalizedName),
                    'total' => (int) $group->sum('total'),
                ];
            })
            ->sortByDesc('total')
            ->take($limit)
            ->values();
    }

    private function normalizeSchoolNameKey(?string $schoolName): string
    {
        $normalized = preg_replace('/\s+/', ' ', trim((string) $schoolName));

        return strtolower($normalized);
    }

    private function formatSchoolName(string $schoolName): string
    {
        $formatted = ucwords($schoolName);

        return str_replace(
            ['Smp', 'Mts', 'Mi ', 'Sd ', 'Sma', 'Smk', 'Ma ', 'Bopkri'],
            ['SMP', 'MTS', 'MI ', 'SD ', 'SMA', 'SMK', 'MA ', 'BOPKRI'],
            $formatted
        );
    }

    private function sebaranGenderData(Request $request)
    {
        return (clone $this->basePendaftaranQuery($request))
            ->select('mst_calon_siswa.GENDER_CALON', DB::raw('COUNT(*) as total'))
            ->whereNotNull('mst_calon_siswa.GENDER_CALON')
            ->groupBy('mst_calon_siswa.GENDER_CALON')
            ->get()
            ->groupBy(fn ($row) => $this->genderLabel($row->GENDER_CALON))
            ->map(fn ($group, $label) => [
                'GENDER_CALON' => $label === 'Laki-laki' ? 'L' : 'P',
                'label' => $label,
                'total' => (int) $group->sum('total'),
            ])
            ->values();
    }

    private function genderLabel(?string $gender): string
    {
        $normalized = strtolower(trim((string) $gender));

        return in_array($normalized, ['l', 'laki-laki', 'laki laki', 'laki'], true)
            ? 'Laki-laki'
            : 'Perempuan';
    }

    private function sebaranAgamaData(Request $request)
    {
        return (clone $this->basePendaftaranQuery($request))
            ->select('mst_calon_siswa.AGAMA_CALON', DB::raw('COUNT(*) as total'))
            ->whereNotNull('mst_calon_siswa.AGAMA_CALON')
            ->groupBy('mst_calon_siswa.AGAMA_CALON')
            ->orderByDesc('total')
            ->get()
            ->map(fn ($row) => [
                'AGAMA_CALON' => $row->AGAMA_CALON,
                'total' => (int) $row->total,
            ]);
    }

    private function rataRataNilaiData(Request $request)
    {
        return (clone $this->basePendaftaranQuery($request))
            ->select(
                'tr_pendaftaran.PILIHAN_PRODI',
                DB::raw('ROUND(AVG(tr_pendaftaran.NILAI_BHS_INDO), 1) as avg_indo'),
                DB::raw('ROUND(AVG(tr_pendaftaran.NILAI_BHS_ING), 1) as avg_ing'),
                DB::raw('ROUND(AVG(tr_pendaftaran.NILAI_MTK), 1) as avg_mtk'),
                DB::raw('ROUND(AVG(tr_pendaftaran.NILAI_IPA), 1) as avg_ipa')
            )
            ->whereNotNull('tr_pendaftaran.PILIHAN_PRODI')
            ->groupBy('tr_pendaftaran.PILIHAN_PRODI')
            ->orderBy('tr_pendaftaran.PILIHAN_PRODI')
            ->get()
            ->map(fn ($row) => [
                'PILIHAN_PRODI' => $row->PILIHAN_PRODI,
                'avg_indo' => (float) $row->avg_indo,
                'avg_ing' => (float) $row->avg_ing,
                'avg_mtk' => (float) $row->avg_mtk,
                'avg_ipa' => (float) $row->avg_ipa,
            ]);
    }

    private function listCalonSiswaData(Request $request)
    {
        $perPage = max(5, min(50, (int) $request->query('per_page', 10)));

        return (clone $this->basePendaftaranQuery($request))
            ->select(
                'tr_pendaftaran.ID_PENDAFTARAN',
                'tr_pendaftaran.NO_PENDAFTARAN',
                'tr_pendaftaran.TGL_DAFTAR',
                'tr_pendaftaran.STATUS_PENDAF',
                'tr_pendaftaran.PILIHAN_PRODI',
                'mst_calon_siswa.KODE_CALON',
                'mst_calon_siswa.NAMA_CALON',
                'mst_calon_siswa.ASAL_SEKOLAH',
                'mst_calon_siswa.GENDER_CALON',
                'ref_jalur_pendaftaran.NAMA_JALUR'
            )
            ->orderByDesc('tr_pendaftaran.TGL_DAFTAR')
            ->orderByDesc('tr_pendaftaran.ID_PENDAFTARAN')
            ->paginate($perPage)
            ->through(fn ($row) => [
                'ID_PENDAFTARAN' => $row->ID_PENDAFTARAN,
                'NO_PENDAFTARAN' => $row->NO_PENDAFTARAN,
                'TGL_DAFTAR' => $row->TGL_DAFTAR ? substr((string) $row->TGL_DAFTAR, 0, 10) : null,
                'STATUS' => $this->statusLabel($row->STATUS_PENDAF),
                'STATUS_PENDAF' => $row->STATUS_PENDAF,
                'PILIHAN_PRODI' => $row->PILIHAN_PRODI,
                'KODE_CALON' => $row->KODE_CALON,
                'NAMA_CALON' => $row->NAMA_CALON,
                'ASAL_SEKOLAH' => $row->ASAL_SEKOLAH,
                'GENDER_CALON' => $row->GENDER_CALON,
                'NAMA_JALUR' => $row->NAMA_JALUR,
            ]);
    }

    private function listTahunAjaranData()
    {
        return DB::table('ref_ta')
            ->select('KODE_TA', 'TA', 'SEMESTER', 'IS_CURRENT')
            ->orderByDesc('KODE_TA')
            ->get();
    }
}
