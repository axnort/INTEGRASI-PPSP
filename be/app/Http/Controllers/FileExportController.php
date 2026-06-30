<?php

namespace App\Http\Controllers;

use App\Models\Jabatan;
use App\Models\Karyawan;
use App\Models\JurnalMengajar;
use App\Models\JurnalManajemen;
use App\Models\JurnalWali;
use App\Models\JurnalKaryawan;
use App\Models\EvaluasiMandiri;
use App\Models\TrPkg;
use App\Responses\ApiResponse;
use App\Services\SignatureQrService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Storage;

class FileExportController extends Controller
{
    public function karyawanExport($nip_karyawan): Response
    {
        $karyawan = Karyawan::where('NIP_KARYAWAN', $nip_karyawan)
            ->where('IS_DELETE', 0)
            ->with(['jabatanStr' => function ($query) {
                $query->where('IS_VALID_JABATAN', 1);
            }])
            ->firstOrFail();

        $foto = null;
        if ($karyawan->LINK_FOTO_KARYAWAN && Storage::disk('public')->exists($karyawan->LINK_FOTO_KARYAWAN)) {
            $fileContent = Storage::disk('public')->get($karyawan->LINK_FOTO_KARYAWAN);
            $type = pathinfo($karyawan->LINK_FOTO_KARYAWAN, PATHINFO_EXTENSION);
            $foto = 'data:image/' . $type . ';base64,' . base64_encode($fileContent);
        }

        $signatureQr = $karyawan->generateSignatureQrCode();

        $pdf = Pdf::loadView('exports.profil-karyawan-pdf', compact('karyawan', 'foto', 'signatureQr'));

        $pdf->setPaper('a4', 'portrait');
        $pdf->getDomPDF()->set_option("isHtml5ParserEnabled", true);
        $pdf->getDomPDF()->set_option("isRemoteEnabled", true);

        $fileName = 'Profil_' . $karyawan->NIP_KARYAWAN . '_' . str_replace(' ', '_', $karyawan->NAMA_KARYAWAN) . '.pdf';

        return $pdf->download($fileName);
    }

    public function idCardExport($nip_karyawan): Response
    {
        $karyawan = Karyawan::where('NIP_KARYAWAN', $nip_karyawan)
            ->where('IS_DELETE', 0)
            ->with(['jabatanStr' => function ($query) {
                $query->where('IS_VALID_JABATAN', 1);
            }])
            ->firstOrFail();

        $foto = null;
        if ($karyawan->LINK_FOTO_KARYAWAN && Storage::disk('public')->exists($karyawan->LINK_FOTO_KARYAWAN)) {
            $fileContent = Storage::disk('public')->get($karyawan->LINK_FOTO_KARYAWAN);
            $type = pathinfo($karyawan->LINK_FOTO_KARYAWAN, PATHINFO_EXTENSION);
            $foto = 'data:image/' . $type . ';base64,' . base64_encode($fileContent);
        }

        $signatureQr = $karyawan->generateSignatureQrCode();

        $pdf = Pdf::loadView('exports.id-card-karyawan-pdf', compact('karyawan', 'foto', 'signatureQr'));

        $pdf->setPaper([0, 0, 1011, 638]);

        $pdf->getDomPDF()->set_option("isHtml5ParserEnabled", true);
        $pdf->getDomPDF()->set_option("isRemoteEnabled", true);

        $fileName = 'Id_Card_' . $karyawan->NIP_KARYAWAN . '.pdf';

        return $pdf->download($fileName);
    }

