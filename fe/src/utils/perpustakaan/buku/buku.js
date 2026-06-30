export const initialBukuForm = {
    isbn: "",
    kategoriIds: [],
    judulKoleksi: "",
    pengarang: "",
    penerbit: "",
    tahun: "",
    tglMasukKoleksi: "",
    jumlahEksemplar: "1",
    jumlahHalaman: "",
    ukuranBuku: "",
    bibliografi: "",
    indeksAwalAkhir: "",
    keteranganBuku: "",
    noRakBuku: "",
    coverFile: null,
    coverUrl: "",
    removeCover: false,
    isDelete: false,
};

export const copyStatusOptions = [
    "Tersedia",
    "Dipinjam",
    "Rusak",
    "Hilang",
];

const boolValue = (value) => value === true || value === 1 || value === "1";

const getApiOrigin = () => {
    const apiUrl = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

    try {
        const parsedUrl = new URL(apiUrl, window.location.origin);
        return `${parsedUrl.protocol}//${parsedUrl.host}`;
    } catch {
        return "";
    }
};

const resolveCoverUrl = (value) => {
    const normalizedValue = String(value ?? "").trim();

    if (!normalizedValue || normalizedValue === "-") return "";
    if (normalizedValue.startsWith("data:")) return normalizedValue;

    const apiOrigin = getApiOrigin();

    if (/^(https?:)?\/\//i.test(normalizedValue)) {
        try {
            const parsedUrl = new URL(normalizedValue, window.location.origin);
            const isLocalHost = ["localhost", "127.0.0.1"].includes(parsedUrl.hostname);

            if (apiOrigin && isLocalHost) {
                return `${apiOrigin}${parsedUrl.pathname}${parsedUrl.search}`;
            }

            return parsedUrl.href;
        } catch {
            return normalizedValue;
        }
    }

    const normalizedPath = normalizedValue.startsWith("/")
        ? normalizedValue
        : normalizedValue.startsWith("storage/")
            ? `/${normalizedValue}`
            : `/storage/${normalizedValue}`;

    return apiOrigin ? `${apiOrigin}${normalizedPath}` : normalizedPath;
};

export const formatTanggalMasukKoleksi = (value) => {
    if (!value) return "-";

    const rawValue = String(value).trim();

    if (!rawValue) return "-";

    const dateOnlyMatch = rawValue.match(/^(\d{4})-(\d{2})-(\d{2})/);

    if (dateOnlyMatch) {
        const [, year, month, day] = dateOnlyMatch;
        const date = new Date(Number(year), Number(month) - 1, Number(day));

        return date.toLocaleDateString("id-ID", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        });
    }

    const date = new Date(rawValue);

    if (Number.isNaN(date.getTime())) return rawValue;

    return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
};

export const mapBukuRow = (row = {}) => {
    const kategori = Array.isArray(row.kategori) ? row.kategori : [];
    const kategoriIds = kategori
        .map((item) => item.id_ref_koleksi ?? item.ID_REF_KOLEKSI)
        .filter((item) => item !== null && item !== undefined)
        .map(String);
    const isDelete = boolValue(row.is_delete ?? row.IS_DELETE);
    const totalCopy = Number(row.total_copy_count ?? row.jumlah_eksemplar ?? row.JUMLAH_EKSEMPLAR ?? 0);
    const availableCopy = Number(row.available_copy_count ?? 0);

    return {
        id: row.isbn ?? row.ISBN,
        isbn: row.isbn ?? row.ISBN ?? "",
        kategoriIds,
        kategoriLabel: kategori.length > 0
            ? kategori.map((item) => item.no_kategori_buku ?? item.NO_KATEGORI_BUKU).filter(Boolean).join(", ")
            : "-",
        kategoriDeskripsiLabel: kategori.length > 0
            ? kategori.map((item) => item.deskripsi_kategori ?? item.DESKRIPSI_KATEGORI).filter(Boolean).join(", ")
            : "-",
        judulKoleksi: row.judul_koleksi ?? row.JUDUL_KOLEKSI ?? "",
        pengarang: row.pengarang ?? row.PENGARANG ?? "",
        penerbit: row.penerbit ?? row.PENERBIT ?? "",
        tahun: row.tahun ?? row.TAHUN ?? "",
        tglMasukKoleksi: row.tgl_masuk_koleksi ?? row.TGL_MASUK_KOLEKSI ?? "",
        jumlahEksemplar: totalCopy,
        availableCopy,
        jumlahHalaman: row.jumlah_halaman ?? row.JUMLAH_HALAMAN ?? "",
        ukuranBuku: row.ukuran_buku ?? row.UKURAN_BUKU ?? "",
        bibliografi: row.bibliografi ?? row.BIBLIOGRAFI ?? "",
        indeksAwalAkhir: row.indeks_awal_akhir ?? row.INDEKS_AWAL_AKHIR ?? "",
        keteranganBuku: row.keterangan_buku ?? row.KETERANGAN_BUKU ?? "",
        noRakBuku: row.no_rak_buku ?? row.NO_RAK_BUKU ?? "",
        coverUrl: resolveCoverUrl(row.link_cover_buku ?? row.LINK_COVER_BUKU ?? ""),
        isDelete,
        statusLabel: isDelete ? "Tidak Aktif" : availableCopy > 0 ? "Tersedia" : "Kosong",
        raw: row,
    };
};

