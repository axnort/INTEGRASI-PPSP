<!DOCTYPE html>
<html lang="id">

<head>
    <meta charset="UTF-8">
    <title>Export COA</title>
    <style>
        body {
            font-family: 'Times New Roman', Times, serif, Arial;
            font-size: 11pt;
            color: #000;
            position: relative;
        }

        .watermark {
            position: fixed;
            top: 25%;
            left: 50%;
            transform: translateX(-50%);
            opacity: 0.08;
            z-index: -1;
        }

        .watermark img {
            width: 400px;
            height: auto;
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

        .data-table th,
        .data-table td {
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

    <div class="watermark">
        <img src="{{ public_path('images/smk_boda.jpg') }}" alt="watermark">
    </div>

    <div class="header-title">DAFTAR CHART OF ACCOUNT (COA)</div>

    <table style="margin-bottom: 15px;">
        <tr>
            <td style="font-weight: bold; width: 130px;">Nama Sekolah</td>
            <td style="font-weight: bold;">: SMK BOPKRI 2 YOGYAKARTA</td>
        </tr>
        <tr>
            <td style="font-weight: bold;">Tanggal Export</td>
            <td style="font-weight: bold;">: {{ date('d F Y') }}</td>
        </tr>
    </table>

    <table class="data-table">
        <thead>
            <tr>
                <th>NO</th>
                <th>ID COA</th>
                <th>PARENT ID</th>
                <th>KODE COA</th>
                <th>DESKRIPSI COA</th>
                <th>KODE PARENT</th>
                <th>DESKRIPSI PARENT</th>
                <th>DIGUNAKAN</th>
            </tr>
        </thead>
        <tbody>
            @forelse($coaList as $index => $coa)
                <tr>
                    <td class="text-center">{{ $index + 1 }}</td>
                    <td class="text-center">{{ $coa->ID_MASTER_COA }}</td>
                    <td class="text-center">{{ $coa->MST_ID_MASTER_COA ?? '-' }}</td>
                    <td>{{ $coa->KODE_COA }}</td>
                    <td>{{ $coa->DESKRIPSI_COA }}</td>
                    <td>{{ optional($coa->parent)->KODE_COA ?? '-' }}</td>
                    <td>{{ optional($coa->parent)->DESKRIPSI_COA ?? '-' }}</td>
                    <td class="text-center">{{ ($coa->has_usage ?? $coa->hasUsage()) ? 'Ya' : 'Tidak' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="8" class="text-center">Belum ada data COA</td>
                </tr>
            @endforelse
        </tbody>
    </table>

</body>

</html>