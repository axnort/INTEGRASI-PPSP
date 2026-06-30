<?php

namespace App\Http\Controllers\perpustakaan;

use App\Http\Controllers\Controller;
use App\Exports\MstKoleksiBukuExport;
use App\Imports\MstKoleksiBukuImport;
use App\Http\Requests\perpustakaan\IndexKoleksiBukuRequest;
use App\Http\Requests\perpustakaan\ImportKoleksiBukuRequest;
use App\Http\Requests\perpustakaan\StoreKoleksiBukuRequest;
use App\Http\Requests\perpustakaan\UpdateKoleksiBukuRequest;
use App\Http\Resources\perpustakaan\MstKoleksiBukuCollection;
use App\Http\Resources\perpustakaan\MstKoleksiBukuResource;
use App\Models\CpKoleksi;
use App\Models\Karyawan;
use App\Models\MstKoleksiBuku;
use App\Models\RefKoleksi;
use App\Models\Relasi1116;
use App\Models\TrBooking;
use App\Models\TrPeminjaman;
use App\Models\TrPemusnahanBuku;
use App\Responses\ApiResponse;
use App\Support\PerpustakaanReportSigner;
use App\Support\SimpleXlsxReader;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Maatwebsite\Excel\Facades\Excel;
use Picqer\Barcode\BarcodeGeneratorSVG;

class MstKoleksiBukuController extends Controller
{
    public function index(IndexKoleksiBukuRequest $request): JsonResponse
    {
        $data = $request->validated();
        $query = $this->bookQuery()->orderByDesc('TGL_MASUK_KOLEKSI');

        if (! empty($data['search'])) {
            $search = trim($data['search']);

            $query->where(function (Builder $builder) use ($search) {
                $builder
                    ->where('ISBN', 'like', "%{$search}%")
                    ->orWhere('JUDUL_KOLEKSI', 'like', "%{$search}%")
                    ->orWhere('PENGARANG', 'like', "%{$search}%")
                    ->orWhere('PENERBIT', 'like', "%{$search}%")
                    ->orWhereHas('refKoleksis', function (Builder $categoryQuery) use ($search) {
                        $categoryQuery
                            ->where('NO_KATEGORI_BUKU', 'like', "%{$search}%")
                            ->orWhere('DESKRIPSI_KATEGORI', 'like', "%{$search}%");
                    });
            });
        }

        $filters = [
            'judul' => 'JUDUL_KOLEKSI',
            'isbn' => 'ISBN',
            'pengarang' => 'PENGARANG',
            'penerbit' => 'PENERBIT',
        ];

        foreach ($filters as $input => $column) {
            if (! empty($data[$input])) {
                $query->where($column, 'like', '%'.trim($data[$input]).'%');
            }
        }

        if (array_key_exists('is_delete', $data)) {
            $query->where('IS_DELETE', (int) $data['is_delete']);
        }

        $items = $query->get()->each(
            fn (MstKoleksiBuku $book) => $this->appendMetadata($book)
        );

        if ($items->isEmpty()) {
            return ApiResponse::success([], 'Data koleksi buku tidak ditemukan');
        }

        return ApiResponse::success(
            new MstKoleksiBukuCollection($items),
            'Data koleksi buku berhasil diambil'
        );
    }

    public function show(string $isbn): JsonResponse
    {
        $book = $this->findBook($isbn);

        if (! $book) {
            return ApiResponse::notFound('Data koleksi buku tidak ditemukan');
        }

        return ApiResponse::success(
            new MstKoleksiBukuResource($this->appendMetadata($book)),
            'Detail koleksi buku berhasil diambil'
        );
    }

    public function store(StoreKoleksiBukuRequest $request): JsonResponse
    {
        $data = $request->validated();
        $categoryIds = $data['ID_REF_KOLEKSI_LIST'];
        $jumlahEksemplar = (int) ($data['JUMLAH_EKSEMPLAR'] ?? 0);
        $isDelete = (bool) ($data['IS_DELETE'] ?? false);
        $coverPath = $this->storeCover($request->file('COVER_BUKU'));

        if ($coverPath !== null) {
            $data['LINK_COVER_BUKU'] = $coverPath;
        }

        try {
            $book = DB::transaction(function () use (
                $data,
                $categoryIds,
                $jumlahEksemplar,
                $isDelete
            ) {
                $book = MstKoleksiBuku::create($this->bookPayload($data));
                $book->refKoleksis()->sync($categoryIds);

                $nextCopyId = $this->nextCopyId();
                $copyStatus = $isDelete ? 'Tidak Tersedia' : 'Tersedia';

                for ($index = 0; $index < $jumlahEksemplar; $index++) {
                    CpKoleksi::create([
                        'ID_CP_KOLEKSI' => $nextCopyId + $index,
                        'ISBN' => $book->ISBN,
                        'ID_MST_LAPORAN' => null,
                        'STATUS_BUKU' => $copyStatus,
                    ]);
                }

                return $book;
            });
        } catch (\Throwable $exception) {
            $this->deleteStoredCover($coverPath);
            throw $exception;
        }

        $book = $this->findBook($book->ISBN);

        return ApiResponse::success(
            new MstKoleksiBukuResource($this->appendMetadata($book)),
            'Data koleksi buku berhasil disimpan',
            201
        );
    }

