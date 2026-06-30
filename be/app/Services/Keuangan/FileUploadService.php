<?php

namespace App\Services\Keuangan;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FileUploadService
{
    public function upload(UploadedFile $file, string $directory = 'uploads', string $disk = 'public'): string
    {
        // Generate nama file unik dengan UUID agar unik dan menghindari duplikasi
        $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();

        // Simpan file ke storage
        $path = $file->storeAs($directory, $filename, $disk);

        return $path;
    }

    public function getFilePath(?string $path, string $disk = 'public'): ?string
    {
        if (!$path) {
            return null;
        }

        return Storage::disk($disk)->url($path);
    }

    public function delete(?string $path, string $disk = 'public'): bool
    {
        if (!$path) {
            return false;
        }

        return Storage::disk($disk)->delete($path);
    }

    public function exists(?string $path, string $disk = 'public'): bool
    {
        if (!$path) {
            return false;
        }

        return Storage::disk($disk)->exists($path);
    }
}
