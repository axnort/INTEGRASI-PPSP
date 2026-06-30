<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Kurikulum</title>
</head>
<body>
    @if ($detailMode && $detail)
        @php
            $kurikulum = $detail['kurikulum'];
            $sections = $detail['sections'] ?? collect();
            $firstSection = $sections->first();
            $levels = $detail['levels'] ?? collect();
            $headerColumns = 7;
            if (is_array($firstSection) && isset($firstSection['levels'])) {
                $headerColumns = 2 + $firstSection['levels']->count() * 2;
            }
            if ($levels->count()) {
                $headerColumns = 2 + $levels->count() * 2;
            }
        @endphp

        <table style="border-collapse: collapse; width: 100%; table-layout: fixed;">
            <tr><td colspan="{{ $headerColumns }}">&nbsp;</td></tr>
            <tr><td colspan="{{ $headerColumns }}">&nbsp;</td></tr>
            <tr><td colspan="{{ $headerColumns }}">&nbsp;</td></tr>
            <tr><td colspan="{{ $headerColumns }}">&nbsp;</td></tr>
            <tr><td colspan="{{ $headerColumns }}">&nbsp;</td></tr>
            <tr>
                <td colspan="{{ $headerColumns }}" style="font-size: 16px; font-weight: bold; text-align: center;">
                    STRUKTUR KURIKULUM
                </td>
            </tr>
            <tr>
                <td colspan="{{ $headerColumns }}" style="font-weight: bold; text-align: center;">
                    {{ strtoupper($kurikulum->NAMA_KURIKULUM) }}
                </td>
            </tr>
            <tr>
                <td colspan="{{ $headerColumns }}" style="text-align: center;">
                    Status: {{ $kurikulum->STATUS_KURIKULUM }} | Dicetak: {{ $generatedAt->format('d-m-Y H:i') }}
                </td>
            </tr>
            <tr>
                <td colspan="{{ $headerColumns }}"></td>
            </tr>
        </table>

        @forelse ($sections as $section)
            @php
                $levels = $section['levels'] ?? collect();
                $categories = $section['categories'] ?? collect();
                $colspan = 2 + $levels->count() * 2;
            @endphp

            <table border="1" cellspacing="0" cellpadding="5" style="margin-bottom: 18px; width: 100%; border-collapse: collapse; table-layout: fixed;">
                <tr>
                    <td colspan="{{ $colspan }}" style="font-weight: bold; background-color: #d9e1f2; text-align: center;">
                        PROGRAM KEAHLIAN: {{ $section['program'] }}
                    </td>
                </tr>
                <tr>
                    <td colspan="{{ $colspan }}" style="font-weight: bold; background-color: #d9e1f2; text-align: center;">
                        KONSENTRASI KEAHLIAN: {{ $section['konsentrasi'] }}
                    </td>
                </tr>
                <tr style="background-color: #cfd8ea; font-weight: bold; text-align: center;">
                    <th rowspan="3" style="width: 5%;">NO</th>
                    <th rowspan="3" style="width: 30%;">MATA PELAJARAN</th>
                    @foreach ($levels as $level)
                        <th colspan="2" style="width: 21.5%;">{{ $level->NAMA_TINGKATAN }}</th>
                    @endforeach
                </tr>
                <tr style="background-color: #cfd8ea; font-weight: bold; text-align: center;">
                    @foreach ($levels as $level)
                        <th colspan="2">Semester</th>
                    @endforeach
                </tr>
                <tr style="background-color: #cfd8ea; font-weight: bold; text-align: center;">
                    @foreach ($levels as $level)
                        <th style="width: 10.75%;">1</th>
                        <th style="width: 10.75%;">2</th>
                    @endforeach
                </tr>

                @forelse ($categories as $category)
                    <tr>
                        <td style="font-weight: bold; background-color: #ececec; text-align: center;">
                            {{ $category['code'] ?? '' }}
                        </td>
                        <td style="font-weight: bold; background-color: #ececec;">
                            {{ $category['name'] ?? strtoupper($category['label'] ?? '') }}
                        </td>
                        @foreach ($levels as $level)
                            <td style="background-color: #ececec;"></td>
                            <td style="background-color: #ececec;"></td>
                        @endforeach
                    </tr>

                    @forelse ($category['rows'] as $row)
                        <tr>
                            <td style="text-align: center;">{{ $row['no'] }}</td>
                            <td>{{ $row['nama_mapel'] }}</td>
                            @foreach ($levels as $level)
                                <td style="text-align: center;">{{ $row['cells'][$level->ID_TINGKAT][1] ?? '' }}</td>
                                <td style="text-align: center;">{{ $row['cells'][$level->ID_TINGKAT][2] ?? '' }}</td>
                            @endforeach
                        </tr>
                    @empty
                        <tr>
                            <td colspan="{{ $colspan }}" style="text-align: center;">Tidak ada data mapel.</td>
                        </tr>
                    @endforelse

                    <tr style="font-weight: bold; background-color: #f5f5f5;">
                        <td colspan="2">{{ $category['subtotal_label'] ?? 'Jumlah' }}</td>
                        @foreach ($levels as $level)
                            <td style="text-align: center;">{{ $category['totals'][$level->ID_TINGKAT][1] ?? '' }}</td>
                            <td style="text-align: center;">{{ $category['totals'][$level->ID_TINGKAT][2] ?? '' }}</td>
                        @endforeach
                    </tr>
                @empty
                    <tr>
                        <td colspan="{{ $colspan }}" style="text-align: center;">Data mapel tidak tersedia.</td>
                    </tr>
                @endforelse

                <tr style="font-weight: bold; background-color: #d9d9d9;">
                    <td colspan="2">JUMLAH JAM</td>
                    @foreach ($levels as $level)
                        @php
                            $sumSemester1 = 0;
                            $sumSemester2 = 0;
                            foreach ($categories as $category) {
                                $sumSemester1 += (float) ($category['totals'][$level->ID_TINGKAT][1] ?? 0);
                                $sumSemester2 += (float) ($category['totals'][$level->ID_TINGKAT][2] ?? 0);
                            }
                        @endphp
                        <td style="text-align: center;">{{ $sumSemester1 ?: '' }}</td>
                        <td style="text-align: center;">{{ $sumSemester2 ?: '' }}</td>
                    @endforeach
                </tr>
            </table>
        @empty
            <table border="1" cellspacing="0" cellpadding="6">
                <tr>
                    <td style="text-align: center;">Data kurikulum tidak tersedia.</td>
                </tr>
            </table>
        @endforelse
    @else
        <table>
            <tr><td colspan="7">&nbsp;</td></tr>
            <tr><td colspan="7">&nbsp;</td></tr>
            <tr><td colspan="7">&nbsp;</td></tr>
            <tr><td colspan="7">&nbsp;</td></tr>
            <tr><td colspan="7">&nbsp;</td></tr>
            <tr>
                <td colspan="7" style="font-size: 16px; font-weight: bold; text-align: center;">
                    STRUKTUR DATA KURIKULUM
                </td>
            </tr>
            <tr>
                <td colspan="7" style="text-align: center;">
                    Status Filter: {{ $statusFilter ?: 'Semua Status' }} | Dicetak: {{ $generatedAt->format('d-m-Y H:i') }}
                </td>
            </tr>
            <tr><td colspan="7"></td></tr>
        </table>

        <table border="1" cellspacing="0" cellpadding="6">
            <thead>
                <tr style="background-color: #d9e1f2; font-weight: bold; text-align: center;">
                    <th>No</th>
                    <th>ID Kurikulum</th>
                    <th>Nama Kurikulum</th>
                    <th>No SK Penetapan</th>
                    <th>Status Kurikulum</th>
                    <th>Jumlah Program Keahlian</th>
                    <th>Jumlah Mapel</th>
                </tr>
            </thead>
            <tbody>
                @forelse ($rows as $index => $row)
                    <tr>
                        <td style="text-align: center;">{{ $index + 1 }}</td>
                        <td style="text-align: center;">{{ $row->ID_KURIKULUM }}</td>
                        <td>{{ $row->NAMA_KURIKULUM }}</td>
                        <td>{{ $row->NO_SK_PENETAPAN ?: '-' }}</td>
                        <td style="text-align: center;">{{ $row->STATUS_KURIKULUM ?: '-' }}</td>
                        <td style="text-align: center;">{{ $row->jumlah_program_keahlian }}</td>
                        <td style="text-align: center;">{{ $row->jumlah_mapel }}</td>
                    </tr>
                @empty
                    <tr>
                        <td colspan="7" style="text-align: center;">Data kurikulum tidak tersedia.</td>
                    </tr>
                @endforelse
            </tbody>
        </table>
    @endif

    <table style="width: 100%; border-collapse: collapse; border: none;">
        <tr>
            <td colspan="{{ isset($headerColumns) ? max(1, $headerColumns - 4) : 3 }}"></td>
            <td colspan="4" style="text-align: center; vertical-align: middle;">Yogyakarta, {{ $tanggalCetak ?? '' }}</td>
        </tr>
        <tr>
            <td colspan="{{ isset($headerColumns) ? max(1, $headerColumns - 4) : 3 }}"></td>
            <td colspan="4" style="text-align: center; vertical-align: middle;">Kepala Sekolah,</td>
        </tr>
        <tr>
            <td colspan="{{ isset($headerColumns) ? max(1, $headerColumns - 4) : 3 }}"></td>
            <td colspan="4" style="height: 100px;"></td>
        </tr>
        <tr>
            <td colspan="{{ isset($headerColumns) ? max(1, $headerColumns - 4) : 3 }}"></td>
            <td colspan="4" style="text-align: center; vertical-align: middle; font-weight: bold;">{{ $kepalaSekolahName ?? '' }}</td>
        </tr>
        <tr>
            <td colspan="{{ isset($headerColumns) ? max(1, $headerColumns - 4) : 3 }}"></td>
            <td colspan="4" style="text-align: center; vertical-align: middle;">NIP. {{ $nipKepalaSekolah ?? '' }}</td>
        </tr>
    </table>
</body>
</html>