    public function update(
        UpdateKoleksiBukuRequest $request,
        string $isbn
    ): JsonResponse {
        $book = MstKoleksiBuku::where('ISBN', $isbn)->first();

        if (! $book) {
            return ApiResponse::notFound('Data koleksi buku tidak ditemukan');
        }

        $data = $request->validated();
        $categoryIds = $data['ID_REF_KOLEKSI_LIST'] ?? null;
        $previousIsDelete = (bool) $book->IS_DELETE;
        $nextIsDelete = array_key_exists('IS_DELETE', $data)
            ? (bool) $data['IS_DELETE']
            : $previousIsDelete;
        $oldCoverPath = $book->LINK_COVER_BUKU;
        $newCoverPath = null;

        if ($request->hasFile('COVER_BUKU')) {
            $newCoverPath = $this->storeCover($request->file('COVER_BUKU'));
            $data['LINK_COVER_BUKU'] = $newCoverPath;
        } elseif ($request->boolean('REMOVE_COVER_BUKU')) {
            $data['LINK_COVER_BUKU'] = null;
        }

        try {
            DB::transaction(function () use (
                $book,
                $data,
                $categoryIds,
                $previousIsDelete,
                $nextIsDelete
            ) {
                $book->update($this->bookPayload($data, false));

                if ($categoryIds !== null) {
                    $book->refKoleksis()->sync($categoryIds);
                }

                if ($previousIsDelete !== $nextIsDelete) {
                    $this->syncCopyAvailability($book->ISBN, $nextIsDelete);
                }

                $this->syncJumlahEksemplar($book);
            });
        } catch (\Throwable $exception) {
            $this->deleteStoredCover($newCoverPath);
            throw $exception;
        }

        if ($newCoverPath !== null || $request->boolean('REMOVE_COVER_BUKU')) {
            $this->deleteStoredCover($oldCoverPath);
        }

        $book = $this->findBook($isbn);

        return ApiResponse::success(
            new MstKoleksiBukuResource($this->appendMetadata($book)),
            'Data koleksi buku berhasil diperbarui'
        );
    }

    public function destroy(string $isbn): JsonResponse
    {
        $book = MstKoleksiBuku::with('cpKoleksi')->where('ISBN', $isbn)->first();

        if (! $book) {
            return ApiResponse::notFound('Data koleksi buku tidak ditemukan');
        }

        $copyIds = $book->cpKoleksi->pluck('ID_CP_KOLEKSI')->all();

        if ($this->hasTransactionHistory($copyIds)) {
            return ApiResponse::error(
                'Buku tidak dapat dihapus karena copy buku memiliki riwayat transaksi.',
                422
            );
        }

        $coverPath = $book->LINK_COVER_BUKU;

        DB::transaction(function () use ($book, $copyIds) {
            CpKoleksi::whereIn('ID_CP_KOLEKSI', $copyIds)->delete();
            Relasi1116::where('ISBN', $book->ISBN)->delete();
            $book->delete();
        });

        $this->deleteStoredCover($coverPath);

        return ApiResponse::success(null, 'Data koleksi buku berhasil dihapus');
    }

    public function exportExcel()
    {
        $filters = request()->only([
            'id_ref_koleksi',
            'judul',
            'pengarang',
            'is_delete',
            'tanggal_dari',
            'tanggal_sampai',
            'sort_by',
            'sort_direction',
        ]);

        return (new MstKoleksiBukuExport($filters))->download(
            resource_path('templates/template-import-master-buku.xlsx'),
            'master-buku-'.now()->format('Y-m-d').'.xlsx'
        );
    }

