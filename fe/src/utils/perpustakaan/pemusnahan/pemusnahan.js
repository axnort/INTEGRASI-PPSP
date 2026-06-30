export const initialPemusnahanForm = {
    idCpKoleksi: "",
    judulKoleksi: "",
    jenisKoleksi: "",
    statusBuku: "",
    isDelete: false,
    tanggalPemusnahan: "",
    keterangan: "",
};

export const pemusnahanStatusOptions = [
    { value: "", label: "Semua Kondisi" },
    { value: "Rusak", label: "Rusak" },
    { value: "Hilang", label: "Hilang" },
];

export const formatTanggalPemusnahan = (value) => {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
    });
};

const firstValue = (...values) => values.find((value) => value !== undefined && value !== null && value !== "");

const normalizeStatus = (value = "") => {
    const normalized = String(value).trim().toLowerCase();

    if (normalized.includes("rusak")) return "Rusak";
    if (normalized.includes("hilang")) return "Hilang";

    return value || "-";
};

const getKategoriLabel = (book = {}) => {
    const categories = book.kategori ?? book.ref_koleksis ?? book.refKoleksis ?? [];
    const rows = Array.isArray(categories) ? categories : [];
    const labels = rows
        .map((item) => firstValue(item.deskripsi_kategori, item.DESKRIPSI_KATEGORI, item.no_kategori_buku, item.NO_KATEGORI_BUKU))
        .filter(Boolean);

    return labels.length > 0 ? labels.join(", ") : "-";
};

export const mapPemusnahanRow = (row = {}) => {
    const copy = row.cp_koleksi ?? row.cpKoleksi ?? {};
    const book = copy.buku ?? copy.mst_koleksi_buku ?? copy.mstKoleksiBuku ?? {};
    const report = copy.laporan ?? copy.mst_koleksi_laporan ?? copy.mstKoleksiLaporan ?? {};
    const isReport = Boolean(firstValue(copy.id_mst_laporan, copy.ID_MST_LAPORAN, report.id_mst_laporan));
    const isDelete = Boolean(firstValue(row.is_delete, row.IS_DELETE, false));
    const title = isReport
        ? firstValue(report.judul_laporan, report.JUDUL_LAPORAN, "Laporan PKL")
        : firstValue(book.judul_koleksi, book.JUDUL_KOLEKSI, "-");

    return {
        id: firstValue(row.id_pemusnahan_buku, row.ID_PEMUSNAHAN_BUKU, ""),
        idCpKoleksi: firstValue(row.id_cp_koleksi, row.ID_CP_KOLEKSI, copy.id_cp_koleksi, copy.ID_CP_KOLEKSI, ""),
        isbn: firstValue(copy.isbn, copy.ISBN, book.isbn, book.ISBN, "-"),
        title,
        author: isReport ? "Laporan PKL" : firstValue(book.pengarang, book.PENGARANG, "-"),
        category: isReport ? "Laporan PKL" : getKategoriLabel(book),
        collectionType: isReport ? "laporan" : "buku",
        statusBuku: normalizeStatus(firstValue(
            row.kondisi_pemusnahan,
            row.KONDISI_PEMUSNAHAN,
            copy.status_buku,
            copy.STATUS_BUKU,
            "",
        )),
        tanggalPemusnahan: firstValue(row.tgl_pemusnahan_buku, row.TGL_PEMUSNAHAN_BUKU, ""),
        keterangan: firstValue(row.ket_pemusnahan_buku, row.KET_PEMUSNAHAN_BUKU, "-"),
        isDelete,
        statusAktif: isDelete ? "Selesai" : "Aktif",
        raw: row,
    };
};

export const mapPemusnahanCandidate = (row = {}) => {
    const copy = row.cp_koleksi ?? row.cpKoleksi ?? row;
    const book = copy.buku ?? copy.mst_koleksi_buku ?? copy.mstKoleksiBuku ?? {};
    const report = copy.laporan ?? copy.mst_koleksi_laporan ?? copy.mstKoleksiLaporan ?? {};
    const idMstLaporan = firstValue(copy.id_mst_laporan, copy.ID_MST_LAPORAN, report.id_mst_laporan);
    const isReport = Boolean(idMstLaporan);
    const title = isReport
        ? firstValue(report.judul_laporan, report.JUDUL_LAPORAN, "Laporan PKL")
        : firstValue(book.judul_koleksi, book.JUDUL_KOLEKSI, "Judul tidak tersedia");

    return {
        idCpKoleksi: String(firstValue(copy.id_cp_koleksi, copy.ID_CP_KOLEKSI, "")),
        title,
        label: `${firstValue(copy.id_cp_koleksi, copy.ID_CP_KOLEKSI, "-")} - ${title}`,
        jenisKoleksi: isReport ? "Laporan PKL" : "Buku",
        statusBuku: normalizeStatus(firstValue(copy.status_buku, copy.STATUS_BUKU, "")),
    };
};

export const buildPemusnahanPayload = (form = {}) => ({
    ID_CP_KOLEKSI: Number(form.idCpKoleksi),
    KET_PEMUSNAHAN_BUKU: String(form.keterangan || "").trim(),
    TGL_PEMUSNAHAN_BUKU: form.tanggalPemusnahan,
});

export const buildUpdatePemusnahanPayload = (form = {}) => ({
    KET_PEMUSNAHAN_BUKU: String(form.keterangan || "").trim(),
    TGL_PEMUSNAHAN_BUKU: form.tanggalPemusnahan,
    IS_DELETE: form.isDelete ? 1 : 0,
});

export const formFromPemusnahanRow = (row = {}) => ({
    idCpKoleksi: String(row.idCpKoleksi ?? ""),
    judulKoleksi: row.title ?? "",
    jenisKoleksi: row.collectionType === "laporan" ? "Laporan PKL" : "Buku",
    statusBuku: row.statusBuku ?? "",
    isDelete: Boolean(row.isDelete),
    tanggalPemusnahan: row.tanggalPemusnahan ? String(row.tanggalPemusnahan).slice(0, 10) : "",
    keterangan: row.keterangan === "-" ? "" : row.keterangan ?? "",
});

export const getPemusnahanValidationMessage = (form = {}) => {
    if (!String(form.idCpKoleksi || "").trim()) return "Copy koleksi wajib dipilih.";
    if (!String(form.tanggalPemusnahan || "").trim()) return "Tanggal pemusnahan wajib diisi.";
    if (!String(form.keterangan || "").trim()) return "Keterangan pemusnahan wajib diisi.";

    return "";
};
