<table>
    <tr>
        <td colspan="19" style="font-size: 16px; font-weight: bold; text-align: center; background-color: #DCE6F1;">
            EXPORT DATA CP_KOLEKSI, MST_KOLEKSI_BUKU, DAN REF_KOLEKSI
        </td>
    </tr>
    <tr>
        <td colspan="19" style="text-align: center; font-size: 11px;">
            Perpustakaan SMK BOPKRI 2
        </td>
    </tr>
    <tr>
        <td colspan="19" style="text-align: right; font-size: 11px;">
            TANGGAL_EXPORT: {{ $tanggalExport }}
        </td>
    </tr>
    <tr></tr>
    <tr>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">ID_CP_KOLEKSI</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">ISBN</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">STATUS_BUKU</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">ID_REF_KOLEKSI</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">NO_KATEGORI_BUKU</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">DESKRIPSI_KATEGORI</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">JUDUL_KOLEKSI</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">PENGARANG</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">PENERBIT</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">TAHUN</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">TGL_MASUK_KOLEKSI</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">JUMLAH_EKSEMPLAR</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">JUMLAH_HALAMAN</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">UKURAN_BUKU</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">BIBLIOGRAFI</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">INDEKS_AWAL_AKHIR</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">KETERANGAN_BUKU</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">NO_RAK_BUKU</th>
        <th style="font-weight: bold; background-color: #B8CCE4; border: 1px solid #000;">IS_DELETE</th>
    </tr>
    @forelse ($books as $book)
        @php
            $masterBook = $book->mstKoleksiBuku;
            $refKoleksi = $masterBook?->refKoleksi;
        @endphp
        <tr>
            <td style="border: 1px solid #000;">{{ $book->ID_CP_KOLEKSI }}</td>
            <td style="border: 1px solid #000;">{{ $book->ISBN }}</td>
            <td style="border: 1px solid #000;">{{ $book->STATUS_BUKU ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->ID_REF_KOLEKSI ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $refKoleksi?->NO_KATEGORI_BUKU ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $refKoleksi?->DESKRIPSI_KATEGORI ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->JUDUL_KOLEKSI ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->PENGARANG ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->PENERBIT ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->TAHUN ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ optional($masterBook?->TGL_MASUK_KOLEKSI)->format('Y-m-d') ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->JUMLAH_EKSEMPLAR ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->JUMLAH_HALAMAN ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->UKURAN_BUKU ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->BIBLIOGRAFI ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->INDEKS_AWAL_AKHIR ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->KETERANGAN_BUKU ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook?->NO_RAK_BUKU ?? '-' }}</td>
            <td style="border: 1px solid #000;">{{ $masterBook ? (int) ($masterBook->IS_DELETE ?? 0) : '-' }}</td>
        </tr>
    @empty
        <tr>
            <td colspan="19" style="border: 1px solid #000; text-align: center;">
                Tidak ada data cp_koleksi yang memenuhi syarat export.
            </td>
        </tr>
    @endforelse
</table>