    public function jurnalGuruExport($id_jurnal_mengajar)
    {
        $jurnal = JurnalMengajar::with([
            'guru',
            'validator',
            'detailJurnal' => function ($query) {
                $query->orderBy('DT_TGL_JURNAL_GURU', 'asc');
            },
            'detailJurnal.lessonPlan.mapel',
            'detailJurnal.lessonPlan.kelas',
        ])->find($id_jurnal_mengajar);

        if (!$jurnal) {
            return ApiResponse::error('Data jurnal mengajar tidak ditemukan', 404);
        }

        $kepsek = $this->resolveKepalaSekolahByDate($jurnal->TGL_PENYERAHAN);

        $signatureQr = app(SignatureQrService::class);

        // Generate QR tanda tangan yang terikat ke penandatangan dan entri dokumen.
        $qrGuru = $signatureQr->generateQrCode('jurnal_guru', $jurnal->ID_JURNAL_MENGAJAR, $jurnal->NIP_KARYAWAN, 'subject');
        $qrValidator = $signatureQr->generateQrCode('jurnal_guru', $jurnal->ID_JURNAL_MENGAJAR, $jurnal->NIP_VALIDATOR_PENGAJARAN, 'validator');
        $qrKepsek = $signatureQr->generateQrCode('jurnal_guru', $jurnal->ID_JURNAL_MENGAJAR, $kepsek?->NIP_KARYAWAN, 'headmaster');

        $pdf = Pdf::loadView('exports.jurnal-guru-pdf', compact('jurnal', 'kepsek', 'qrGuru', 'qrValidator', 'qrKepsek'));

        $pdf->setPaper('a4', 'landscape');

        $namaGuru = $jurnal->guru ? str_replace(' ', '_', $jurnal->guru->NAMA_KARYAWAN) : 'Guru';
        $fileName = 'Jurnal_Guru_' . $namaGuru . '_Minggu_' . $jurnal->MINGGU_KE . '.pdf';

        return $pdf->download($fileName);
    }

    public function jurnalManajemenExport($id_jurnal_manajemen)
    {
        $jurnal = JurnalManajemen::with([
            'penulis',
            'validator',
            'detailJurnal' => function ($query) {
                $query->orderBy('DT_TGL_JURNAL_MANAJEMEN', 'asc');
            }
        ])->find($id_jurnal_manajemen);

        if (!$jurnal) {
            return ApiResponse::error('Data jurnal manajemen tidak ditemukan', 404);
        }

        $kepsek = $this->resolveKepalaSekolahByDate($jurnal->TGL_PENYERAHAN_MANAJEMEN);

        $signatureQr = app(SignatureQrService::class);

        // Generate QR tanda tangan yang terikat ke penandatangan dan entri dokumen.
        $qrPenulis = $signatureQr->generateQrCode('jurnal_manajemen', $jurnal->ID_JURNAL_MANAJEMEN, $jurnal->NIP_KARYAWAN, 'subject');
        $qrValidator = $signatureQr->generateQrCode('jurnal_manajemen', $jurnal->ID_JURNAL_MANAJEMEN, $jurnal->NIP_VALIDATOR_MANAJEMEN, 'validator');
        $qrKepsek = $signatureQr->generateQrCode('jurnal_manajemen', $jurnal->ID_JURNAL_MANAJEMEN, $kepsek?->NIP_KARYAWAN, 'headmaster');

        $pdf = Pdf::loadView('exports.jurnal-manajemen-pdf', compact('jurnal', 'kepsek', 'qrPenulis', 'qrValidator', 'qrKepsek'));

        $pdf->setPaper('a4', 'landscape');

        $namaPenulis = $jurnal->penulis ? str_replace(' ', '_', $jurnal->penulis->NAMA_KARYAWAN) : 'Manajemen';
        $fileName = 'Jurnal_Manajemen_' . $namaPenulis . '_Minggu_' . $jurnal->MINGGU_MANAJEMEN . '.pdf';

        return $pdf->download($fileName);
    }

