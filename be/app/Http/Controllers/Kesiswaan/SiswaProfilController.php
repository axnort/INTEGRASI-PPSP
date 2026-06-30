<?php

namespace App\Http\Controllers\Kesiswaan;

use App\Http\Controllers\Controller;
use App\Http\Resources\Kesiswaan\AlumniProfileResource;
use App\Http\Resources\Kesiswaan\SiswaProfileResource;
use App\Models\DokumenCalonSiswa;
use App\Models\Siswa;
use App\Responses\ApiResponse;
use App\Services\Kesiswaan\FilePreviewService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Picqer\Barcode\BarcodeGeneratorSVG;

class SiswaProfilController extends Controller
{
    public function __construct(
        protected FilePreviewService $filePreviewService,
    ) {}

    public function show(Request $request): JsonResponse
    {
        $akun = $this->authenticatedAccount($request);

        if (! $akun) {
            return ApiResponse::forbidden('Akses siswa atau alumni tidak valid');
        }

        $akun->load([
            'programKeahlian',
            'siswaKelas.kelas',
            'siswaKelas.tahunAjaran',
        ]);

        $isAlumni = $akun->TAHUN_LULUS !== null;

        if (! $isAlumni) {
            $akun->load([
                'pendaftaran.calonSiswa',
                'pendaftaran.jalurPendaftaran',
            ]);
        }

        return ApiResponse::success(
            $isAlumni
                ? new AlumniProfileResource($akun)
                : new SiswaProfileResource($akun),
            'Profil '.($isAlumni ? 'alumni' : 'siswa').' berhasil diambil'
        );
    }

    public function previewPasFoto(Request $request)
    {
        $akun = $this->authenticatedAccount($request);

        if (! $akun) {
            return ApiResponse::forbidden('Akses siswa atau alumni tidak valid');
        }

        if (! $akun->ID_PENDAFTARAN) {
            return ApiResponse::notFound(
                'Data pendaftaran '.($akun->TAHUN_LULUS === null ? 'siswa' : 'alumni').' tidak ditemukan'
            );
        }

        $dokumenPasFoto = DokumenCalonSiswa::query()
            ->where('ID_PENDAFTARAN', $akun->ID_PENDAFTARAN)
            ->where('JENIS_DOKUMEN', 'Pas Foto')
            ->orderByDesc('ID_DOKUMEN')
            ->first();

        if (! $dokumenPasFoto) {
            return ApiResponse::notFound('Dokumen pas foto tidak ditemukan');
        }

        $content = $this->filePreviewService->getDecryptedOrNull($dokumenPasFoto->LINK_DOKUMEN_CALON);

        if (! $content) {
            return ApiResponse::notFound('File pas foto tidak ditemukan');
        }

        $mimeType = $this->filePreviewService->detectMimeType($content);

        if (! in_array($mimeType, ['image/jpeg', 'image/png'], true)) {
            return ApiResponse::error('File pas foto harus berupa gambar JPG atau PNG', 422);
        }

        $extension = $this->filePreviewService->extensionForMimeType($mimeType);
        $filename = Str::slug($dokumenPasFoto->NAMA_DOKUMEN ?: 'pas-foto').'.'.$extension;

        return response($content, 200, [
            'Content-Type' => $mimeType,
            'Content-Disposition' => 'inline; filename="'.$filename.'"',
        ]);
    }

    public function downloadKartuPelajar(Request $request)
    {
        $siswa = $this->authenticatedSiswa($request);

        if (! $siswa) {
            return ApiResponse::forbidden('Akses siswa tidak valid');
        }

        $siswa->load([
            'programKeahlian',
            'siswaKelas.kelas',
            'pendaftaran.calonSiswa',
        ]);

        $kelasAktif = $siswa->siswaKelas
            ->sortByDesc('ID_SISWA_KELAS')
            ->first();
        $photo = $this->resolvePasFoto($siswa);
        $barcodeSvg = (new BarcodeGeneratorSVG)->getBarcode(
            (string) $siswa->NISN_SISWA,
            BarcodeGeneratorSVG::TYPE_CODE_128,
            2,
            35
        );

        $pdf = Pdf::loadView('exports.kesiswaan-kartu-pelajar', [
            'siswa' => $siswa,
            'kelas' => $kelasAktif?->kelas?->KODE_KELAS,
            'jurusan' => $siswa->programKeahlian?->NAMA_PROG_KEAHLIAN,
            'agama' => $siswa->pendaftaran?->calonSiswa?->AGAMA_CALON,
            'photoDataUri' => $photo
                ? $this->dataUri($photo['mime_type'], $photo['content'])
                : null,
            'barcodeDataUri' => $this->dataUri('image/svg+xml', $barcodeSvg),
            'logoDataUri' => $this->fileDataUri(public_path('images/logo2.png')),
            'telephoneDataUri' => $this->fileDataUri(public_path('images/kartu-pelajar-telephone.png')),
            'mailDataUri' => $this->fileDataUri(public_path('images/kartu-pelajar-mail.png')),
            'webDataUri' => $this->fileDataUri(public_path('images/kartu-pelajar-web.png')),
            'signatureDataUri' => $this->fileDataUri(public_path('images/TTD.png')),
            'headerBackgroundDataUri' => $this->gradientDataUri(
                860,
                182,
                [47, 159, 122],
                [38, 95, 156],
                1,
                0.06
            ),
            'backHeaderBackgroundDataUri' => $this->gradientDataUri(
                860,
                104,
                [47, 159, 122],
                [38, 95, 156],
                1,
                0.06
            ),
            'footerBackgroundDataUri' => $this->gradientDataUri(
                860,
                46,
                [117, 199, 107],
                [39, 96, 138],
                1.6,
                0.08
            ),
        ])->setPaper('a4', 'portrait');

        $filename = Str::slug($siswa->NAMA_SISWA_TETAP ?: 'siswa').'-kartu-pelajar.pdf';

        return $pdf->download($filename);
    }