    public function exportPdf()
    {
        $filters = request()->only([
            'id_ref_koleksi',
            'judul',
            'pengarang',
            'is_delete',
            'tanggal_dari',
            'tanggal_sampai',
            'sort_by',
            'sort_direction',
        ]);

        $books = $this->exportBookQuery($filters)->get();
        $categoryNumbersByIsbn = $this->categoryNumbersByIsbn($books);

        $rows = $books->values()->map(function (MstKoleksiBuku $book, int $index) use ($categoryNumbersByIsbn) {
            $isbn = (string) ($book->ISBN ?? '');

            return [
                'no' => $index + 1,
                'no_kode' => $categoryNumbersByIsbn[$isbn] ?? '-',
                'judul' => $book->JUDUL_KOLEKSI ?? '-',
                'pengarang' => $book->PENGARANG ?? '-',
                'penerbit_tahun' => trim(implode(', ', array_filter([
                    $book->PENERBIT ?? null,
                    $book->TAHUN ?? null,
                ], fn ($value) => trim((string) $value) !== ''))) ?: '-',
                'tanggal_masuk' => $book->TGL_MASUK_KOLEKSI
                    ? Carbon::parse($book->TGL_MASUK_KOLEKSI)->translatedFormat('d M Y')
                    : '-',
                'jumlah_eksemplar' => (string) ($book->JUMLAH_EKSEMPLAR ?? '-'),
                'isbn' => $isbn !== '' ? $isbn : '-',
                'rak' => $book->NO_RAK_BUKU ?? '-',
                'keterangan' => $book->KETERANGAN_BUKU ?? '-',
            ];
        });

        $pdf = Pdf::loadView('exports.perpustakaan.koleksi_buku_pdf', [
            'rows' => $rows,
            'tanggalExport' => now()->translatedFormat('d F Y H:i'),
            'filters' => $filters,
        ])->setPaper('a4', 'landscape');

        return $pdf->download('master-buku-print-'.now()->format('Y-m-d').'.pdf');
    }

    public function barcodePdf(Request $request)
    {
        $data = $this->validateBarcodeRequest($request);
        $barcodeImages = collect($data['barcodes'] ?? [])
            ->mapWithKeys(fn ($image, $copyId) => [(string) $copyId => (string) $image])
            ->all();
        $sortBy = $data['sort_by'] ?? 'judul';
        $sortDirection = $data['sort_direction'] ?? 'asc';
        $copies = $this->getBarcodeCopies($data);
        $rows = $this->formatBarcodeRows($copies, $barcodeImages);

        $pdf = Pdf::loadView('exports.perpustakaan.barcode_buku', [
            'rows' => $rows,
            'tanggal' => Carbon::now()->translatedFormat('d F Y H:i'),
            'sortBy' => $sortBy,
            'sortDirection' => $sortDirection,
            'tanggalDari' => Carbon::parse($data['tanggal_dari'])->translatedFormat('d F Y'),
            'tanggalSampai' => Carbon::parse($data['tanggal_sampai'])->translatedFormat('d F Y'),
            'totalBuku' => $copies->pluck('ISBN')->filter()->unique()->count(),
            'totalBarcode' => $rows->count(),
        ])->setPaper('a4', 'landscape');

        return $pdf->download('barcode-buku-'.now()->format('Y-m-d').'.pdf');
    }

    public function barcodeData(Request $request): JsonResponse
    {
        $data = $this->validateBarcodeRequest($request);
        $copies = $this->getBarcodeCopies($data);
        $rows = $this->formatBarcodeRows($copies);

        return ApiResponse::success([
            'items' => $rows->map(fn (array $row) => [
                'copy_id' => $row['copy_id'],
                'barcode_value' => $row['barcode_value'],
                'judul' => $row['judul'],
                'isbn' => $row['isbn'],
                'rak' => $row['rak'],
                'status' => $row['status'],
            ])->values(),
            'total_buku' => $copies->pluck('ISBN')->filter()->unique()->count(),
            'total_barcode' => $rows->count(),
        ], 'Data barcode buku berhasil diambil.');
    }

    private function validateBarcodeRequest(Request $request): array
    {
        return $request->validate([
            'tanggal_dari' => ['required', 'date'],
            'tanggal_sampai' => ['required', 'date', 'after_or_equal:tanggal_dari'],
            'sort_by' => ['nullable', 'string', 'in:copy_id,isbn,judul,rak,status'],
            'sort_direction' => ['nullable', 'string', 'in:asc,desc'],
            'barcodes' => ['nullable', 'array'],
            'barcodes.*' => ['nullable', 'string'],
        ]);
    }