    public function jurnalWaliExport($id_jurnal_wali)
    {
        $jurnal = JurnalWali::with([
            'waliKelas',
            'validator',
            'detailJurnal' => function ($query) {
                $query->orderBy('DT_TGL_JURNAL_WALI', 'asc');
            }
        ])->find($id_jurnal_wali);

        if (!$jurnal) {
            return ApiResponse::error('Data jurnal wali kelas tidak ditemukan', 404);
        }

        $kepsek = $this->resolveKepalaSekolahByDate($jurnal->TGL_PENYERAHAN_WALI);

        $signatureQr = app(SignatureQrService::class);

        // Generate QR tanda tangan yang terikat ke penandatangan dan entri dokumen.
        $qrWali = $signatureQr->generateQrCode('jurnal_wali', $jurnal->ID_JURNAL_WALI, $jurnal->NIP_KARYAWAN, 'subject');
        $qrValidator = $signatureQr->generateQrCode('jurnal_wali', $jurnal->ID_JURNAL_WALI, $jurnal->NIP_VALIDATOR_WALI, 'validator');
        $qrKepsek = $signatureQr->generateQrCode('jurnal_wali', $jurnal->ID_JURNAL_WALI, $kepsek?->NIP_KARYAWAN, 'headmaster');

        $pdf = Pdf::loadView('exports.jurnal-wali-pdf', compact('jurnal', 'kepsek', 'qrWali', 'qrValidator', 'qrKepsek'));

        $pdf->setPaper('a4', 'landscape');

        $namaWali = $jurnal->waliKelas ? str_replace(' ', '_', $jurnal->waliKelas->NAMA_KARYAWAN) : 'WaliKelas';
        $fileName = 'Jurnal_Wali_' . $namaWali . '_Minggu_' . $jurnal->MINGGU_WALI . '.pdf';

        return $pdf->download($fileName);
    }

    public function jurnalKaryawanExport($id_tr_jurnal_karyawan)
    {
        $jurnal = JurnalKaryawan::with([
            'karyawan',
            'validator',
            'detailJurnal' => function ($query) {
                $query->orderBy('TGL_DT_KARYAWAN', 'asc')
                      ->orderBy('WAKTU_MULAI_KARYAWAN', 'asc');
            }
        ])->find($id_tr_jurnal_karyawan);

        if (!$jurnal) {
            return ApiResponse::error('Data jurnal harian karyawan tidak ditemukan', 404);
        }

        $kepsek = $this->resolveKepalaSekolahByDate($jurnal->TGL_PENYERAHAN_KARYAWAN);

        $signatureQr = app(SignatureQrService::class);

        // Generate QR tanda tangan yang terikat ke penandatangan dan entri dokumen.
        $qrKaryawan = $signatureQr->generateQrCode('jurnal_karyawan', $jurnal->ID_TR_JURNAL_KARYAWAN, $jurnal->NIP_KARYAWAN, 'subject');
        $qrValidator = $signatureQr->generateQrCode('jurnal_karyawan', $jurnal->ID_TR_JURNAL_KARYAWAN, $jurnal->NIP_VALIDATOR_KARYAWAN, 'validator');
        $qrKepsek = $signatureQr->generateQrCode('jurnal_karyawan', $jurnal->ID_TR_JURNAL_KARYAWAN, $kepsek?->NIP_KARYAWAN, 'headmaster');

        $pdf = Pdf::loadView('exports.jurnal-karyawan-pdf', compact('jurnal', 'kepsek', 'qrKaryawan', 'qrValidator', 'qrKepsek'));

        $pdf->setPaper('a4', 'landscape');

        $namaKaryawan = $jurnal->karyawan ? str_replace(' ', '_', $jurnal->karyawan->NAMA_KARYAWAN) : 'Karyawan';
        $fileName = 'Jurnal_Karyawan_' . $namaKaryawan . '_Minggu_' . $jurnal->MINGGU_KARYAWAN . '.pdf';

        return $pdf->download($fileName);
    }

    public function evaluasiMandiriExport($id_tr_evaluasi_mandiri)
    {
        $evaluasi = EvaluasiMandiri::with([
            'karyawan',
            'validator',
            'detailEvaluasi.kompetensi'
        ])->find($id_tr_evaluasi_mandiri);

        if (!$evaluasi) {
            return ApiResponse::error('Data evaluasi mandiri tidak ditemukan', 404);
        }

        $kepsek = $this->resolveKepalaSekolahByDate($evaluasi->TGL_EVALUASI_MANDIRI);

        $signatureQr = app(SignatureQrService::class);

        // Generate QR tanda tangan yang terikat ke penandatangan dan entri dokumen.
        $qrKaryawan = $signatureQr->generateQrCode('evaluasi_mandiri', $evaluasi->ID_TR_EVALUASI_MANDIRI, $evaluasi->NIP_KARYAWAN, 'subject');
        $qrValidator = $signatureQr->generateQrCode('evaluasi_mandiri', $evaluasi->ID_TR_EVALUASI_MANDIRI, $evaluasi->NIP_VALIDATOR_EVALUASI_MANDIRI, 'validator');
        $qrKepsek = $signatureQr->generateQrCode('evaluasi_mandiri', $evaluasi->ID_TR_EVALUASI_MANDIRI, $kepsek?->NIP_KARYAWAN, 'headmaster');

        $pdf = Pdf::loadView('exports.evaluasi-mandiri-pdf', compact('evaluasi', 'kepsek', 'qrKaryawan', 'qrValidator', 'qrKepsek'));

        $pdf->setPaper('a4', 'portrait');

        $namaKaryawan = $evaluasi->karyawan ? str_replace(' ', '_', $evaluasi->karyawan->NAMA_KARYAWAN) : 'Karyawan';
        $fileName = 'Evaluasi_Mandiri_' . $namaKaryawan . '.pdf';

        return $pdf->download($fileName);
    }

