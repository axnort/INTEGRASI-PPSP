<?php

namespace App\Http\Controllers\Kurikulum;

use App\Http\Controllers\Controller;
use App\Http\Requests\Kurikulum\StoreMstCapaianPembelajaranRequest;
use App\Http\Requests\Kurikulum\UpdateMstCapaianPembelajaranRequest;
use App\Http\Resources\Kurikulum\MstCapaianPembelajaranResource;
use App\Exports\CapaianPembelajaranExport;
use App\Models\Kurikulum\MstCapaianPembelajaran;
use Illuminate\Http\Request;
use Maatwebsite\Excel\Facades\Excel;
use App\Models\Kurikulum\Karyawan;
use Carbon\Carbon;
use Illuminate\Support\Facades\Http;

class MstCapaianPembelajaranController extends Controller
{

    public function index(Request $request)
    {
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $mstCapaianPembelajaran = MstCapaianPembelajaran::query()
            ->where('IS_DELETE', 0)
            ->orderBy('ID_CAP_PEMB', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstCapaianPembelajaran = $mstCapaianPembelajaran->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Capaian Pembelajaran berhasil diambil',
            'data' => MstCapaianPembelajaranResource::collection($mstCapaianPembelajaran->getCollection()),
            'meta' => [
                'page' => $mstCapaianPembelajaran->currentPage(),
                'pages' => $mstCapaianPembelajaran->lastPage(),
                'per_page' => $mstCapaianPembelajaran->perPage(),
                'total' => $mstCapaianPembelajaran->total(),
            ],
        ], 200);
    }

    public function store(StoreMstCapaianPembelajaranRequest $request)
    {
        $validated = $request->validated();

        $validated['IS_DELETE'] = 0;

        $mstCapaianPembelajaran = MstCapaianPembelajaran::create($validated);

        return response()->json([
            'message' => 'Capaian Pembelajaran berhasil ditambahkan',
            'data' => new MstCapaianPembelajaranResource($mstCapaianPembelajaran),
        ], 201);
    }

    public function show(MstCapaianPembelajaran $mstCapaianPembelajaran)
    {
        if ($mstCapaianPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data tidak ditemukan',
            ], 404);
        }

        return response()->json([
            'message' => 'Data Capaian Pembelajaran berhasil diambil',
            'data' => new MstCapaianPembelajaranResource($mstCapaianPembelajaran),
        ], 200);
    }

    public function update(UpdateMstCapaianPembelajaranRequest $request, MstCapaianPembelajaran $mstCapaianPembelajaran)
    {
        if ($mstCapaianPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 400);
        }

        $validated = $request->validated();

        $mstCapaianPembelajaran->update($validated);
        $mstCapaianPembelajaran->refresh();

        return response()->json([
            'message' => 'Capaian Pembelajaran berhasil diupdate',
            'data' => new MstCapaianPembelajaranResource($mstCapaianPembelajaran),
        ], 200);
    }

    public function destroy(MstCapaianPembelajaran $mstCapaianPembelajaran)
    {
        if ($mstCapaianPembelajaran->IS_DELETE == 1) {
            return response()->json([
                'message' => 'Data sudah dihapus',
            ], 200);
        }

        $mstCapaianPembelajaran->update([
            'IS_DELETE' => 1,
        ]);

        return response()->json([
            'message' => 'Capaian Pembelajaran berhasil dihapus',
        ], 200);
    }

    public function search(Request $request)
    {
        $keyword = trim((string) $request->keyword);
        $allowedPerPage = [10, 25, 50, 100];
        $perPage = $request->integer('per_page', 10);

        $mstCapaianPembelajaran = MstCapaianPembelajaran::query()
            ->where('IS_DELETE', 0)
            ->when($keyword !== '', function ($query) use ($keyword) {
                $query->where(function ($query) use ($keyword) {
                    $query->where('DESKRIPSI_CAP_PEMB', 'like', '%' . $keyword . '%')
                        ->orWhere('ELEMEN_CAP_PEMB', 'like', '%' . $keyword . '%');
                });
            })
            ->orderBy('ID_CAP_PEMB', 'desc');

        if (!in_array($perPage, $allowedPerPage, true)) {
            $perPage = 10;
        }

        $mstCapaianPembelajaran = $mstCapaianPembelajaran->paginate($perPage)->appends($request->query());

        return response()->json([
            'message' => 'Data Capaian Pembelajaran ditemukan',
            'data' => MstCapaianPembelajaranResource::collection($mstCapaianPembelajaran->getCollection()),
            'meta' => [
                'page' => $mstCapaianPembelajaran->currentPage(),
                'pages' => $mstCapaianPembelajaran->lastPage(),
                'per_page' => $mstCapaianPembelajaran->perPage(),
                'total' => $mstCapaianPembelajaran->total(),
            ],
        ], 200);
    }

    public function export(Request $request)
    {
        $validated = $request->validate([
            'keyword' => 'nullable|string|max:254',
        ]);

        $keyword = $validated['keyword'] ?? null;
        $timestamp = now()->format('Ymd_His');

        $kepalaSekolah = Karyawan::query()
            ->where('JABATAN_FUNGSIONAL', 'Kepala Sekolah')
            ->orderBy('NAMA_KARYAWAN')
            ->first();

        $kepalaSekolahName = $kepalaSekolah?->NAMA_LENGKAP_GELAR ?? $kepalaSekolah?->NAMA_KARYAWAN ?? 'Kepala Sekolah';
        $nipKepalaSekolah = $kepalaSekolah?->NIP_KARYAWAN ?? '-';
        
        $guruName = $request->user()?->NAMA_KARYAWAN ?? 'Guru Mata Pelajaran';
        $nipGuru = $request->user()?->NIP_KARYAWAN ?? '-';
        
        Carbon::setLocale('id');
        $waktuCetak = Carbon::now('Asia/Jakarta')->format('d-m-Y H:i:s');
        $tanggalCetak = Carbon::now('Asia/Jakarta')->translatedFormat('d F Y');

        $qrCodeKsContent = "Ditandatangani secara digital oleh:\nNama: {$kepalaSekolahName}\nNIP/NIY: {$nipKepalaSekolah}\nJabatan: Kepala Sekolah\nWaktu Cetak: {$waktuCetak}";
        $qrCodeGuruContent = "Ditandatangani secara digital oleh:\nNama: {$guruName}\nNIP/NIY: {$nipGuru}\nJabatan: Guru Mata Pelajaran\nWaktu Cetak: {$waktuCetak}";
        
        // Generate QR codes locally (no internet required)
        $tempQrKsFile = tempnam(sys_get_temp_dir(), 'qr_ks_') . '.png';
        $tempQrGuruFile = tempnam(sys_get_temp_dir(), 'qr_guru_') . '.png';

        try {
            $qrKs = new \Endroid\QrCode\QrCode($qrCodeKsContent);
            $writerKs = new \Endroid\QrCode\Writer\PngWriter();
            $resKs = $writerKs->write($qrKs);
            $resKs->saveToFile($tempQrKsFile);
        } catch (\Exception $e) {
            $tempQrKsFile = null;
        }

        try {
            $qrGuru = new \Endroid\QrCode\QrCode($qrCodeGuruContent);
            $writerGuru = new \Endroid\QrCode\Writer\PngWriter();
            $resGuru = $writerGuru->write($qrGuru);
            $resGuru->saveToFile($tempQrGuruFile);
        } catch (\Exception $e) {
            $tempQrGuruFile = null;
        }

        return Excel::download(
            new CapaianPembelajaranExport(
                $keyword, 
                $tempQrKsFile, 
                $kepalaSekolahName, 
                $nipKepalaSekolah, 
                $tempQrGuruFile, 
                $guruName, 
                $nipGuru, 
                $tanggalCetak
            ),
            "Capaian_Pembelajaran_{$timestamp}.xlsx"
        );
    }
}
