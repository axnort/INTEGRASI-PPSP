<?php

namespace App\Support;

use RuntimeException;

class SimpleXlsxReader
{
    /**
     * @return array<int, array<int, string|int|float|null>>
     */
    public static function rows(string $path): array
    {
        $archive = self::readArchive($path);
        $sheetPath = self::firstSheetPath($archive);
        $sharedStrings = self::sharedStrings($archive['xl/sharedStrings.xml'] ?? null);

        if (! isset($archive[$sheetPath])) {
            throw new RuntimeException('Worksheet utama tidak ditemukan di file XLSX.');
        }

        return self::worksheetRows($archive[$sheetPath], $sharedStrings);
    }

    /**
     * @return array<string, string>
     */
    private static function readArchive(string $path): array
    {
        $contents = is_file($path) ? file_get_contents($path) : false;

        if (! is_string($contents) || $contents === '') {
            throw new RuntimeException('File XLSX tidak dapat dibaca.');
        }

        $eocdOffset = self::endOfCentralDirectoryOffset($contents);
        $eocd = unpack('vdisk/vcentralDisk/vdiskEntries/ventries/Vsize/Voffset/vcommentLength', substr($contents, $eocdOffset + 4, 18));

        if (! is_array($eocd)) {
            throw new RuntimeException('Struktur ZIP XLSX tidak valid.');
        }

        $files = [];
        $offset = (int) $eocd['offset'];
        $entries = (int) $eocd['entries'];

        for ($index = 0; $index < $entries; $index++) {
            if (substr($contents, $offset, 4) !== "PK\x01\x02") {
                throw new RuntimeException('Central directory XLSX tidak valid.');
            }

            $header = unpack(
                'vversionMade/vversionNeeded/vflags/vmethod/vtime/vdate/Vcrc/VcompressedSize/VuncompressedSize/vnameLength/vextraLength/vcommentLength/vdiskStart/vinternalAttributes/VexternalAttributes/VlocalOffset',
                substr($contents, $offset + 4, 42)
            );

            if (! is_array($header)) {
                throw new RuntimeException('Header ZIP XLSX tidak valid.');
            }

            $nameLength = (int) $header['nameLength'];
            $extraLength = (int) $header['extraLength'];
            $commentLength = (int) $header['commentLength'];
            $name = substr($contents, $offset + 46, $nameLength);

            if (((int) $header['flags'] & 1) === 1) {
                throw new RuntimeException('File XLSX terenkripsi tidak didukung.');
            }

            $localOffset = (int) $header['localOffset'];

            if (substr($contents, $localOffset, 4) !== "PK\x03\x04") {
                throw new RuntimeException('Local file header XLSX tidak valid.');
            }

            $localHeader = unpack('vversionNeeded/vflags/vmethod/vtime/vdate/Vcrc/VcompressedSize/VuncompressedSize/vnameLength/vextraLength', substr($contents, $localOffset + 4, 26));

            if (! is_array($localHeader)) {
                throw new RuntimeException('Local header XLSX tidak valid.');
            }

            $dataOffset = $localOffset + 30 + (int) $localHeader['nameLength'] + (int) $localHeader['extraLength'];
            $compressedData = substr($contents, $dataOffset, (int) $header['compressedSize']);
            $files[$name] = self::decompress($compressedData, (int) $header['method'], (int) $header['uncompressedSize']);
            $offset += 46 + $nameLength + $extraLength + $commentLength;
        }

        return $files;
    }

    private static function endOfCentralDirectoryOffset(string $contents): int
    {
        $minimumOffset = max(0, strlen($contents) - 65557);

        for ($offset = strlen($contents) - 22; $offset >= $minimumOffset; $offset--) {
            if (substr($contents, $offset, 4) === "PK\x05\x06") {
                return $offset;
            }
        }

        throw new RuntimeException('End of central directory XLSX tidak ditemukan.');
    }

    private static function decompress(string $data, int $method, int $expectedSize): string
    {
        if ($method === 0) {
            return $data;
        }

        if ($method !== 8) {
            throw new RuntimeException("Metode kompresi XLSX {$method} tidak didukung.");
        }

        $decompressed = @gzinflate($data);

        if (! is_string($decompressed)) {
            throw new RuntimeException('Data XLSX tidak dapat didekompresi. Pastikan PHP extension zlib aktif.');
        }

        if ($expectedSize > 0 && strlen($decompressed) !== $expectedSize) {
            throw new RuntimeException('Ukuran hasil dekompresi XLSX tidak sesuai.');
        }

        return $decompressed;
    }