    private function getBarcodeCopies(array $data)
    {
        $sortBy = $data['sort_by'] ?? 'judul';
        $sortDirection = $data['sort_direction'] ?? 'asc';

        $query = CpKoleksi::query()
            ->with(['mstKoleksiBuku.refKoleksis'])
            ->whereHas('mstKoleksiBuku', function (Builder $bookQuery) use ($data) {
                $bookQuery
                    ->whereDate('TGL_MASUK_KOLEKSI', '>=', $data['tanggal_dari'])
                    ->whereDate('TGL_MASUK_KOLEKSI', '<=', $data['tanggal_sampai']);
            });

        match ($sortBy) {
            'copy_id' => $query->orderBy('ID_CP_KOLEKSI', $sortDirection),
            'isbn' => $query->orderBy('ISBN', $sortDirection)->orderBy('ID_CP_KOLEKSI'),
            'rak' => $query
                ->join('mst_koleksi_buku as sort_books', 'sort_books.ISBN', '=', 'cp_koleksi.ISBN')
                ->select('cp_koleksi.*')
                ->orderBy('sort_books.NO_RAK_BUKU', $sortDirection)
                ->orderBy('cp_koleksi.ID_CP_KOLEKSI'),
            'status' => $query->orderBy('STATUS_BUKU', $sortDirection)->orderBy('ID_CP_KOLEKSI'),
            default => $query
                ->join('mst_koleksi_buku as sort_books', 'sort_books.ISBN', '=', 'cp_koleksi.ISBN')
                ->select('cp_koleksi.*')
                ->orderBy('sort_books.JUDUL_KOLEKSI', $sortDirection)
                ->orderBy('cp_koleksi.ID_CP_KOLEKSI'),
        };

        return $query->get();
    }

    private function formatBarcodeRows($copies, array $barcodeImages = [])
    {
        return $copies->map(function (CpKoleksi $copy) use ($barcodeImages) {
            $book = $copy->mstKoleksiBuku;
            $copyId = (string) $copy->ID_CP_KOLEKSI;

            return [
                'barcode_value' => $copyId,
                'copy_id' => $copyId,
                'barcode_svg' => $barcodeImages[$copyId] ?? $this->code128DataUri($copyId),
                'barcode_svg_raw' => $this->code128Svg($copyId),
                'judul' => $book?->JUDUL_KOLEKSI ?? '-',
                'isbn' => $copy->ISBN ?? '-',
                'rak' => $book?->NO_RAK_BUKU ?? '-',
                'status' => $copy->STATUS_BUKU ?? '-',
                'kategori' => $book?->refKoleksis?->pluck('DESKRIPSI_KATEGORI')->filter()->implode(', ') ?: '-',
            ];
        });
    }

    public function downloadImportTemplate()
    {
        return response()->download(
            resource_path('templates/template-import-master-buku.xlsx'),
            'template-import-master-buku.xlsx',
            [
                'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
                'Pragma' => 'no-cache',
            ]
        );
    }

    public function importExcel(ImportKoleksiBukuRequest $request): JsonResponse
    {
        try {
            $import = new MstKoleksiBukuImport();
            $file = $request->file('file');
            $extension = strtolower((string) $file->getClientOriginalExtension());

            if ($extension === 'csv') {
                $import->collection(collect($this->readCsvImportRows($file->getRealPath())));
            } elseif ($extension === 'xlsx' && ! class_exists(\ZipArchive::class)) {
                $import->collection(collect(SimpleXlsxReader::rows($file->getRealPath())));
            } elseif ($extension === 'xls' && $this->isHtmlSpreadsheet($file->getRealPath())) {
                $import->collection(collect($this->readHtmlSpreadsheetRows($file->getRealPath())));
            } else {
                Excel::import($import, $file);
            }

            return ApiResponse::success([
                'imported_count' => $import->getImportedCount(),
            ], 'Import master buku berhasil diproses.');
        } catch (ValidationException $exception) {
            throw $exception;
        } catch (\Throwable $exception) {
            if (str_contains($exception->getMessage(), 'ZipArchive')) {
                return ApiResponse::error(
                    'Import XLS membutuhkan PHP extension ZIP di server. Untuk tanpa ZipArchive, gunakan file XLSX template terbaru atau simpan sebagai CSV lalu import ulang.',
                    422,
                    ['error' => $exception->getMessage()]
                );
            }

            return ApiResponse::error('Import master buku gagal diproses.', 500, [
                'error' => $exception->getMessage(),
            ]);
        }
    }

