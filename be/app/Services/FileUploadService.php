<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;

interface FileUploadService
{
    public function save(
        UploadedFile $file,
        string $directory,
        ?string $filename = null,
        string $disk = 'public'
    ): string;

    public function saveEncrypted(
        UploadedFile $file,
        string $directory,
        ?string $filename = null,
        string $disk = 'public'
    ): string;

    public function delete(
        string $filePath,
        string $disk = 'public'
    ): bool;

    public function exists(
        string $filePath,
        string $disk = 'public'
    ): bool;

    public function url(
        string $filePath,
        string $disk = 'public'
    ): string;

    public function getDecrypted(
        string $filePath,
        string $disk = 'public'
    ): string;
}
