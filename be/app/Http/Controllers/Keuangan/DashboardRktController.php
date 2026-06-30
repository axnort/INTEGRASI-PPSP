<?php

namespace App\Http\Controllers\Keuangan;

use Illuminate\Http\Request;
use App\Models\Keuangan\MstProgramKerja;
use App\Models\Keuangan\FpdAnggaran;
use App\Models\Keuangan\TrPm;
use Illuminate\Support\Facades\DB;
use App\Responses\ApiResponse;

class DashboardRktController extends Controller
{
    public function summary(Request $request)
    {
        $idTaAnggaran = $request->query('id_ta_anggaran');

        $baseRktQuery = function($q) use ($idTaAnggaran) {
            $q->where(function($sq) {
                $sq->whereNull('IS_DELETE')->orWhere('IS_DELETE', 0);
            });
            if ($idTaAnggaran) {
                $q->where('ID_TA_ANGGARAN', $idTaAnggaran);
            }
        };

        // Mengambil Total RKT
        $totalRkt = MstProgramKerja::where($baseRktQuery)->count();

        // RKT yang terealisasi (punya pencairan FPD yang sudah disetujui validator)
        $rktTerealisasi = MstProgramKerja::where($baseRktQuery)
            ->whereHas('fpdAnggarans', function($q) {
                $q->whereNotNull('NIP_VALIDATOR_FPD');
            })->count();

        // RKT yang dievaluasi (Punya tr_pm)
        $rktDievaluasi = MstProgramKerja::where($baseRktQuery)
            ->whereHas('trPms')->count();

        // Total Anggaran RKT (Pagu)
        $totalAnggaranRkt = MstProgramKerja::where($baseRktQuery)->sum('TOTAL_PROGKER');

        // Realisasi Anggaran (Total FPD yang disetujui)
        $realisasiAnggaran = FpdAnggaran::whereNotNull('NIP_VALIDATOR_FPD')
            ->whereHas('programKerja', $baseRktQuery)->sum('NOMINAL_FPD');

        // Deviasi Anggaran (Sisa Anggaran Belum Terserap)
        $deviasiAnggaran = $totalAnggaranRkt - $realisasiAnggaran;

        // Persentase Realisasi
        $persentaseRealisasi = $totalAnggaranRkt > 0 ? round(($realisasiAnggaran / $totalAnggaranRkt) * 100, 2) : 0;

        // Evaluasi Terkini
        $recentEvaluasi = TrPm::with(['programKerja', 'refPm', 'validator'])
            ->whereHas('programKerja', $baseRktQuery)
            ->orderBy('TGL_PM', 'desc')
            ->orderBy('ID_PM', 'desc')
            ->limit(5)
            ->get()
            ->map(function ($trPm) {
                return [
                    'id' => $trPm->ID_PM,
                    'program_kerja' => $trPm->programKerja?->PROGRAM_KERJA,
                    'tanggal' => $trPm->TGL_PM,
                    'standar_pm' => $trPm->refPm?->NAMA_PM,
                    'deskripsi' => $trPm->DESKRIPSI_TR_PM,
                    'validator' => $trPm->validator?->NAMA_KARYAWAN ?? 'Menunggu Verifikasi',
                    'is_verified' => !empty($trPm->NIP_VALIDATOR_PM),
                ];
            });

        // --- GENERATE CHART DATA ---
        // 1. Status RKT (Pie Chart)
        $allRkt = MstProgramKerja::with(['fpdAnggarans', 'trPms', 'detailProgramKerjas', 'fpdAnggarans.validator.currentJabatan.jabatan'])
            ->where($baseRktQuery)
            ->get();
            
        $statusCounts = [];
        foreach ($allRkt as $rkt) {
            $status = $rkt->status;
            if (!isset($statusCounts[$status])) $statusCounts[$status] = 0;
            $statusCounts[$status]++;
        }
        
        $chartStatusRkt = [];
        foreach ($statusCounts as $label => $val) {
            $chartStatusRkt[] = ['label' => $label, 'value' => $val];
        }

        // 2. Anggaran per Unit (Bar Chart)
        $rktPerUnit = MstProgramKerja::with(['unit'])
            ->where($baseRktQuery)
            ->select('ID_UNIT', DB::raw('SUM(TOTAL_PROGKER) as total'))
            ->groupBy('ID_UNIT')
            ->get();
            
        $chartAnggaranUnit = $rktPerUnit->map(function($item) {
            return [
                'label' => $item->unit ? $item->unit->NAMA_UNIT : 'Lainnya',
                'value' => (float) $item->total
            ];
        })->values()->toArray();

        return ApiResponse::success([
                'summary' => [
                    'total_rkt' => $totalRkt,
                    'rkt_terealisasi' => $rktTerealisasi,
                    'rkt_dievaluasi' => $rktDievaluasi,
                    'total_anggaran_rkt' => $totalAnggaranRkt,
                    'realisasi_anggaran' => $realisasiAnggaran,
                    'deviasi_anggaran' => $deviasiAnggaran,
                    'persentase_realisasi' => $persentaseRealisasi,
                ],
                'recent_evaluasi' => $recentEvaluasi,
                'charts' => [
                    'status_rkt' => $chartStatusRkt,
                    'anggaran_unit' => $chartAnggaranUnit
                ]
        ], 'Berhasil mengambil summary Dashboard RKT');
    }
}