export const formFromBukuRow = (row = {}) => ({
    isbn: row.isbn ?? "",
    kategoriIds: Array.isArray(row.kategoriIds) ? row.kategoriIds : [],
    judulKoleksi: row.judulKoleksi ?? "",
    pengarang: row.pengarang ?? "",
    penerbit: row.penerbit ?? "",
    tahun: String(row.tahun ?? ""),
    tglMasukKoleksi: row.tglMasukKoleksi ? String(row.tglMasukKoleksi).slice(0, 10) : "",
    jumlahEksemplar: String(row.jumlahEksemplar ?? "0"),
    jumlahHalaman: String(row.jumlahHalaman ?? ""),
    ukuranBuku: row.ukuranBuku ?? "",
    bibliografi: row.bibliografi ?? "",
    indeksAwalAkhir: String(row.indeksAwalAkhir ?? ""),
    keteranganBuku: row.keteranganBuku ?? "",
    noRakBuku: row.noRakBuku ?? "",
    coverFile: null,
    coverUrl: resolveCoverUrl(row.coverUrl ?? ""),
    removeCover: false,
    isDelete: Boolean(row.isDelete),
});

export const buildBukuPayload = (form, mode = "create") => ({
    ...(mode === "create" ? { ISBN: form.isbn.trim() } : {}),
    ID_REF_KOLEKSI: form.kategoriIds.map(Number).filter(Boolean),
    JUDUL_KOLEKSI: form.judulKoleksi.trim(),
    PENGARANG: form.pengarang.trim() || null,
    PENERBIT: form.penerbit.trim() || null,
    TAHUN: form.tahun.trim() || null,
    TGL_MASUK_KOLEKSI: form.tglMasukKoleksi || null,
    JUMLAH_EKSEMPLAR: form.jumlahEksemplar === "" ? null : Number(form.jumlahEksemplar),
    JUMLAH_HALAMAN: form.jumlahHalaman === "" ? null : Number(form.jumlahHalaman),
    UKURAN_BUKU: form.ukuranBuku.trim() || null,
    BIBLIOGRAFI: form.bibliografi.trim() || null,
    INDEKS_AWAL_AKHIR: form.indeksAwalAkhir === "" ? null : Number(form.indeksAwalAkhir),
    KETERANGAN_BUKU: form.keteranganBuku.trim() || null,
    NO_RAK_BUKU: form.noRakBuku.trim() || null,
    COVER_BUKU: form.coverFile,
    REMOVE_COVER_BUKU: form.removeCover ? 1 : 0,
    IS_DELETE: form.isDelete ? 1 : 0,
});

export const getBukuValidationMessage = (form, mode = "create") => {
    if (mode === "create" && !form.isbn.trim()) return "ISBN wajib diisi.";
    if (form.kategoriIds.length === 0) return "Kategori buku wajib dipilih.";
    if (!form.judulKoleksi.trim()) return "Judul buku wajib diisi.";
    if (form.tahun.trim() && !/^\d{4}$/.test(form.tahun.trim())) {
        return "Tahun terbit harus 4 digit angka.";
    }
    if (form.jumlahEksemplar !== "" && (!/^\d+$/.test(String(form.jumlahEksemplar)) || Number(form.jumlahEksemplar) < 0)) {
        return "Jumlah eksemplar harus berupa angka bulat minimal 0.";
    }
    if (form.jumlahHalaman !== "" && (!/^\d+$/.test(String(form.jumlahHalaman)) || Number(form.jumlahHalaman) < 0)) {
        return "Jumlah halaman harus berupa angka bulat minimal 0.";
    }
    if (form.ukuranBuku.trim().length > 25) {
        return "Ukuran buku maksimal 25 karakter.";
    }
    if (form.indeksAwalAkhir !== "" && (!/^\d+$/.test(String(form.indeksAwalAkhir)) || Number(form.indeksAwalAkhir) < 0)) {
        return "Indeks awal/akhir harus berupa angka bulat minimal 0.";
    }

    return "";
};

export const mapKategoriOption = (row = {}) => ({
    value: String(row.id_ref_koleksi ?? row.ID_REF_KOLEKSI ?? row.idRefKoleksi ?? ""),
    label: `${row.no_kategori_buku ?? row.NO_KATEGORI_BUKU ?? row.noKategoriBuku ?? "-"} - ${row.deskripsi_kategori ?? row.DESKRIPSI_KATEGORI ?? row.deskripsiKategori ?? "-"}`,
});

export const mapCopyRow = (row = {}) => ({
    idCpKoleksi: row.id_cp_koleksi ?? row.ID_CP_KOLEKSI ?? "",
    isbn: row.isbn ?? row.ISBN ?? "",
    statusBuku: row.status_buku ?? row.STATUS_BUKU ?? "",
    copyKe: row.copy_ke ?? row.COPY_KE ?? "",
    jumlahPeminjaman: Number(row.jumlah_peminjaman ?? row.JUMLAH_PEMINJAMAN ?? 0),
    jumlahBooking: Number(row.jumlah_booking ?? row.JUMLAH_BOOKING ?? 0),
    jumlahPemusnahan: Number(row.jumlah_pemusnahan ?? row.JUMLAH_PEMUSNAHAN ?? 0),
    isTransactionLocked: ["dibooking", "booked", "booking", "dipinjam"].includes(
        String(row.status_buku ?? row.STATUS_BUKU ?? "").trim().toLowerCase(),
    ),
    isDeleteLocked: Number(row.jumlah_peminjaman ?? row.JUMLAH_PEMINJAMAN ?? 0) > 0
        || Number(row.jumlah_booking ?? row.JUMLAH_BOOKING ?? 0) > 0
        || Number(row.jumlah_pemusnahan ?? row.JUMLAH_PEMUSNAHAN ?? 0) > 0,
    isPemusnahanLocked: Number(row.jumlah_pemusnahan ?? row.JUMLAH_PEMUSNAHAN ?? 0) > 0,
});