    public function laporanInventarisasiBukuPdf(Request $request)
    {
        $bulan = (int) $request->query('bulan', Carbon::now()->month);
        $tahun = (int) $request->query('tahun', Carbon::now()->year);
        $startMonth = (int) (floor(($bulan - 1) / 2) * 2 + 1);
        $endMonth = $startMonth + 1;
        $startDate = Carbon::create($tahun, $startMonth, 1)->startOfMonth();
        $endDate = Carbon::create($tahun, $endMonth, 1)->endOfMonth();
        $startYear = ($tahun % 2 !== 0) ? $tahun : $tahun - 1;
        $tahunAjaran = $startYear.'/'.($startYear + 1);

        Carbon::setLocale('id');

        $periodeTeks = $startDate->translatedFormat('F').' - '.$endDate->translatedFormat('F').' '.$tahun;
        $data = MstKoleksiBuku::with('refKoleksis')
            ->where('IS_DELETE', false)
            ->whereBetween('TGL_MASUK_KOLEKSI', [
                $startDate->toDateString(),
                $endDate->toDateString(),
            ])
            ->orderBy('TGL_MASUK_KOLEKSI', 'asc')
            ->get();
        $kepalaSekolah = PerpustakaanReportSigner::kepalaSekolah();
        $kepalaPerpustakaan = PerpustakaanReportSigner::kepalaPerpustakaan();

        $pdf = Pdf::loadView('exports.perpustakaan.inventarisasi_buku', [
            'data' => $data,
            'tahunAjaran' => $tahunAjaran,
            'periodeTeks' => $periodeTeks,
            'tanggal' => Carbon::now()->translatedFormat('d F Y'),
            'kepalaSekolah' => $kepalaSekolah,
            'kepalaPerpustakaan' => $kepalaPerpustakaan,
        ])->setPaper('a4', 'portrait');

        return $pdf->download('laporan-inventarisasi-buku-'.str_replace(' ', '-', $periodeTeks).'.pdf');
    }

    private function getKaryawanByJabatan(array $jabatanKeywords): ?Karyawan
    {
        return Karyawan::query()
            ->where('IS_DELETE', false)
            ->where(function (Builder $query) use ($jabatanKeywords) {
                foreach ($jabatanKeywords as $keyword) {
                    $query->orWhere('JABATAN_FUNGSIONAL', 'like', '%'.$keyword.'%');
                }
            })
            ->orderBy('NIP_KARYAWAN')
            ->first();
    }

    private function formatPenandatangan(?Karyawan $karyawan, string $fallbackNama = '-'): array
    {
        $nama = trim((string) (
            $karyawan?->NAMA_LENGKAP_GELAR
            ?: $karyawan?->NAMA_KARYAWAN
            ?: $fallbackNama
        ));
        $niy = trim((string) ($karyawan?->NIP_KARYAWAN ?? '-'));

        return [
            'nama' => $nama !== '' ? $nama : '-',
            'niy' => $niy !== '' ? $niy : '-',
        ];
    }

    private function bookQuery(): Builder
    {
        return MstKoleksiBuku::query()
            ->with(['refKoleksis', 'cpKoleksi'])
            ->withCount([
                'cpKoleksi as total_copy_count',
                'cpKoleksi as available_copy_count' => function (Builder $query) {
                    $query->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', ['tersedia']);
                },
            ])
            ->withMax('cpKoleksi as latest_copy_id', 'ID_CP_KOLEKSI');
    }

    private function findBook(string $isbn): ?MstKoleksiBuku
    {
        return $this->bookQuery()
            ->where('ISBN', $isbn)
            ->first();
    }

    private function appendMetadata(MstKoleksiBuku $book): MstKoleksiBuku
    {
        $availableCopyCount = $book->IS_DELETE
            ? 0
            : (int) ($book->available_copy_count ?? 0);

        $book->setAttribute('available_copy_count', $availableCopyCount);
        $book->setAttribute('is_available', $availableCopyCount > 0);
        $book->setAttribute(
            'LINK_COVER_BUKU',
            $this->normalizeCoverUrl($book->LINK_COVER_BUKU)
        );

        return $book;
    }

    private function bookPayload(array $data, bool $includeIsbn = true): array
    {
        unset(
            $data['ID_REF_KOLEKSI'],
            $data['ID_REF_KOLEKSI_LIST'],
            $data['COVER_BUKU'],
            $data['REMOVE_COVER_BUKU']
        );

        if (! $includeIsbn) {
            unset($data['ISBN']);
        }

        // Copy rows are the source of truth for the current stock total.
        if (! $includeIsbn) {
            unset($data['JUMLAH_EKSEMPLAR']);
        }

        return $data;
    }

    private function nextCopyId(): int
    {
        $currentId = CpKoleksi::query()
            ->orderByDesc('ID_CP_KOLEKSI')
            ->lockForUpdate()
            ->value('ID_CP_KOLEKSI');

        return ((int) $currentId) + 1;
    }

    private function syncCopyAvailability(string $isbn, bool $isInactive): void
    {
        $fromStatus = $isInactive ? 'tersedia' : 'tidak tersedia';
        $toStatus = $isInactive ? 'Tidak Tersedia' : 'Tersedia';

        CpKoleksi::where('ISBN', $isbn)
            ->whereRaw('LOWER(TRIM(STATUS_BUKU)) = ?', [$fromStatus])
            ->update(['STATUS_BUKU' => $toStatus]);
    }