    public function pkgExport($id_tr_pkg)
    {
        $pkg = TrPkg::with([
            'guru',
            'evaluator',
            'validator',
            'detailPkg.kompetensi'
        ])->find($id_tr_pkg);

        if (!$pkg) {
            return ApiResponse::error('Data PKG tidak ditemukan', 404);
        }

        $kepsek = $this->resolveKepalaSekolahByDate($pkg->TGL_TR_PKG);

        $signatureQr = app(SignatureQrService::class);

        // Generate QR tanda tangan yang terikat ke penandatangan dan entri dokumen.
        $qrGuru = $signatureQr->generateQrCode('pkg', $pkg->ID_TR_PKG, $pkg->NIP_KARYAWAN, 'subject');
        $qrEvaluator = $signatureQr->generateQrCode('pkg', $pkg->ID_TR_PKG, $pkg->NIP_EVALUATOR_PKG, 'evaluator');
        $qrValidator = $signatureQr->generateQrCode('pkg', $pkg->ID_TR_PKG, $pkg->NIP_VALIDATOR_PKG, 'validator');
        $qrKepsek = $signatureQr->generateQrCode('pkg', $pkg->ID_TR_PKG, $kepsek?->NIP_KARYAWAN, 'headmaster');

        $pdf = Pdf::loadView('exports.pkg-pdf', compact('pkg', 'kepsek', 'qrGuru', 'qrEvaluator', 'qrValidator', 'qrKepsek'));

        $pdf->setPaper('a4', 'portrait');

        $namaGuru = $pkg->guru ? str_replace(' ', '_', $pkg->guru->NAMA_KARYAWAN) : 'Guru';
        $fileName = 'PKG_' . $namaGuru . '.pdf';

        return $pdf->download($fileName);
    }

