export const initialKategoriForm = {
    noKategoriBuku: "",
    deskripsiKategori: "",
    isDelete: false,
};

export const mapKategoriRow = (item = {}) => {
    const id = item.id_ref_koleksi ?? item.ID_REF_KOLEKSI;
    const isDelete = Boolean(Number(item.is_delete ?? item.IS_DELETE ?? 0));

    return {
        id,
        idRefKoleksi: id,
        noKategoriBuku: item.no_kategori_buku ?? item.NO_KATEGORI_BUKU ?? "-",
        deskripsiKategori: item.deskripsi_kategori ?? item.DESKRIPSI_KATEGORI ?? "-",
        jumlahKoleksiBuku: Number(item.jumlah_koleksi_buku ?? item.mst_koleksi_buku_count ?? 0),
        isDelete,
        statusLabel: isDelete ? "Tidak Aktif" : "Aktif",
        raw: item,
    };
};

export const buildKategoriPayload = (form) => ({
    NO_KATEGORI_BUKU: String(form.noKategoriBuku || "").trim(),
    DESKRIPSI_KATEGORI: String(form.deskripsiKategori || "").trim(),
    IS_DELETE: Boolean(form.isDelete),
});

export const getKategoriValidationMessage = (payload) => {
    if (!payload.NO_KATEGORI_BUKU) return "Nomor kategori buku wajib diisi.";
    if (payload.NO_KATEGORI_BUKU.length > 10) return "Nomor kategori buku maksimal 10 karakter.";
    if (!payload.DESKRIPSI_KATEGORI) return "Deskripsi kategori wajib diisi.";
    if (payload.DESKRIPSI_KATEGORI.length > 255) return "Deskripsi kategori maksimal 255 karakter.";

    return "";
};

export const formFromKategoriRow = (row) => ({
    noKategoriBuku: row?.noKategoriBuku === "-" ? "" : String(row?.noKategoriBuku ?? ""),
    deskripsiKategori: row?.deskripsiKategori === "-" ? "" : String(row?.deskripsiKategori ?? ""),
    isDelete: Boolean(row?.isDelete),
});
