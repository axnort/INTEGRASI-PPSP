<?php

namespace App\Imports;

use App\Models\CpKoleksi;
use App\Models\MstKoleksiBuku;
use App\Models\RefKoleksi;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Maatwebsite\Excel\Concerns\SkipsEmptyRows;
use Maatwebsite\Excel\Concerns\ToCollection;
use Maatwebsite\Excel\Concerns\WithMultipleSheets;
use Maatwebsite\Excel\Concerns\WithStartRow;
use PhpOffice\PhpSpreadsheet\Shared\Date as ExcelDate;

class MstKoleksiBukuImport implements ToCollection, WithStartRow, SkipsEmptyRows, WithMultipleSheets
{
    protected int $importedCount = 0;

    public function sheets(): array
    {
        return [0 => $this];
    }

    public function startRow(): int
    {
        return 3;
    }

    public function collection(Collection $rows): void
    {
        if ($rows->isEmpty()) {
            throw ValidationException::withMessages([
                'file' => 'File Excel tidak berisi data buku untuk diimport.',
            ]);
        }

        $seenIsbn = [];

        DB::transaction(function () use ($rows, &$seenIsbn) {
            $nextCopyId = $this->nextCopyId();

            foreach ($rows as $index => $row) {
                $rowNumber = $index + $this->startRow();

                if ($this->shouldSkipRow($row)) {
                    continue;
                }

                $payload = $this->normalizeRow($row);
                $isbn = $payload['ISBN'];

                if (isset($seenIsbn[$isbn])) {
                    throw ValidationException::withMessages([
                        'file' => "Baris {$rowNumber}: ISBN {$isbn} duplikat di file import.",
                    ]);
                }

                $validator = Validator::make(
                    $payload,
                    [
                        'ISBN' => ['required', 'string', 'max:25', Rule::unique('mst_koleksi_buku', 'ISBN')],
                        'NO_KATEGORI_BUKU' => ['required', 'string', 'max:255'],
                        'JUDUL_KOLEKSI' => ['required', 'string', 'max:255'],
                        'PENGARANG' => ['nullable', 'string', 'max:25'],
                        'PENERBIT' => ['nullable', 'string', 'max:25'],
                        'TAHUN' => ['nullable', 'digits:4'],
                        'TGL_MASUK_KOLEKSI' => ['nullable', 'date'],
                        'JUMLAH_EKSEMPLAR' => ['nullable', 'integer', 'min:0'],
                        'JUMLAH_HALAMAN' => ['nullable', 'integer', 'min:0'],
                        'UKURAN_BUKU' => ['nullable', 'string', 'max:25'],
                        'BIBLIOGRAFI' => ['nullable', 'string', 'max:255'],
                        'INDEKS_AWAL_AKHIR' => ['nullable', 'integer', 'min:0'],
                        'KETERANGAN_BUKU' => ['nullable', 'string', 'max:255'],
                        'NO_RAK_BUKU' => ['nullable', 'string', 'max:100'],
                        'IS_DELETE' => ['nullable', 'boolean'],
                    ],
                    $this->validationMessages(),
                    $this->validationAttributes()
                );

                if ($validator->fails()) {
                    throw ValidationException::withMessages([
                        'file' => "Baris {$rowNumber}: ".$validator->errors()->first(),
                    ]);
                }

                $categoryNumbers = $this->normalizeCategoryNumbers($payload['NO_KATEGORI_BUKU']);
                $refKoleksiRowsByNumber = RefKoleksi::whereIn('NO_KATEGORI_BUKU', $this->categoryLookupValues($categoryNumbers))
                    ->where('IS_DELETE', 0)
                    ->get()
                    ->keyBy(fn (RefKoleksi $category) => (string) $category->NO_KATEGORI_BUKU);
                $refKoleksiRows = collect();
                $missingCategoryNumbers = [];

                foreach ($categoryNumbers as $categoryNumber) {
                    $matchedCategory = $refKoleksiRowsByNumber->get($categoryNumber)
                        ?? $refKoleksiRowsByNumber->get($this->paddedCategoryNumber($categoryNumber));

                    if ($matchedCategory === null) {
                        $missingCategoryNumbers[] = $categoryNumber;
                        continue;
                    }

                    $refKoleksiRows->push($matchedCategory);
                }

                $refKoleksiRows = $refKoleksiRows
                    ->unique(fn (RefKoleksi $category) => $category->ID_REF_KOLEKSI)
                    ->values();

                if ($missingCategoryNumbers !== []) {
                    throw ValidationException::withMessages([
                        'file' => "Baris {$rowNumber}: No kategori buku ".implode(', ', $missingCategoryNumbers).' tidak ditemukan atau tidak aktif.',
                    ]);
                }

                unset($payload['NO_KATEGORI_BUKU']);
                $payload['IS_DELETE'] = (bool) ($payload['IS_DELETE'] ?? false);
                $jumlahEksemplar = (int) ($payload['JUMLAH_EKSEMPLAR'] ?? 0);

                $book = MstKoleksiBuku::create($payload);
                $book->refKoleksis()->sync($refKoleksiRows->pluck('ID_REF_KOLEKSI')->all());

                for ($copyIndex = 0; $copyIndex < $jumlahEksemplar; $copyIndex++) {
                    CpKoleksi::create([
                        'ID_CP_KOLEKSI' => $nextCopyId++,
                        'ISBN' => $book->ISBN,
                        'ID_MST_LAPORAN' => null,
                        'STATUS_BUKU' => $payload['IS_DELETE'] ? 'Tidak Tersedia' : 'Tersedia',
                    ]);
                }

                $seenIsbn[$isbn] = true;
                $this->importedCount++;
            }
        });
    }

