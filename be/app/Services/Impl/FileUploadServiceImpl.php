<?php

namespace App\Services\Impl;

use App\Services\FileUploadService;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class FileUploadServiceImpl implements FileUploadService
{
    public function save(
        UploadedFile $file,
        string $directory,
        ?string $filename = null,
        string $disk = 'public'
    ): string {
        // generate filename kalau tidak ada
        if (!$filename) {
            $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
        }

        // simpan file
        $path = $file->storeAs($directory, $filename, $disk);

        return $path;
    }

    public function saveEncrypted(
        UploadedFile $file,
        string $directory,
        ?string $filename = null,
        string $disk = 'public'
    ): string {
        if (!$filename) {
            $filename = Str::uuid() . '.' . $file->getClientOriginalExtension();
        }

        // ambil isi file
        $content = file_get_contents($file->getRealPath());

        // encrypt
        $encrypted = encrypt($content);

        // path lengkap
        $path = $directory . '/' . $filename;

        // simpan ke storage
        Storage::disk($disk)->put($path, $encrypted);

        return $path;
    }

    public function delete(string $filePath, string $disk = 'public'): bool
    {
        if (Storage::disk($disk)->exists($filePath)) {
            return Storage::disk($disk)->delete($filePath);
        }

        return false;
    }

    public function exists(string $filePath, string $disk = 'public'): bool
    {
        return Storage::disk($disk)->exists($filePath);
    }

    public function url(string $filePath, string $disk = 'public'): string
    {
        return Storage::disk($disk)->url($filePath);
    }

    public function getDecrypted(string $filePath, string $disk = 'public'): string
    {
        if (!Storage::disk($disk)->exists($filePath)) {
            throw new \Exception('File tidak ditemukan');
        }

        $encrypted = Storage::disk($disk)->get($filePath);

        return decrypt($encrypted);
    }
}
