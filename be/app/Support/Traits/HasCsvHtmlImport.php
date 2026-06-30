<?php

namespace App\Support\Traits;

use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

trait HasCsvHtmlImport
{
    /**
     * Read CSV rows from path.
     *
     * @param string $path
     * @param string $emptyMessage
     * @return array
     * @throws ValidationException
     */
    protected function readCsvImportRows(string $path, string $emptyMessage = 'File CSV tidak berisi data untuk diimport.'): array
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
                'file' => $emptyMessage,
            ]);
        }

        return $rows;
    }

    /**
     * Detect CSV delimiter.
     *
     * @param string $path
     * @return string
     */
    protected function detectCsvDelimiter(string $path): string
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

    /**
     * Check if the file is an HTML spreadsheet (XLS pretending to be XLS).
     *
     * @param string $path
     * @return bool
     */
    protected function isHtmlSpreadsheet(string $path): bool
    {
        if (! is_file($path)) {
            return false;
        }

        $contents = file_get_contents($path, false, null, 0, 1024);

        return is_string($contents) && preg_match('/<(html|table|!doctype)\b/i', $contents) === 1;
    }

    /**
     * Read rows from HTML spreadsheet.
     *
     * @param string $path
     * @param string $emptyMessage
     * @return array
     * @throws ValidationException
     */
    protected function readHtmlSpreadsheetRows(string $path, string $emptyMessage = 'File template import tidak berisi data.'): array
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
                'file' => $emptyMessage,
            ]);
        }

        return $rows;
    }

    /**
     * Parse manual rows into an associative collection.
     *
     * @param array $rawRows
     * @return Collection
     */
    protected function parseManualRows(array $rawRows): Collection
    {
        if (empty($rawRows)) {
            return collect();
        }

        $headerRow = array_shift($rawRows);
        $headers = array_map(fn($h) => $this->normalizeCsvHtmlHeading($h), $headerRow);

        $mappedRows = [];
        foreach ($rawRows as $row) {
            $mappedRow = [];
            foreach ($headers as $colIndex => $header) {
                if ($header !== '') {
                    $mappedRow[$header] = $row[$colIndex] ?? null;
                }
            }
            $mappedRows[] = $mappedRow;
        }

        return collect($mappedRows);
    }

    /**
     * Helper to normalize headers from CSV/HTML files.
     *
     * @param mixed $heading
     * @return string
     */
    protected function normalizeCsvHtmlHeading(mixed $heading): string
    {
        $normalized = preg_replace('/^\xEF\xBB\xBF/', '', trim((string) $heading));
        $normalized = mb_strtolower($normalized);
        $normalized = preg_replace('/[^a-z0-9]+/i', '_', $normalized) ?? '';

        return trim($normalized, '_');
    }
}