    private function syncJumlahEksemplar(MstKoleksiBuku $book): void
    {
        $book->update([
            'JUMLAH_EKSEMPLAR' => $book->cpKoleksi()
                ->whereRaw(
                    "LOWER(TRIM(COALESCE(STATUS_BUKU, ''))) NOT IN (?, ?, ?)",
                    ['hilang', 'rusak', 'dimusnahkan']
                )
                ->count(),
        ]);
    }

    private function readCsvImportRows(string $path): array
    {
        if (! is_file($path)) {
            throw ValidationException::withMessages([
                'file' => 'File CSV import tidak ditemukan.',
            ]);
        }

        $delimiter = $this->detectCsvDelimiter($path);
        $handle = fopen($path, 'r');

        if ($handle === false) {
            throw ValidationException::withMessages([
                'file' => 'File CSV import tidak dapat dibaca.',
            ]);
        }

        $rows = [];

        while (($row = fgetcsv($handle, 0, $delimiter)) !== false) {
            if ($row === [null] || $row === false) {
                continue;
            }

            if ($rows === [] && isset($row[0])) {
                $row[0] = preg_replace('/^\xEF\xBB\xBF/', '', (string) $row[0]);
            }

            $rows[] = $row;
        }

        fclose($handle);

        if ($rows === []) {
            throw ValidationException::withMessages([
                'file' => 'File CSV tidak berisi data buku untuk diimport.',
            ]);
        }

        return $rows;
    }

    private function detectCsvDelimiter(string $path): string
    {
        $handle = fopen($path, 'r');

        if ($handle === false) {
            throw ValidationException::withMessages([
                'file' => 'File CSV import tidak dapat dibaca.',
            ]);
        }

        $line = (string) fgets($handle);
        fclose($handle);

        $delimiters = [',' => substr_count($line, ','), ';' => substr_count($line, ';'), "\t" => substr_count($line, "\t")];

        arsort($delimiters);

        return (string) array_key_first($delimiters);
    }

    private function isHtmlSpreadsheet(string $path): bool
    {
        if (! is_file($path)) {
            return false;
        }

        $contents = file_get_contents($path, false, null, 0, 1024);

        return is_string($contents) && preg_match('/<(html|table|!doctype)\b/i', $contents) === 1;
    }

    private function readHtmlSpreadsheetRows(string $path): array
    {
        $html = is_file($path) ? file_get_contents($path) : false;

        if (! is_string($html) || trim($html) === '') {
            throw ValidationException::withMessages([
                'file' => 'File template import tidak dapat dibaca.',
            ]);
        }

        preg_match_all('/<tr\b[^>]*>(.*?)<\/tr>/is', $html, $rowMatches);
        $rows = [];

        foreach ($rowMatches[1] ?? [] as $rowHtml) {
            preg_match_all('/<t[dh]\b[^>]*>(.*?)<\/t[dh]>/is', $rowHtml, $cellMatches);

            $row = collect($cellMatches[1] ?? [])
                ->map(fn ($cellHtml) => trim(html_entity_decode(strip_tags($cellHtml), ENT_QUOTES | ENT_HTML5, 'UTF-8')))
                ->all();

            if ($row !== [] && collect($row)->contains(fn ($value) => trim((string) $value) !== '')) {
                $rows[] = $row;
            }
        }

        if ($rows === []) {
            throw ValidationException::withMessages([
                'file' => 'File template import tidak berisi data buku.',
            ]);
        }

        return $rows;
    }

    private function storeCover(?UploadedFile $cover): ?string
    {
        if (! $cover) {
            return null;
        }

        return $cover->store('book-covers', 'public');
    }

    private function deleteStoredCover(?string $coverPath): void
    {
        $relativePath = $this->coverStoragePath($coverPath);

        if ($relativePath !== null) {
            Storage::disk('public')->delete($relativePath);
        }
    }

    private function coverStoragePath(?string $coverPath): ?string
    {
        $coverPath = trim((string) $coverPath);

        if ($coverPath === '') {
            return null;
        }

        $path = (string) (parse_url($coverPath, PHP_URL_PATH) ?: $coverPath);
        $storagePosition = strpos($path, '/storage/');

        if ($storagePosition !== false) {
            return ltrim(substr($path, $storagePosition + strlen('/storage/')), '/');
        }

        return str_starts_with($path, 'book-covers/')
            ? $path
            : null;
    }

