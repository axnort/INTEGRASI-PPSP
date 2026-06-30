export const catalogTypeOptions = [
    { value: "buku", label: "Buku" },
    { value: "laporan", label: "Laporan PKL" },
];

export const catalogStatusOptions = [
    { value: "", label: "Semua Status" },
    { value: "tersedia", label: "Tersedia" },
    { value: "kosong", label: "Kosong" },
];

export const bookSortOptions = [
    { value: "judul", label: "Judul" },
    { value: "pengarang", label: "Pengarang" },
    { value: "kategori", label: "Kategori" },
    { value: "stok", label: "Stok" },
    { value: "isbn", label: "ISBN" },
];

export const reportSortOptions = [
    { value: "judul", label: "Judul Laporan" },
    { value: "status", label: "Status PKL" },
    { value: "stok", label: "Stok" },
    { value: "id", label: "ID Laporan" },
];

export const sortDirectionOptions = [
    { value: "asc", label: "A-Z" },
    { value: "desc", label: "Z-A" },
];

const getApiOrigin = () => {
    const apiUrl = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

    try {
        const parsedUrl = new URL(apiUrl, window.location.origin);
        return `${parsedUrl.protocol}//${parsedUrl.host}`;
    } catch {
        return "";
    }
};

export const resolveMediaUrl = (value) => {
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

const resolveReportUrl = (value) => {
    const normalizedValue = String(value ?? "").trim();

    if (!normalizedValue || normalizedValue === "-") return "";
    if (/^(https?:)?\/\//i.test(normalizedValue)) {
        return normalizedValue.startsWith("//") ? `https:${normalizedValue}` : normalizedValue;
    }

    if (/^(www\.|drive\.google\.com|docs\.google\.com)/i.test(normalizedValue)) {
        return `https://${normalizedValue}`;
    }

    return resolveMediaUrl(normalizedValue);
};

export const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
};

export const mapCatalogItem = (row = {}) => ({
    id: row.id ?? "",
    type: row.type ?? "buku",
    idCpKoleksi: row.id_cp_koleksi ?? "",
    title: row.title ?? "-",
    author: row.author ?? "-",
    category: row.category ?? "-",
    status: row.status ?? "-",
    availableCopy: Number(row.available_copy_count ?? 0),
    totalCopy: Number(row.total_copy_count ?? 0),
    location: row.location ?? "-",
    coverUrl: resolveMediaUrl(row.cover_url ?? ""),
    reportUrl: resolveReportUrl(row.report_url ?? row.raw?.link_laporan_pkl ?? ""),
    description: row.description ?? "",
    raw: row.raw ?? {},
});

export const mapBookingItem = (row = {}) => ({
    id: row.id ?? "",
    idCpKoleksi: row.id_cp_koleksi ?? "",
    type: row.type ?? "buku",
    title: row.title ?? "-",
    author: row.author ?? "-",
    category: row.category ?? "-",
    statusBooking: row.status_booking ?? "-",
    statusBuku: row.status_buku ?? "-",
    tglBooking: row.tgl_booking ?? "",
    waktuAmbil: row.waktu_ambil ?? "",
    coverUrl: resolveMediaUrl(row.cover_url ?? ""),
});

export const normalizePagedResponse = (payload = {}) => ({
    items: Array.isArray(payload.items) ? payload.items : [],
    meta: payload.meta ?? {
        current_page: 1,
        per_page: 10,
        total: 0,
        last_page: 1,
    },
});
