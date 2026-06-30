<!doctype html>
<html>
<head>
    <meta charset="utf-8">
    <style>
        table {
            border-collapse: collapse;
            width: 100%;
        }

        th,
        td {
            border: 1px solid #808080;
            padding: 6px;
            vertical-align: top;
        }

        th {
            background: #d9eaf7;
            font-weight: bold;
            text-align: center;
        }

        .title {
            font-size: 16px;
            font-weight: bold;
            text-align: center;
        }

        .meta {
            font-size: 12px;
            text-align: center;
        }

        .text {
            mso-number-format: "\@";
        }
    </style>
</head>
<body>
    <table>
        <tr>
            <td colspan="{{ count($headers) }}" class="title">Export Data Buku</td>
        </tr>
        <tr>
            <td colspan="{{ count($headers) }}" class="meta">Tanggal export: {{ $tanggalExport }}</td>
        </tr>
        <tr></tr>
        <tr>
            @foreach ($headers as $header)
                <th>{{ $header }}</th>
            @endforeach
        </tr>

        @forelse ($rows as $row)
            <tr>
                @foreach ($row as $value)
                    <td class="text">{{ $value }}</td>
                @endforeach
            </tr>
        @empty
            <tr>
                <td colspan="{{ count($headers) }}" style="text-align: center;">Tidak ada data.</td>
            </tr>
        @endforelse
    </table>
</body>
</html>