    private function normalizeCoverUrl(?string $coverPath): ?string
    {
        $coverPath = trim((string) $coverPath);

        if ($coverPath === '') {
            return null;
        }

        if (str_starts_with($coverPath, 'data:')) {
            return $coverPath;
        }

        $requestBaseUrl = request()
            ? rtrim(request()->getSchemeAndHttpHost(), '/')
            : '';

        if (preg_match('#^(https?:)?//#i', $coverPath)) {
            $path = (string) (parse_url($coverPath, PHP_URL_PATH) ?: '');
            $query = (string) (parse_url($coverPath, PHP_URL_QUERY) ?: '');
            $host = strtolower((string) (parse_url($coverPath, PHP_URL_HOST) ?: ''));
            $configuredHost = strtolower((string) (parse_url((string) config('app.url'), PHP_URL_HOST) ?: ''));
            $knownLocalHosts = array_values(array_unique(array_filter([
                'localhost',
                '127.0.0.1',
                $configuredHost,
            ])));

            if ($requestBaseUrl === '' || $path === '' || ! in_array($host, $knownLocalHosts, true)) {
                return $coverPath;
            }

            $normalizedPath = str_starts_with($path, '/') ? $path : '/'.$path;

            if ($query !== '') {
                $normalizedPath .= '?'.$query;
            }

            return $requestBaseUrl.$normalizedPath;
        }

        $relativePath = $this->coverStoragePath($coverPath) ?? ltrim($coverPath, '/');

        $storagePath = '/storage/'.ltrim($relativePath, '/');

        return $requestBaseUrl !== '' ? $requestBaseUrl.$storagePath : $storagePath;
    }

    private function hasTransactionHistory(array $copyIds): bool
    {
        if ($copyIds === []) {
            return false;
        }

        return TrPeminjaman::whereIn('ID_CP_KOLEKSI', $copyIds)->exists()
            || TrBooking::whereIn('ID_CP_KOLEKSI', $copyIds)->exists()
            || TrPemusnahanBuku::whereIn('ID_CP_KOLEKSI', $copyIds)->exists();
    }

    private function exportBookQuery(array $filters): Builder
    {
        $sortBy = $filters['sort_by'] ?? 'ISBN';
        $sortDirection = strtolower((string) ($filters['sort_direction'] ?? 'asc')) === 'desc' ? 'desc' : 'asc';
        $allowedSorts = [
            'ISBN',
            'JUDUL_KOLEKSI',
            'PENGARANG',
            'PENERBIT',
            'TAHUN',
            'TGL_MASUK_KOLEKSI',
            'JUMLAH_EKSEMPLAR',
            'NO_RAK_BUKU',
            'IS_DELETE',
        ];

        $query = MstKoleksiBuku::query();

        if (! empty($filters['judul'])) {
            $query->where('JUDUL_KOLEKSI', 'like', '%'.$filters['judul'].'%');
        }

        if (! empty($filters['pengarang'])) {
            $query->where('PENGARANG', 'like', '%'.$filters['pengarang'].'%');
        }

        if (($filters['is_delete'] ?? '') !== '') {
            $query->where('IS_DELETE', (int) $filters['is_delete']);
        }

        if (! empty($filters['tanggal_dari'])) {
            $query->whereDate('TGL_MASUK_KOLEKSI', '>=', $filters['tanggal_dari']);
        }

        if (! empty($filters['tanggal_sampai'])) {
            $query->whereDate('TGL_MASUK_KOLEKSI', '<=', $filters['tanggal_sampai']);
        }

        if (! empty($filters['id_ref_koleksi'])) {
            $matchedIsbns = DB::table('relation_1116')
                ->where('ID_REF_KOLEKSI', $filters['id_ref_koleksi'])
                ->pluck('ISBN');

            $matchedIsbns->isEmpty()
                ? $query->whereRaw('1 = 0')
                : $query->whereIn('ISBN', $matchedIsbns);
        }

        $query->orderBy(in_array($sortBy, $allowedSorts, true) ? $sortBy : 'ISBN', $sortDirection);

        if ($sortBy !== 'ISBN') {
            $query->orderBy('ISBN', 'asc');
        }

        return $query;
    }

