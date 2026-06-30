<?php

namespace App\Services\Kesiswaan;

use App\Models\CalonSiswa;
use App\Models\DokumenCalonSiswa;
use App\Models\Pendaftaran;
use App\Models\PrestasiCalonSiswa;
use App\Services\FileUploadService;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class PendaftaranCalonSiswaService
{
    public function __construct(
        protected FileUploadService $fileUploadService,
    ) {}

    public function onlyExistingKeys(array $validated, array $columns): array
    {
        $data = [];

        foreach ($columns as $column) {
            if (array_key_exists($column, $validated)) {
                $data[$column] = $validated[$column];
            }
        }

        return $data;
    }

    public function calonSiswaColumns(): array
    {
        return [
            'NAMA_CALON',
            'EMAIL_CALON_SISWA',
            'NISN_CALON',
            'TGL_LAHIR_CALON',
            'GENDER_CALON',
            'TEMPAT_LAHIR_CALON',
            'NO_HP_CALON',
            'GOLDAR_CALON',
            'ALAMAT_JALAN_CALON',
            'RT_CALON',
            'RW_CALON',
            'KELURAHAN_CALON',
            'KECAMATAN_CALON',
            'KOTA_KAB_CALON',
            'PROVINSI_CALON',
            'KODE_POS_CALON',
            'STATUS_TINGGAL',
            'NIK_CALON',
            'AGAMA_CALON',
            'ASAL_SEKOLAH',
            'ALAMAT_ASAL_SEKOLAH',
            'STATUS_ASAL_SEKOLAH',
            'NAMA_AYAH',
            'NAMA_IBU',
            'NAMA_WALI',
            'PEKERJAAN_AYAH',
            'PEKERJAAN_IBU',
            'PENGHASILAN_AYAH',
            'PENGHASILAN_IBU',
            'JUMLAH_PENGHASILAN_ORTU',
            'JARAK_RUMAH',
            'JENIS_TRANSPORTASI',
            'ALAMAT_WALI',
            'PEKERJAAN_WALI',
        ];
    }

    public function pendaftaranColumns(): array
    {
        return [
            'BAYAR_SPS',
            'NILAI_BHS_INDO',
            'NILAI_BHS_ING',
            'NILAI_MTK',
            'NILAI_IPA',
            'UKURAN_BAJU',
            'PILIHAN_PRODI',
            'SUMBER_INFO',
            'ALASAN_DAFTAR',
            'ALASAN_PRODI',
            'HOBI',
            'CITA_CITA',
            'ORANG_DIHORMATI',
            'ORGANISASI_DIIKUTI',
        ];
    }

    public function storeDokumen(Pendaftaran $pendaftaran, array $dokumens, Request $request): void
    {
        $newPaths = [];

        try {
            foreach ($dokumens as $index => $dokumen) {
                $file = $request->file("dokumen.$index.FILE_DOKUMEN");

                if (! $file instanceof UploadedFile) {
                    continue;
                }

                $path = $this->saveEncryptedDocument($file, $pendaftaran);
                $newPaths[] = $path;

                DokumenCalonSiswa::create([
                    'ID_PENDAFTARAN' => $pendaftaran->ID_PENDAFTARAN,
                    'NAMA_DOKUMEN' => $dokumen['NAMA_DOKUMEN'],
                    'JENIS_DOKUMEN' => $dokumen['JENIS_DOKUMEN'],
                    'LINK_DOKUMEN_CALON' => $path,
                    'STATUS_VERIF_DOKUMEN' => 'MENUNGGU_VERIFIKASI',
                ]);
            }
        } catch (\Throwable $exception) {
            foreach ($newPaths as $newPath) {
                $this->fileUploadService->delete($newPath, 'local');
            }

            throw $exception;
        }

        DB::afterRollBack(function () use ($newPaths): void {
            foreach ($newPaths as $newPath) {
                $this->fileUploadService->delete($newPath, 'local');
            }
        });
    }

    public function replaceDokumen(Pendaftaran $pendaftaran, array $dokumens, Request $request): void
    {
        $dokumenPayloads = [];
        $newPaths = [];
        $oldPaths = $pendaftaran->dokumenCalonSiswas()
            ->pluck('LINK_DOKUMEN_CALON')
            ->filter()
            ->values();
        $existingStatuses = $pendaftaran->dokumenCalonSiswas()
            ->pluck('STATUS_VERIF_DOKUMEN', 'LINK_DOKUMEN_CALON');

        try {
            foreach ($dokumens as $index => $dokumen) {
                $file = $request->file("dokumen.$index.FILE_DOKUMEN");
                $existingPath = $dokumen['LINK_DOKUMEN_CALON_EXISTING'] ?? null;
                $statusVerifikasi = 'MENUNGGU_VERIFIKASI';
                $hasAnyValue = filled($dokumen['NAMA_DOKUMEN'] ?? null)
                    || filled($dokumen['JENIS_DOKUMEN'] ?? null)
                    || filled($existingPath)
                    || $file !== null;

                if (! $hasAnyValue) {
                    continue;
                }

                if ($file instanceof UploadedFile) {
                    $linkDokumen = $this->saveEncryptedDocument($file, $pendaftaran);
                    $newPaths[] = $linkDokumen;
                } else {
                    $linkDokumen = $existingPath;
                    $statusVerifikasi = $existingStatuses->get($existingPath, $statusVerifikasi);
                }

                $dokumenPayloads[] = [
                    'ID_PENDAFTARAN' => $pendaftaran->ID_PENDAFTARAN,
                    'NAMA_DOKUMEN' => $dokumen['NAMA_DOKUMEN'],
                    'JENIS_DOKUMEN' => $dokumen['JENIS_DOKUMEN'],
                    'LINK_DOKUMEN_CALON' => $linkDokumen,
                    'STATUS_VERIF_DOKUMEN' => $statusVerifikasi,
                ];
            }

            if (count($dokumenPayloads) === 0) {
                return;
            }

            DokumenCalonSiswa::query()
                ->where('ID_PENDAFTARAN', $pendaftaran->ID_PENDAFTARAN)
                ->delete();

            foreach ($dokumenPayloads as $dokumenPayload) {
                DokumenCalonSiswa::create($dokumenPayload);
            }
        } catch (\Throwable $exception) {
            foreach ($newPaths as $newPath) {
                $this->fileUploadService->delete($newPath, 'local');
            }

            throw $exception;
        }

        DB::afterRollBack(function () use ($newPaths): void {
            foreach ($newPaths as $newPath) {
                $this->fileUploadService->delete($newPath, 'local');
            }
        });

        $retainedPaths = collect($dokumenPayloads)
            ->pluck('LINK_DOKUMEN_CALON')
            ->filter();
        $obsoletePaths = $oldPaths
            ->diff($retainedPaths)
            ->values()
            ->all();

        DB::afterCommit(function () use ($obsoletePaths): void {
            foreach ($obsoletePaths as $obsoletePath) {
                $stillUsed = DokumenCalonSiswa::query()
                    ->where('LINK_DOKUMEN_CALON', $obsoletePath)
                    ->exists();

                if (! $stillUsed) {
                    $this->fileUploadService->delete($obsoletePath, 'local');
                }
            }
        });
    }

    public function deletePaymentFileAfterCommit(?string $path): void
    {
        if (! filled($path)) {
            return;
        }

        DB::afterCommit(function () use ($path): void {
            $stillUsed = Pendaftaran::query()
                ->where('BUKTI_BAYAR', $path)
                ->exists();

            if (! $stillUsed) {
                Storage::disk('local')->delete($path);
            }
        });
    }

    public function replacePrestasi(CalonSiswa $calonSiswa, array $prestasis): void
    {
        PrestasiCalonSiswa::query()
            ->where('KODE_CALON', $calonSiswa->KODE_CALON)
            ->delete();

        foreach ($prestasis as $prestasi) {
            if (! filled($prestasi['JENIS_PRESTASI'] ?? null) && ! filled($prestasi['NAMA_PRESTASI'] ?? null)) {
                continue;
            }

            PrestasiCalonSiswa::create([
                'KODE_CALON' => $calonSiswa->KODE_CALON,
                'JENIS_PRESTASI' => $prestasi['JENIS_PRESTASI'],
                'NAMA_PRESTASI' => $prestasi['NAMA_PRESTASI'],
            ]);
        }
    }

    public function generateNoPendaftaran(Pendaftaran $pendaftaran): string
    {
        $pendaftaran->loadMissing('calonSiswa');

        $nisnCalon = $pendaftaran->calonSiswa?->NISN_CALON;

        if (! filled($nisnCalon)) {
            throw ValidationException::withMessages([
                'NISN_CALON' => ['NISN calon siswa belum diisi'],
            ]);
        }

        $isUsed = Pendaftaran::query()
            ->where('NO_PENDAFTARAN', $nisnCalon)
            ->where('ID_PENDAFTARAN', '!=', $pendaftaran->ID_PENDAFTARAN)
            ->exists();

        if ($isUsed) {
            throw ValidationException::withMessages([
                'NISN_CALON' => ['NISN calon siswa sudah digunakan sebagai nomor pendaftaran'],
            ]);
        }

        return $nisnCalon;
    }

    private function saveEncryptedDocument(UploadedFile $file, Pendaftaran $pendaftaran): string
    {
        $directory = 'dokumen_calon_siswa/calon-siswa-'.$pendaftaran->KODE_CALON;

        return $this->fileUploadService->saveEncrypted(
            $file,
            $directory,
            Str::random(40).'.enc',
            'local'
        );
    }
}
