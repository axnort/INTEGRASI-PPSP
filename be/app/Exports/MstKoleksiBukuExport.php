<?php

namespace App\Exports;

use App\Models\MstKoleksiBuku;
use App\Models\RefKoleksi;
use App\Support\SimpleXlsx;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Facades\DB;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\IOFactory;
use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Worksheet\Worksheet;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class MstKoleksiBukuExport
{
    protected ?EloquentCollection $books = null;

    protected ?array $categoryNumbersByIsbn = null;

    public function __construct(protected array $filters = [])
    {
    }

    public function download(string $templatePath, string $downloadName): BinaryFileResponse
    {
        $temporaryPath = tempnam(storage_path('app'), 'master-buku-export-');

        if ($temporaryPath === false) {
            throw new \RuntimeException('Gagal membuat file sementara untuk export buku.');
        }

        file_put_contents($temporaryPath, SimpleXlsx::create(
            $this->buildTemplateRows(),
            $this->templateColumnWidths()
        ));

        return response()->download($temporaryPath, $downloadName, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'Cache-Control' => 'no-store, no-cache, must-revalidate, max-age=0',
            'Pragma' => 'no-cache',
        ])->deleteFileAfterSend(true);
    }

    protected function buildSpreadsheet(string $templatePath): Spreadsheet
    {
        if (! is_file($templatePath)) {
            throw new \RuntimeException('Template export buku tidak ditemukan.');
        }

        $spreadsheet = IOFactory::load($templatePath);
        $sheet = $spreadsheet->getSheet(0);

        $this->fillSheet($sheet);
        $spreadsheet->setActiveSheetIndex(0);

        return $spreadsheet;
    }

    protected function fillSheet(Worksheet $sheet): void
    {
        $books = $this->getBooks();
        $startRow = 4;

        if ($books->count() > 1) {
            $sheet->insertNewRowBefore($startRow + 1, $books->count() - 1);
        }

        if ($books->isEmpty()) {
            foreach (range('B', 'O') as $column) {
                $sheet->setCellValueExplicit($column.$startRow, '', DataType::TYPE_STRING);
            }

            return;
        }

        foreach ($books as $index => $book) {
            $rowNumber = $startRow + $index;
            $values = $this->mapBookToTemplateValues($book, $index + 1);

            $sheet->setCellValueExplicit('A'.$rowNumber, '', DataType::TYPE_STRING);

            foreach ($values as $column => $value) {
                $sheet->setCellValueExplicit($column.$rowNumber, $value, DataType::TYPE_STRING);
            }
        }
    }

    /**
     * @return array<int, array<int, string>>
     */
    protected function buildTemplateRows(): array
    {
        $rows = [
            [''],
            [''],
            [
                '',
                'No. Induk',
                'No. Kode',
                "Pengarang, \nAlih Bahasa, \nPenerjamah",
                "Judul,\nJudul Asli",
                "Penerbit, \nKota, \nTahun Cet.",
                "Tanggal\nDiterima",
                'Jumlah Eksemplar',
                'Jumlah Halaman Romawi + Angka',
                'Tinggi / Ukuran cm',
                'Bibliografi',
                'Indeks Awal + Akhir',
                'ISBN',
                'No. Rak Buku',
                'Keterangan',
            ],
        ];

        $books = $this->getBooks();

        if ($books->isEmpty()) {
            $rows[] = array_fill(0, 15, '');
            return $rows;
        }

        foreach ($books as $index => $book) {
            $values = $this->mapBookToTemplateValues($book, $index + 1);
            $rows[] = [
                '',
                $values['B'],
                $values['C'],
                $values['D'],
                $values['E'],
                $values['F'],
                $values['G'],
                $values['H'],
                $values['I'],
                $values['J'],
                $values['K'],
                $values['L'],
                $values['M'],
                $values['N'],
                $values['O'],
            ];
        }

        return $rows;
    }

    /**
     * @return array<string, float|int>
     */
    protected function templateColumnWidths(): array
    {
        return [
            'A' => 4,
            'B' => 21.09,
            'C' => 28.63,
            'D' => 18,
            'E' => 22,
            'F' => 24,
            'G' => 14,
            'H' => 18,
            'I' => 24,
            'J' => 18,
            'K' => 16,
            'L' => 18,
            'M' => 18,
            'N' => 16,
            'O' => 18,
        ];
    }

    protected function mapBookToTemplateValues(MstKoleksiBuku $book, int $sequence): array
    {
        return [
            'B' => (string) $sequence,
            'C' => $this->getCategoryNumbersForBook($book),
            'D' => $this->stringValue($book->PENGARANG),
            'E' => $this->stringValue($book->JUDUL_KOLEKSI),
            'F' => $this->composePublisherColumn($book->PENERBIT, $book->TAHUN),
            'G' => $this->formatDate($book->TGL_MASUK_KOLEKSI),
            'H' => $this->stringValue($book->JUMLAH_EKSEMPLAR),
            'I' => $this->stringValue($book->JUMLAH_HALAMAN),
            'J' => $this->stringValue($book->UKURAN_BUKU),
            'K' => $this->stringValue($book->BIBLIOGRAFI),
            'L' => $this->stringValue($book->INDEKS_AWAL_AKHIR),
            'M' => $this->stringValue($book->ISBN),
            'N' => $this->stringValue($book->NO_RAK_BUKU),
            'O' => $this->stringValue($book->KETERANGAN_BUKU),
        ];
    }

    protected function getCategoryNumbersForBook(MstKoleksiBuku $book): string
    {
        $isbn = (string) ($book->ISBN ?? '');

        return $this->getCategoryNumbersByIsbn()[$isbn] ?? '';
    }

    protected function getCategoryNumbersByIsbn(): array
    {
        if (is_array($this->categoryNumbersByIsbn)) {
            return $this->categoryNumbersByIsbn;
        }

        $isbns = $this->getBooks()
            ->pluck('ISBN')
            ->filter(fn ($isbn) => trim((string) $isbn) !== '')
            ->map(fn ($isbn) => (string) $isbn)
            ->unique()
            ->values();

        if ($isbns->isEmpty()) {
            return $this->categoryNumbersByIsbn = [];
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

        return $this->categoryNumbersByIsbn = collect($numbersByIsbn)
            ->map(fn (array $numbers) => implode(', ', array_values(array_unique($numbers))))
            ->all();
    }

    protected function getBooks(): EloquentCollection
    {
        if ($this->books instanceof EloquentCollection) {
            return $this->books;
        }

        return $this->books = $this->filteredQuery()->get()->values();
    }

    protected function filteredQuery(): Builder
    {
        $sortBy = $this->filters['sort_by'] ?? 'ISBN';
        $sortDirection = strtolower((string) ($this->filters['sort_direction'] ?? 'asc')) === 'desc' ? 'desc' : 'asc';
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

        if (! empty($this->filters['judul'])) {
            $query->where('JUDUL_KOLEKSI', 'like', '%'.$this->filters['judul'].'%');
        }

        if (! empty($this->filters['pengarang'])) {
            $query->where('PENGARANG', 'like', '%'.$this->filters['pengarang'].'%');
        }

        if (($this->filters['is_delete'] ?? '') !== '') {
            $query->where('IS_DELETE', (int) $this->filters['is_delete']);
        }

        if (! empty($this->filters['tanggal_dari'])) {
            $query->whereDate('TGL_MASUK_KOLEKSI', '>=', $this->filters['tanggal_dari']);
        }

        if (! empty($this->filters['tanggal_sampai'])) {
            $query->whereDate('TGL_MASUK_KOLEKSI', '<=', $this->filters['tanggal_sampai']);
        }

        if (! empty($this->filters['id_ref_koleksi'])) {
            $matchedIsbns = DB::table('relation_1116')
                ->where('ID_REF_KOLEKSI', $this->filters['id_ref_koleksi'])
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

    protected function composePublisherColumn($publisher, $year): string
    {
        $publisher = trim((string) ($publisher ?? ''));
        $year = trim((string) ($year ?? ''));

        if ($publisher !== '' && $year !== '') {
            return $publisher.', '.$year;
        }

        return $publisher !== '' ? $publisher : $year;
    }

    protected function formatDate($value): string
    {
        if ($value instanceof \DateTimeInterface) {
            return $value->format('Y-m-d');
        }

        if ($value === null || $value === '') {
            return '';
        }

        $timestamp = strtotime((string) $value);

        return $timestamp ? date('Y-m-d', $timestamp) : trim((string) $value);
    }

    protected function stringValue($value): string
    {
        return $value === null ? '' : trim((string) $value);
    }
}