    public function getImportedCount(): int
    {
        return $this->importedCount;
    }

    protected function validationMessages(): array
    {
        return [
            'required' => ':attribute wajib diisi.',
            'string' => ':attribute harus berupa teks.',
            'max' => ':attribute maksimal :max karakter.',
            'date' => ':attribute harus berupa tanggal yang valid. Gunakan format tanggal Excel atau yyyy-mm-dd.',
            'digits' => ':attribute harus berisi :digits digit angka.',
            'integer' => ':attribute harus berupa angka bulat.',
            'numeric' => ':attribute harus berupa angka.',
            'min' => ':attribute minimal :min.',
            'boolean' => ':attribute harus berisi Aktif/Tidak Aktif, 1/0, atau true/false.',
            'unique' => ':attribute sudah terdaftar.',
        ];
    }

    protected function validationAttributes(): array
    {
        return [
            'ISBN' => 'ISBN',
            'NO_KATEGORI_BUKU' => 'No. Kode',
            'JUDUL_KOLEKSI' => 'Judul buku',
            'PENGARANG' => 'Pengarang',
            'PENERBIT' => 'Penerbit',
            'TAHUN' => 'Tahun terbit',
            'TGL_MASUK_KOLEKSI' => 'Tanggal diterima',
            'JUMLAH_EKSEMPLAR' => 'Jumlah eksemplar',
            'JUMLAH_HALAMAN' => 'Jumlah halaman',
            'UKURAN_BUKU' => 'Tinggi/ukuran buku',
            'BIBLIOGRAFI' => 'Bibliografi',
            'INDEKS_AWAL_AKHIR' => 'Indeks awal/akhir',
            'KETERANGAN_BUKU' => 'Keterangan',
            'NO_RAK_BUKU' => 'No. rak buku',
            'IS_DELETE' => 'Status master',
        ];
    }

    protected function nextCopyId(): int
    {
        return ((int) CpKoleksi::query()
            ->orderByDesc('ID_CP_KOLEKSI')
            ->lockForUpdate()
            ->value('ID_CP_KOLEKSI')) + 1;
    }

    protected function normalizeRow($row): array
    {
        if ($this->usesReferenceTemplateLayout($row)) {
            return $this->normalizeReferenceTemplateRow($row);
        }

        return $this->normalizeLegacyTemplateRow($row);
    }

