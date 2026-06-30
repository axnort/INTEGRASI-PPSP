const getValue = (object, ...keys) => {
    for (const key of keys) {
        if (object?.[key] !== undefined && object?.[key] !== null) {
            return object[key];
        }
    }

    return null;
};

export const mapTransaksiRow = (item = {}) => {
    const siswa = item.siswa ?? item.mst_siswa ?? item.mstSiswa ?? {};
    const karyawan = item.karyawan ?? {};
    const copy = item.cp_koleksi ?? item.cpKoleksi ?? {};
    const buku = copy.buku ?? copy.mst_koleksi_buku ?? copy.mstKoleksiBuku ?? {};
    const laporan = copy.laporan ?? copy.mst_koleksi_laporan ?? copy.mstKoleksiLaporan ?? {};
    const nip = getValue(item, "nip_karyawan", "NIP_KARYAWAN");
    const idSiswa = getValue(item, "id_siswa_tetap", "ID_SISWA_TETAP");
    const idCopy = getValue(item, "id_cp_koleksi", "ID_CP_KOLEKSI");
    const isKaryawan = Boolean(nip);
    const idLaporan = getValue(laporan, "id_mst_laporan", "ID_MST_LAPORAN");
    const isbn = getValue(copy, "isbn", "ISBN") ?? getValue(buku, "isbn", "ISBN");
    const hasBookData = Boolean(isbn) || Object.values(buku).some(
        (value) => value !== null && value !== undefined && value !== "",
    );

    return {
        id: getValue(item, "id_peminjaman", "ID_PEMINJAMAN"),
        idPeminjaman: getValue(item, "id_peminjaman", "ID_PEMINJAMAN"),
        memberName: isKaryawan
            ? getValue(karyawan, "nama_karyawan", "NAMA_KARYAWAN") ?? `Karyawan ${nip}`
            : getValue(siswa, "nama_siswa_tetap", "NAMA_SISWA_TETAP") ?? `Siswa #${idSiswa ?? "-"}`,
        tipePeminjam: isKaryawan ? "Guru" : "Siswa",
        nip,
        nisn: getValue(siswa, "nisn_siswa", "NISN_SISWA") ?? idSiswa,
        judulBuku:
            getValue(buku, "judul_koleksi", "JUDUL_KOLEKSI") ??
            getValue(laporan, "judul_laporan", "JUDUL_LAPORAN_PKL") ??
            `Koleksi #${idCopy ?? "-"}`,
        collectionType: idLaporan && !hasBookData ? "laporan" : "buku",
        idLaporan,
        idCopy,
        isbn,
        borrowDate: getValue(item, "tgl_pinjam", "TGL_PINJAM"),
        dueDate: getValue(item, "tgl_harus_kembali", "TGL_HARUS_KEMBALI"),
        returnDate: getValue(item, "tgl_kembali", "TGL_KEMBALI"),
        rawStatus: getValue(item, "status_peminjaman", "STATUS_PEMINJAMAN"),
        keterangan:
            getValue(item, "keterangan_peminjaman", "KETERANGAN_PEMINJAMAN") ?? "-",
        kondisiBuku: getValue(item, "kondisi_buku", "KONDISI_BUKU") ?? "-",
        denda: getValue(item, "denda_peminjaman", "DENDA_PEMINJAMAN") ?? 0,
        raw: item,
    };
};

export const addDays = (date, days) => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
};

export const parseDateTimeValue = (value) => {
    if (!value) return null;
    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    const rawValue = String(value).trim();
    const indonesiaMatch = rawValue.match(
        /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:,\s*(\d{1,2})[.:](\d{1,2})(?::(\d{1,2}))?)?$/,
    );

    if (indonesiaMatch) {
        const [, day, month, year, hour = "0", minute = "0", second = "0"] = indonesiaMatch;
        const date = new Date(
            Number(year),
            Number(month) - 1,
            Number(day),
            Number(hour),
            Number(minute),
            Number(second),
        );

        return Number.isNaN(date.getTime()) ? null : date;
    }

    const normalizedValue = rawValue
        .replace(" ", "T")
        .replace(
            /T(\d{1,2})\.(\d{1,2})(?::(\d{1,2}))?$/,
            (_match, hour, minute, second = "00") => `T${hour}:${minute}:${second}`,
        );
    const date = new Date(normalizedValue);

    return Number.isNaN(date.getTime()) ? null : date;
};

export const formatDateTimeForPayload = (value) => {
    if (!value) return "";

    const date = parseDateTimeValue(value);
    if (!date) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hour = String(date.getHours()).padStart(2, "0");
    const minute = String(date.getMinutes()).padStart(2, "0");
    const second = String(date.getSeconds()).padStart(2, "0");

    return `${year}-${month}-${day} ${hour}:${minute}:${second}`;
};

export const combineDateInputWithExistingTime = (dateInputValue, existingDateValue) => {
    if (!dateInputValue) return null;

    const date = new Date(`${dateInputValue}T00:00:00`);
    if (Number.isNaN(date.getTime())) return null;

    const existingDate = parseDateTimeValue(existingDateValue);

    if (existingDate) {
        date.setHours(
            existingDate.getHours(),
            existingDate.getMinutes(),
            existingDate.getSeconds(),
            0,
        );
    }

    return date;
};

export const toDateInputValue = (value) => {
    if (!value) return "";
    const date = parseDateTimeValue(value);
    if (!date) return "";

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

export const parseDateInputValue = (value) => {
    if (!value) return null;
    const date = new Date(`${value}T00:00:00`);
    return Number.isNaN(date.getTime()) ? null : date;
};
