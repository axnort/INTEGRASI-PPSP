<?php

namespace App\Http\Controllers;

use App\Models\DokumenPrestasiPelatihan;
use App\Responses\ApiResponse;
use App\Services\FileUploadService;
use Illuminate\Http\Request;

class DokumenPrestasiPelatihanController extends Controller
{
    public function download($id, FileUploadService $fileUploadService)
    {
        $dok = DokumenPrestasiPelatihan::find($id);

        if (!$dok) {
            return ApiResponse::notFound('File bukti tidak ditemukan');
        }

        if (!$dok->LINK_DOK_PRESTASI_PELATIHAN) {
            return ApiResponse::notFound('File bukti tidak ditemukan');
        }

        if (!$fileUploadService->exists($dok->LINK_DOK_PRESTASI_PELATIHAN)) {
            return ApiResponse::notFound('File fisik tidak ditemukan di storage');
        }

        try {
            $fileContent = $fileUploadService->getDecrypted($dok->LINK_DOK_PRESTASI_PELATIHAN);
            $finfo = new \finfo(FILEINFO_MIME_TYPE);
            $mimeType = $finfo->buffer($fileContent);
            $extension = pathinfo($dok->LINK_DOK_PRESTASI_PELATIHAN, PATHINFO_EXTENSION);
            $fileName = (!empty($dok->NAMA_DOK_PRESTASI_PELATIHAN) ? $dok->NAMA_DOK_PRESTASI_PELATIHAN : 'bukti') . '.' . $extension;

            return response($fileContent, 200)
                ->header('Content-Type', $mimeType)
                ->header('Content-Disposition', 'inline; filename="' . $fileName . '"');
        } catch (\Exception $e) {
            return ApiResponse::error('Gagal membuka file: ' . $e->getMessage(), 500);
        }
    }
}