    protected function normalizeLegacyTemplateRow($row): array
    {
        return [
            'ISBN' => $this->normalizeString($this->getColumnValue($row, 0)),
            'NO_KATEGORI_BUKU' => $this->normalizeCategoryValue($this->getColumnValue($row, 1)),
            'JUDUL_KOLEKSI' => $this->normalizeString($this->getColumnValue($row, 2)),
            'PENGARANG' => $this->normalizeNullableString($this->getColumnValue($row, 3)),
            'PENERBIT' => $this->normalizeNullableString($this->getColumnValue($row, 4)),
            'TAHUN' => $this->normalizeNullableString($this->getColumnValue($row, 5)),
            'TGL_MASUK_KOLEKSI' => $this->normalizeDateValue($this->getColumnValue($row, 6)),
            'JUMLAH_EKSEMPLAR' => $this->normalizeInteger($this->getColumnValue($row, 7)),
            'JUMLAH_HALAMAN' => $this->normalizeNullableInteger($this->getColumnValue($row, 8)),
            'UKURAN_BUKU' => $this->normalizeNullableString($this->getColumnValue($row, 9)),
            'BIBLIOGRAFI' => $this->normalizeNullableString($this->getColumnValue($row, 10)),
            'INDEKS_AWAL_AKHIR' => $this->normalizeNullableInteger($this->getColumnValue($row, 11)),
            'KETERANGAN_BUKU' => $this->normalizeNullableString($this->getColumnValue($row, 12)),
            'NO_RAK_BUKU' => $this->normalizeNullableString($this->getColumnValue($row, 13)),
            'IS_DELETE' => $this->normalizeNullableBoolean($this->getColumnValue($row, 14)),
        ];
    }

    protected function normalizeReferenceTemplateRow($row): array
    {
        $publisherAndYear = $this->normalizePublisherAndYear($this->getColumnValue($row, 5));

        return [
            'ISBN' => $this->normalizeString($this->getColumnValue($row, 12)),
            'NO_KATEGORI_BUKU' => $this->normalizeCategoryValue($this->getColumnValue($row, 2)),
            'JUDUL_KOLEKSI' => $this->normalizeString($this->getColumnValue($row, 4)),
            'PENGARANG' => $this->normalizeNullableString($this->getColumnValue($row, 3)),
            'PENERBIT' => $publisherAndYear['publisher'],
            'TAHUN' => $publisherAndYear['year'],
            'TGL_MASUK_KOLEKSI' => $this->normalizeDateValue($this->getColumnValue($row, 6)),
            'JUMLAH_EKSEMPLAR' => $this->normalizeInteger($this->getColumnValue($row, 7)),
            'JUMLAH_HALAMAN' => $this->normalizePageCount($this->getColumnValue($row, 8)),
            'UKURAN_BUKU' => $this->normalizeNullableString($this->getColumnValue($row, 9)),
            'BIBLIOGRAFI' => $this->normalizeNullableString($this->getColumnValue($row, 10)),
            'INDEKS_AWAL_AKHIR' => $this->normalizeNullableInteger($this->getColumnValue($row, 11)),
            'KETERANGAN_BUKU' => $this->normalizeNullableString($this->getColumnValue($row, 14)),
            'NO_RAK_BUKU' => $this->normalizeNullableString($this->getColumnValue($row, 13)),
            'IS_DELETE' => false,
        ];
    }

    protected function getColumnValue($row, int $index)
    {
        return $row instanceof Collection ? $row->get($index) : ($row[$index] ?? null);
    }

    protected function shouldSkipRow($row): bool
    {
        return $this->looksLikeLegacyHeaderRow($row)
            || $this->looksLikeReferenceHeaderRow($row)
            || $this->looksLikeReferenceExampleRow($row);
    }

    protected function looksLikeLegacyHeaderRow($row): bool
    {
        return $this->normalizeComparableText($this->getColumnValue($row, 0)) === 'isbn'
            && $this->normalizeComparableText($this->getColumnValue($row, 1)) === 'no_kategori_buku';
    }

    protected function looksLikeReferenceHeaderRow($row): bool
    {
        return $this->normalizeComparableText($this->getColumnValue($row, 1)) === 'no. induk'
            && $this->normalizeComparableText($this->getColumnValue($row, 2)) === 'no. kode'
            && $this->normalizeComparableText($this->getColumnValue($row, 12)) === 'isbn';
    }