    private function authenticatedSiswa(Request $request): ?Siswa
    {
        $siswa = $request->user();

        return $siswa instanceof Siswa && $siswa->TAHUN_LULUS === null
            ? $siswa
            : null;
    }

    private function authenticatedAccount(Request $request): ?Siswa
    {
        $akun = $request->user();

        return $akun instanceof Siswa ? $akun : null;
    }

    private function resolvePasFoto(Siswa $siswa): ?array
    {
        if (! $siswa->ID_PENDAFTARAN) {
            return null;
        }

        $dokumen = DokumenCalonSiswa::query()
            ->where('ID_PENDAFTARAN', $siswa->ID_PENDAFTARAN)
            ->where('JENIS_DOKUMEN', 'Pas Foto')
            ->orderByDesc('ID_DOKUMEN')
            ->first();

        if (! $dokumen) {
            return null;
        }

        $content = $this->filePreviewService->getDecryptedOrNull($dokumen->LINK_DOKUMEN_CALON);

        if (! $content) {
            return null;
        }

        $mimeType = $this->filePreviewService->detectMimeType($content);

        if (! in_array($mimeType, ['image/jpeg', 'image/png'], true)) {
            return null;
        }

        $extension = $this->filePreviewService->extensionForMimeType($mimeType);

        return [
            'content' => $content,
            'mime_type' => $mimeType,
            'filename' => Str::slug($dokumen->NAMA_DOKUMEN ?: 'pas-foto').'.'.$extension,
        ];
    }

    private function fileDataUri(string $path): string
    {
        $content = file_get_contents($path);
        $mimeType = mime_content_type($path) ?: 'application/octet-stream';

        return $this->dataUri($mimeType, $content);
    }

    private function dataUri(string $mimeType, string $content): string
    {
        return 'data:'.$mimeType.';base64,'.base64_encode($content);
    }

    private function gradientDataUri(
        int $width,
        int $height,
        array $start,
        array $end,
        float $easingPower,
        float $overlayOpacity
    ): string {
        $svg = [
            '<svg xmlns="http://www.w3.org/2000/svg" width="'.$width.'" height="'.$height.'" viewBox="0 0 '.$width.' '.$height.'">',
        ];

        for ($x = 0; $x < $width; $x++) {
            $ratio = $width > 1 ? $x / ($width - 1) : 0;
            $easedRatio = $ratio ** $easingPower;
            $red = (int) round($start[0] + (($end[0] - $start[0]) * $easedRatio));
            $green = (int) round($start[1] + (($end[1] - $start[1]) * $easedRatio));
            $blue = (int) round($start[2] + (($end[2] - $start[2]) * $easedRatio));

            $svg[] = '<rect x="'.$x.'" y="0" width="1" height="'.$height.'" fill="rgb('.$red.','.$green.','.$blue.')" />';
        }

        $cellSize = 60;
        $overlayOpacity = max(0, min(1, $overlayOpacity));

        for ($row = 0; $row < (int) ceil($height / $cellSize); $row++) {
            for ($column = 0; $column < (int) ceil($width / $cellSize); $column++) {
                if (($row + $column) % 2 !== 0) {
                    continue;
                }

                $rectWidth = min($cellSize, $width - ($column * $cellSize));
                $rectHeight = min($cellSize, $height - ($row * $cellSize));

                $svg[] = '<rect x="'.($column * $cellSize).'" y="'.($row * $cellSize).'" width="'.$rectWidth.'" height="'.$rectHeight.'" fill="#fff" fill-opacity="'.$overlayOpacity.'" />';
            }
        }

        $svg[] = '</svg>';

        return $this->dataUri('image/svg+xml', implode('', $svg));
    }
}
