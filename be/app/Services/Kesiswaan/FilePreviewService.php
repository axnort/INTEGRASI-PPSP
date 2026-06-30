<?php

namespace App\Services\Kesiswaan;

use App\Services\FileUploadService;

class FilePreviewService
{
    public function __construct(
        protected FileUploadService $fileUploadService,
    ) {}

    // membaca file terenkripsi dari storage tanpa meneruskan exception ke controller
    public function getDecryptedOrNull(string $path, string $disk = 'local'): ?string
    {
        try {
            return $this->fileUploadService->getDecrypted($path, $disk);
        } catch (\Throwable) {
            return null;
        }
    }

    // MIME dideteksi dari isi file karena file terenkripsi disimpan dengan ekstensi .enc
    public function detectMimeType(string $content): string
    {
        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mimeType = $finfo ? finfo_buffer($finfo, $content) : null;

        if ($finfo && PHP_VERSION_ID < 80500) {
            finfo_close($finfo);
        }

        return match ($mimeType) {
            'image/jpeg', 'image/png', 'application/pdf' => $mimeType,
            default => 'application/octet-stream',
        };
    }

    // mengubah MIME hasil dekripsi menjadi ekstensi untuk nama file saat ditampilkan
    public function extensionForMimeType(string $mimeType): string
    {
        return match ($mimeType) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'application/pdf' => 'pdf',
            default => 'bin',
        };
    }
}