    protected function looksLikeReferenceExampleRow($row): bool
    {
        return str_contains($this->normalizeComparableText($this->getColumnValue($row, 1)), 'ini angka')
            && str_contains($this->normalizeComparableText($this->getColumnValue($row, 2)), 'isi no_kategori_buku');
    }

    protected function usesReferenceTemplateLayout($row): bool
    {
        return $this->normalizeString($this->getColumnValue($row, 0)) === ''
            && (
                $this->normalizeString($this->getColumnValue($row, 2)) !== ''
                || $this->normalizeString($this->getColumnValue($row, 12)) !== ''
            );
    }

    protected function normalizeString($value): string
    {
        return $this->stripExcelTextPrefix(
            trim(preg_replace('/^\xEF\xBB\xBF/', '', (string) ($value ?? '')) ?? '')
        );
    }

    protected function normalizeNullableString($value): ?string
    {
        $normalized = $this->stripExcelTextPrefix(trim((string) ($value ?? '')));

        return $normalized === '' ? null : $normalized;
    }

    protected function normalizeCategoryValue($value): ?string
    {
        $normalized = $this->stripExcelTextPrefix(trim((string) ($value ?? '')));

        return $normalized === '' ? null : $normalized;
    }

    protected function stripExcelTextPrefix(string $value): string
    {
        return str_starts_with($value, "'") ? substr($value, 1) : $value;
    }

    protected function normalizeCategoryNumbers(?string $value): array
    {
        return collect(preg_split('/[,.]/', (string) $value) ?: [])
            ->map(fn ($item) => trim($item))
            ->filter(fn ($item) => $item !== '')
            ->unique()
            ->values()
            ->all();
    }

    protected function categoryLookupValues(array $categoryNumbers): array
    {
        return collect($categoryNumbers)
            ->flatMap(fn (string $item) => [$item, $this->paddedCategoryNumber($item)])
            ->filter(fn ($item) => $item !== '')
            ->unique()
            ->values()
            ->all();
    }

    protected function paddedCategoryNumber(string $value): string
    {
        return ctype_digit($value) && strlen($value) < 3
            ? str_pad($value, 3, '0', STR_PAD_LEFT)
            : $value;
    }

    protected function normalizeInteger($value)
    {
        if ($value === null || $value === '') {
            return null;
        }

        return is_numeric($value) ? (int) $value : $value;
    }

    protected function normalizeNullableInteger($value)
    {
        return $this->normalizeInteger($value);
    }

    protected function normalizeNullableBoolean($value): ?bool
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_bool($value)) {
            return $value;
        }

        $normalized = strtolower(trim((string) $value));

        if (in_array($normalized, ['1', 'true', 'tidak aktif'], true)) {
            return true;
        }

        if (in_array($normalized, ['0', 'false', 'aktif'], true)) {
            return false;
        }

        return (bool) $value;
    }

    protected function normalizePublisherAndYear($value): array
    {
        $normalized = $this->normalizeNullableString($value);

        if ($normalized === null) {
            return ['publisher' => null, 'year' => null];
        }

        if (preg_match('/^(.*?)(?:[,\\s]+)?(\\d{4})$/u', $normalized, $matches)) {
            $publisher = trim(rtrim($matches[1], ', '));

            return [
                'publisher' => $publisher !== '' ? $publisher : null,
                'year' => $matches[2],
            ];
        }

        return ['publisher' => $normalized, 'year' => null];
    }

    protected function normalizePageCount($value)
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_numeric($value)) {
            return (int) $value;
        }

        preg_match_all('/\d+|[ivxlcdm]+/i', (string) $value, $matches);
        $tokens = $matches[0] ?? [];
        $total = 0;

        foreach ($tokens as $token) {
            if (is_numeric($token)) {
                $total += (int) $token;
            }
        }

        return $total > 0 ? $total : trim((string) $value);
    }

    protected function normalizeDateValue($value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_numeric($value)) {
            return ExcelDate::excelToDateTimeObject($value)->format('Y-m-d');
        }

        $timestamp = strtotime((string) $value);

        return $timestamp ? date('Y-m-d', $timestamp) : (string) $value;
    }

    protected function normalizeComparableText($value): string
    {
        return preg_replace('/\s+/u', ' ', strtolower(trim((string) ($value ?? '')))) ?? '';
    }
}
