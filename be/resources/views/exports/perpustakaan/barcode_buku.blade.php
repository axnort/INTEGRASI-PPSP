<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Cetak Barcode Buku</title>
    <style>
        @page {
            margin: 28px 34px;
        }

        body {
            font-family: Arial, Helvetica, sans-serif;
            font-size: 11px;
            color: #000;
            margin: 0;
            background: #fff;
        }

        .sheet-info {
            margin-bottom: 14px;
            font-family: 'Helvetica', 'Arial', sans-serif;
            font-size: 11px;
        }

        .sheet-info-title {
            text-align: center;
            margin-bottom: 8px;
            font-size: 16px;
            font-weight: bold;
            text-transform: uppercase;
        }

        .sheet-info table {
            width: 100%;
            border-collapse: collapse;
        }

        .sheet-info td {
            padding: 1px 4px;
        }

        .label-grid {
            width: 100%;
            border-collapse: separate;
            border-spacing: 10px 10px;
            table-layout: fixed;
        }

        .label-cell {
            width: 33.333%;
            height: 138px;
            border: 1px solid #111;
            text-align: center;
            vertical-align: middle;
            padding: 8px 8px;
            page-break-inside: avoid;
            background: #fff;
        }

        .label-empty {
            width: 33.333%;
            border: none;
        }

        .library-name {
            font-size: 12px;
            font-weight: 700;
            line-height: 1.2;
            text-transform: uppercase;
            margin-bottom: 9px;
        }

        .book-title {
            height: 16px;
            overflow: hidden;
            margin-bottom: 8px;
            font-size: 10px;
            line-height: 1.2;
        }

        .barcode-img {
            display: block;
            width: 190px;
            max-width: 100%;
            height: auto;
            margin: 0 auto 7px;
            background: #fff;
        }

        .barcode-code {
            font-size: 11px;
            font-weight: 700;
            line-height: 1.1;
        }

        .page-break {
            page-break-before: always;
        }
    </style>
</head>
<body>
    <div class="sheet-info">
        <div class="sheet-info-title">Lembar Cetak Barcode Copy Buku</div>
        <table>
            <tr>
                <td width="17%">Perpustakaan</td>
                <td width="2%">:</td>
                <td width="31%"><strong>WIGATY LIBRARY</strong></td>
                <td width="15%">Tanggal Cetak</td>
                <td width="2%">:</td>
                <td>{{ $tanggal }}</td>
            </tr>
            <tr>
                <td>Rentang Tanggal</td>
                <td>:</td>
                <td>{{ $tanggalDari }} s.d. {{ $tanggalSampai }}</td>
                <td>Total Barcode</td>
                <td>:</td>
                <td>{{ $totalBarcode }}</td>
            </tr>
            <tr>
                <td>Urutan</td>
                <td>:</td>
                <td>{{ strtoupper(str_replace('_', ' ', $sortBy)) }} ({{ strtoupper($sortDirection) }})</td>
                <td>Total Buku</td>
                <td>:</td>
                <td>{{ $totalBuku }}</td>
            </tr>
        </table>
    </div>

    @if($rows->isEmpty())
        <p>Tidak ada copy buku yang dapat dicetak pada rentang tanggal ini.</p>
    @else
        <table class="label-grid">
            @foreach($rows->chunk(3) as $chunk)
                <tr>
                    @foreach($chunk as $row)
                        <td class="label-cell">
                            <div class="library-name">Perpustakaan<br>Wigaty Library</div>
                            <div class="book-title">{{ $row['judul'] }}</div>
                            <img class="barcode-img" src="{{ $row['barcode_svg'] }}" alt="Barcode {{ $row['barcode_value'] }}">
                            <div class="barcode-code">{{ $row['barcode_value'] }}</div>
                        </td>
                    @endforeach

                    @for($i = $chunk->count(); $i < 3; $i++)
                        <td class="label-empty"></td>
                    @endfor
                </tr>
            @endforeach
        </table>
    @endif
</body>
</html>