    /**
     * @param array<string, string> $archive
     */
    private static function firstSheetPath(array $archive): string
    {
        if (! isset($archive['xl/workbook.xml'], $archive['xl/_rels/workbook.xml.rels'])) {
            return 'xl/worksheets/sheet1.xml';
        }

        $workbook = simplexml_load_string($archive['xl/workbook.xml']);
        $relationships = simplexml_load_string($archive['xl/_rels/workbook.xml.rels']);

        if ($workbook === false || $relationships === false) {
            return 'xl/worksheets/sheet1.xml';
        }

        $workbook->registerXPathNamespace('main', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main');
        $workbook->registerXPathNamespace('r', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships');
        $sheets = $workbook->xpath('//main:sheets/main:sheet');

        if (! is_array($sheets) || $sheets === []) {
            return 'xl/worksheets/sheet1.xml';
        }

        $sheet = $sheets[0];
        $attributes = $sheet->attributes('http://schemas.openxmlformats.org/officeDocument/2006/relationships');
        $relationshipId = (string) ($attributes['id'] ?? '');

        foreach ($relationships->Relationship ?? [] as $relationship) {
            $attrs = $relationship->attributes();

            if ((string) ($attrs['Id'] ?? '') === $relationshipId) {
                $target = (string) ($attrs['Target'] ?? 'worksheets/sheet1.xml');

                return str_starts_with($target, '/')
                    ? ltrim($target, '/')
                    : 'xl/'.ltrim($target, '/');
            }
        }

        return 'xl/worksheets/sheet1.xml';
    }

    /**
     * @return array<int, string>
     */
    private static function sharedStrings(?string $xml): array
    {
        if ($xml === null || trim($xml) === '') {
            return [];
        }

        $sharedStrings = [];
        preg_match_all('/<si\b[^>]*>(.*?)<\/si>/is', $xml, $matches);

        foreach ($matches[1] ?? [] as $itemXml) {
            preg_match_all('/<t\b[^>]*>(.*?)<\/t>/is', $itemXml, $textMatches);
            $sharedStrings[] = html_entity_decode(
                implode('', $textMatches[1] ?? []),
                ENT_QUOTES | ENT_XML1,
                'UTF-8'
            );
        }

        return $sharedStrings;
    }

    /**
     * @param array<int, string> $sharedStrings
     * @return array<int, array<int, string|int|float|null>>
     */
    private static function worksheetRows(string $xml, array $sharedStrings): array
    {
        preg_match_all('/<row\b[^>]*r="(\d+)"[^>]*>(.*?)<\/row>/is', $xml, $rowMatches, PREG_SET_ORDER);
        $rows = [];

        foreach ($rowMatches as $rowMatch) {
            $rowNumber = (int) $rowMatch[1];
            preg_match_all('/<c\b([^>]*)>(.*?)<\/c>/is', $rowMatch[2], $cellMatches, PREG_SET_ORDER);

            foreach ($cellMatches as $cellMatch) {
                $attributes = $cellMatch[1];
                $cellXml = $cellMatch[2];
                $columnIndex = self::cellColumnIndex($attributes);

                if ($columnIndex === null) {
                    continue;
                }

                $rows[$rowNumber - 1][$columnIndex] = self::cellValue($cellXml, $attributes, $sharedStrings);
            }
        }

        if ($rows === []) {
            return [];
        }

        ksort($rows);
        $highestColumn = max(array_map(fn (array $row) => $row === [] ? 0 : max(array_keys($row)), $rows));

        $normalizedRows = [];

        foreach ($rows as $row) {
            $normalized = [];

            for ($index = 0; $index <= $highestColumn; $index++) {
                $normalized[$index] = $row[$index] ?? null;
            }

            $normalizedRows[] = $normalized;
        }

        return $normalizedRows;
    }

    private static function cellColumnIndex(string $attributes): ?int
    {
        if (preg_match('/\br="([A-Z]+)\d+"/i', $attributes, $matches) !== 1) {
            return null;
        }

        $index = 0;

        foreach (str_split(strtoupper($matches[1])) as $char) {
            $index = ($index * 26) + ord($char) - 64;
        }

        return $index - 1;
    }

    /**
     * @param array<int, string> $sharedStrings
     */
    private static function cellValue(string $cellXml, string $attributes, array $sharedStrings)
    {
        $type = preg_match('/\bt="([^"]+)"/i', $attributes, $matches) === 1 ? $matches[1] : '';

        if ($type === 'inlineStr') {
            preg_match_all('/<t\b[^>]*>(.*?)<\/t>/is', $cellXml, $textMatches);

            return html_entity_decode(implode('', $textMatches[1] ?? []), ENT_QUOTES | ENT_XML1, 'UTF-8');
        }

        if (preg_match('/<v\b[^>]*>(.*?)<\/v>/is', $cellXml, $valueMatch) !== 1) {
            return null;
        }

        $value = html_entity_decode($valueMatch[1], ENT_QUOTES | ENT_XML1, 'UTF-8');

        if ($type === 's') {
            return $sharedStrings[(int) $value] ?? '';
        }

        if ($type === 'b') {
            return $value === '1';
        }

        return is_numeric($value) ? $value + 0 : $value;
    }
}