    private function categoryNumbersByIsbn($books): array
    {
        $isbns = collect($books)
            ->pluck('ISBN')
            ->filter(fn ($isbn) => trim((string) $isbn) !== '')
            ->map(fn ($isbn) => (string) $isbn)
            ->unique()
            ->values();

        if ($isbns->isEmpty()) {
            return [];
        }

        $pivotRows = DB::table('relation_1116')
            ->whereIn('ISBN', $isbns)
            ->select('ISBN', 'ID_REF_KOLEKSI')
            ->get();
        $categoryIds = $pivotRows->pluck('ID_REF_KOLEKSI')
            ->filter(fn ($id) => $id !== null && $id !== '')
            ->unique()
            ->values();
        $categoryNumbersById = $categoryIds->isEmpty()
            ? collect()
            : RefKoleksi::query()
                ->whereIn('ID_REF_KOLEKSI', $categoryIds)
                ->pluck('NO_KATEGORI_BUKU', 'ID_REF_KOLEKSI');
        $numbersByIsbn = [];

        foreach ($pivotRows as $row) {
            $isbn = (string) ($row->ISBN ?? '');
            $categoryNumber = trim((string) ($categoryNumbersById[$row->ID_REF_KOLEKSI] ?? ''));

            if ($isbn === '' || $categoryNumber === '') {
                continue;
            }

            $numbersByIsbn[$isbn] ??= [];
            $numbersByIsbn[$isbn][] = $categoryNumber;
        }

        return collect($numbersByIsbn)
            ->map(fn (array $numbers) => implode(', ', array_values(array_unique($numbers))))
            ->all();
    }

    private function downloadMasterBookExcelHtml(array $filters)
    {
        $books = $this->exportBookQuery($filters)->get();
        $categoryNumbersByIsbn = $this->categoryNumbersByIsbn($books);
        $downloadName = 'master-buku-'.now()->format('Y-m-d').'.xls';

        $headers = [
            'No',
            'No. Kategori',
            'Pengarang',
            'Judul Buku',
            'Penerbit, Tahun',
            'Tanggal Masuk',
            'Jumlah Eksemplar',
            'Jumlah Halaman',
            'Ukuran Buku',
            'Bibliografi',
            'Indeks',
            'ISBN',
            'No. Rak',
            'Keterangan',
        ];

        $rows = $books->values()->map(function (MstKoleksiBuku $book, int $index) use ($categoryNumbersByIsbn) {
            $isbn = (string) ($book->ISBN ?? '');

            return [
                $index + 1,
                $categoryNumbersByIsbn[$isbn] ?? '',
                $book->PENGARANG ?? '',
                $book->JUDUL_KOLEKSI ?? '',
                trim(implode(', ', array_filter([
                    $book->PENERBIT ?? null,
                    $book->TAHUN ?? null,
                ], fn ($value) => trim((string) $value) !== ''))),
                $book->TGL_MASUK_KOLEKSI
                    ? Carbon::parse($book->TGL_MASUK_KOLEKSI)->format('Y-m-d')
                    : '',
                $book->JUMLAH_EKSEMPLAR ?? '',
                $book->JUMLAH_HALAMAN ?? '',
                $book->UKURAN_BUKU ?? '',
                $book->BIBLIOGRAFI ?? '',
                $book->INDEKS_AWAL_AKHIR ?? '',
                $isbn,
                $book->NO_RAK_BUKU ?? '',
                $book->KETERANGAN_BUKU ?? '',
            ];
        });

        $html = view('exports.perpustakaan.master_buku_excel', [
            'headers' => $headers,
            'rows' => $rows,
            'tanggalExport' => now()->translatedFormat('d F Y H:i'),
        ])->render();

        return response($html, 200, [
            'Content-Type' => 'application/vnd.ms-excel; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="'.$downloadName.'"',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma' => 'no-cache',
        ]);
    }

    private function code128DataUri(string $value): string
    {
        $svg = $this->code128Svg($value);

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }

    private function code128Svg(string $value): string
    {
        $svg = (new BarcodeGeneratorSVG)->getBarcode(
            $value,
            BarcodeGeneratorSVG::TYPE_CODE_128_B,
            2,
            62,
            '#111827'
        );

        return $this->addSvgQuietZone($svg, 18);
    }

    private function addSvgQuietZone(string $svg, int $quietZone): string
    {
        $svg = preg_replace_callback('/<svg([^>]*)width="([\d.]+)" height="([\d.]+)" viewBox="0 0 ([\d.]+) ([\d.]+)"([^>]*)>/', function (array $matches) use ($quietZone) {
            $width = (float) $matches[2] + ($quietZone * 2);
            $viewBoxWidth = (float) $matches[4] + ($quietZone * 2);

            return '<svg'.$matches[1].'width="'.$width.'" height="'.$matches[3].'" viewBox="0 0 '.$viewBoxWidth.' '.$matches[5].'"'.$matches[6].'>';
        }, $svg, 1) ?? $svg;

        return preg_replace('/<g id="bars"/', '<rect x="0" y="0" width="100%" height="100%" fill="#fff" /><g id="bars" transform="translate('.$quietZone.' 0)"', $svg, 1) ?? $svg;
    }
}
