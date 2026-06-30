<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Export Jenis Tarif</title>
    <style>
        body {
            font-family: 'Times New Roman', Times, serif, Arial;
            font-size: 11pt;
            color: #000;
        }
        .header-title {
            text-align: left;
            font-weight: bold;
            font-size: 14pt;
            margin-bottom: 20px;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
        }
        .data-table th, .data-table td {
            border: 1px solid #000;
            padding: 5px;
            vertical-align: top;
        }
        .data-table th {
            background-color: #4472c4;
            color: #ffffff;
            font-weight: bold;
            text-align: center;
        }
        .text-center {
            text-align: center;
        }
    </style>
</head>
<body>

<div class="header-title">DAFTAR JENIS TARIF</div>

<table class="data-table">
    <thead>
        <tr>
            <th>NO</th>
            <th>ID JENIS TARIF</th>
            <th>DESKRIPSI JENIS TARIF</th>
            <th>DIGUNAKAN</th>
        </tr>
    </thead>
    <tbody>
        @forelse($dataList as $index => $item)
            <tr>
                <td class="text-center">{{ $index + 1 }}</td>
                <td class="text-center">{{ $item->ID_JENIS_TARIF }}</td>
                <td>{{ $item->DESKRIPSI_JENIS_TARIF }}</td>
                <td class="text-center">{{ $item->masterTarifs->count() > 0 ? 'Ya' : 'Tidak' }}</td>
            </tr>
        @empty
            <tr>
                <td colspan="4" class="text-center">Belum ada data Jenis Tarif</td>
            </tr>
        @endforelse
    </tbody>
</table>

</body>
</html>