    public function pkgExportByGuru(Request $request, $nip_karyawan)
    {
        $tanggal = $request->query('tanggal') ?? $request->query('tgl_tr_pkg');

        $query = TrPkg::with([
            'guru',
            'evaluator',
            'validator',
            'detailPkg.kompetensi'
        ])
        ->where('NIP_KARYAWAN', $nip_karyawan)
        ->where('STATUS_TR_PKG', '!=', 'Dihapus');

        if ($tanggal) {
            $query->whereDate('TGL_TR_PKG', $tanggal);
        } else {
            $latestDate = TrPkg::where('NIP_KARYAWAN', $nip_karyawan)
                ->where('STATUS_TR_PKG', '!=', 'Dihapus')
                ->orderBy('TGL_TR_PKG', 'desc')
                ->value('TGL_TR_PKG');
            if ($latestDate) {
                $query->whereDate('TGL_TR_PKG', $latestDate);
            }
        }

        $evaluations = $query->orderBy('ID_TR_PKG')->get();

        if ($evaluations->isEmpty()) {
            $msg = $tanggal
                ? 'Data PKG untuk guru ini pada tanggal ' . $tanggal . ' tidak ditemukan'
                : 'Data PKG untuk guru ini tidak ditemukan';
            return ApiResponse::error($msg, 404);
        }

        $guru = $evaluations->first()->guru;
        $tglPenilaian = $evaluations->first()->TGL_TR_PKG;
        $kepsek = $this->resolveKepalaSekolahByDate($tglPenilaian);

        // Calculate average score dynamically for displaying
        $nilaiAkhir = null;
        $vals = $evaluations->pluck('NILAI_AKHIR_PKG')->filter();
        if ($vals->count() > 0) {
            $nilaiAkhir = $vals->avg();
        }

        $signatureQr = app(SignatureQrService::class);

        // QR Codes should only appear if the respective status is valid for signing
        // A PKG is fully signed if all evaluations are signed (status = 'Ditandatangani')
        $allSigned = $evaluations->every(fn($e) => $e->STATUS_TR_PKG === 'Ditandatangani');

        $qrGuru = $allSigned ? $signatureQr->generateQrCode('pkg_guru', $nip_karyawan, $nip_karyawan, 'subject') : null;
        $qrKepsek = $allSigned ? $signatureQr->generateQrCode('pkg_guru', $nip_karyawan, $kepsek?->NIP_KARYAWAN, 'headmaster') : null;

        $evaluatorsData = [];
        $totalEvaluations = $evaluations->count();
        foreach ($evaluations as $index => $eval) {
            $isSigned = in_array($eval->STATUS_TR_PKG, ['Diajukan', 'Divalidasi', 'Ditandatangani']);
            $qrEvaluator = $isSigned ? $signatureQr->generateQrCode('pkg', $eval->ID_TR_PKG, $eval->NIP_EVALUATOR_PKG, 'evaluator') : null;

            $evaluatorsData[] = [
                'record' => $eval,
                'qr' => $qrEvaluator,
                'label' => $totalEvaluations > 1 ? 'Penilai ' . ($index + 1) : 'Penilai',
                'sig_title' => $totalEvaluations > 1 ? 'Penilai ' . ($index + 1) . ' (Asesor ' . ($index + 1) . ')' : 'Penilai (Asesor)',
            ];
        }

        $karyawan = $guru;

        $pdf = Pdf::loadView('exports.pkg-guru-pdf', compact(
            'guru', 'karyawan', 'tglPenilaian', 'kepsek', 'evaluations', 'evaluatorsData', 'nilaiAkhir', 'qrGuru', 'qrKepsek'
        ));

        $pdf->setPaper('a4', 'portrait');

        $namaGuru = $guru ? str_replace(' ', '_', $guru->NAMA_KARYAWAN) : 'Guru';
        $fileName = 'Laporan_PKG_Gabungan_' . $namaGuru . '.pdf';

        return $pdf->download($fileName);
    }

    private function resolveKepalaSekolahByDate($effectiveDate): ?Karyawan
    {
        if (!$effectiveDate) {
            return $this->resolveLatestKepalaSekolah();
        }

        $date = is_string($effectiveDate) ? $effectiveDate : $effectiveDate->toDateString();

        return Karyawan::query()
            ->select('mst_karyawan.*')
            ->join('tr_jabatan', 'tr_jabatan.NIP_KARYAWAN', '=', 'mst_karyawan.NIP_KARYAWAN')
            ->join('ref_jabatan_str', 'ref_jabatan_str.ID_JABATAN', '=', 'tr_jabatan.ID_JABATAN')
            ->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'Kepala Sekolah')
            ->where('ref_jabatan_str.IS_VALID_JABATAN', 1)
            ->whereDate('tr_jabatan.TGL_MULAI_JABATAN', '<=', $date)
            ->whereDate('tr_jabatan.TGL_SELESAI_JABATAN', '>=', $date)
            ->orderByDesc('tr_jabatan.TGL_MULAI_JABATAN')
            ->first();
    }

    private function resolveLatestKepalaSekolah(): ?Karyawan
    {
        return Karyawan::query()
            ->select('mst_karyawan.*')
            ->join('tr_jabatan', 'tr_jabatan.NIP_KARYAWAN', '=', 'mst_karyawan.NIP_KARYAWAN')
            ->join('ref_jabatan_str', 'ref_jabatan_str.ID_JABATAN', '=', 'tr_jabatan.ID_JABATAN')
            ->where('ref_jabatan_str.DESKRIPSI_JABATAN', 'Kepala Sekolah')
            ->where('ref_jabatan_str.IS_VALID_JABATAN', 1)
            ->orderByDesc('tr_jabatan.TGL_MULAI_JABATAN')
            ->first();
    }
}
