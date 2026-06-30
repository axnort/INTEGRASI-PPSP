const API_URL =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    "http://127.0.0.1:8000/api";

const headers = (hasBody = false) => ({
    Accept: "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    ...(hasBody ? { "Content-Type": "application/json" } : {}),
});

const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...headers(Boolean(options.body)),
            ...options.headers,
        },
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || payload?.status === false) {
        throw new Error(payload?.message || "Terjadi kesalahan saat menghubungkan ke server.");
    }

    return payload;
};

const requestBlob = async (path, params = {}) => {
    const response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
        headers: {
            Accept: "application/pdf",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });

    if (!response.ok) {
        const text = await response.text().catch(() => "");
        let message = "Gagal mengunduh laporan peminjaman.";

        try {
            message = JSON.parse(text)?.message || message;
        } catch {
            if (text) message = text;
        }

        throw new Error(message);
    }

    const contentDisposition = response.headers.get("content-disposition") || "";
    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);

    return {
        blob: await response.blob(),
        filename: filenameMatch?.[1] || "laporan-peminjaman.pdf",
    };
};

const unwrapData = (payload) => payload?.data?.data ?? payload?.data ?? payload;

const buildQuery = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (Array.isArray(value)) {
            value.forEach((item) => {
                if (item !== "" && item !== null && item !== undefined) {
                    query.append(key, item);
                }
            });
            return;
        }

        if (value !== "" && value !== null && value !== undefined) {
            query.set(key, value);
        }
    });

    const value = query.toString();
    return value ? `?${value}` : "";
};

const normalizeCopy = (item = {}) => {
    const buku = item.buku ?? item.mst_koleksi_buku ?? null;
    const laporan = item.laporan ?? item.mst_koleksi_laporan ?? null;

    return {
        ID_CP_KOLEKSI: item.ID_CP_KOLEKSI ?? item.id_cp_koleksi,
        STATUS_BUKU: item.STATUS_BUKU ?? item.status_buku,
        ISBN: item.ISBN ?? item.isbn ?? buku?.isbn ?? null,
        active_booking: item.active_booking ?? item.ACTIVE_BOOKING ?? null,
        can_borrow: item.can_borrow ?? item.CAN_BORROW ?? true,
        borrow_status_label: item.borrow_status_label ?? item.BORROW_STATUS_LABEL ?? item.status_buku ?? item.STATUS_BUKU,
        mst_koleksi_buku: buku
            ? {
                ISBN: buku.ISBN ?? buku.isbn,
                JUDUL_KOLEKSI: buku.JUDUL_KOLEKSI ?? buku.judul_koleksi,
                PENGARANG: buku.PENGARANG ?? buku.pengarang,
                PENERBIT: buku.PENERBIT ?? buku.penerbit,
                TAHUN: buku.TAHUN ?? buku.tahun,
                NO_RAK_BUKU: buku.NO_RAK_BUKU ?? buku.no_rak_buku,
            }
            : null,
        mst_koleksi_laporan: laporan
            ? {
                ID_MST_LAPORAN: laporan.ID_MST_LAPORAN ?? laporan.id_mst_laporan,
                ID_PKL_SISWA: laporan.ID_PKL_SISWA ?? laporan.id_pkl_siswa,
                pkl_siswa: {
                    ID_PKL_SISWA: laporan.ID_PKL_SISWA ?? laporan.id_pkl_siswa,
                    JUDUL_LAPORAN_PKL:
                        laporan.JUDUL_LAPORAN_PKL ??
                        laporan.judul_laporan ??
                        laporan.pkl_siswa?.JUDUL_LAPORAN_PKL,
                },
            }
            : null,
    };
};

export const getPeminjamanEntries = async (params = {}) => {
    try {
        const payload = await request(`/peminjaman${buildQuery(params)}`);
        const data = unwrapData(payload);
        return Array.isArray(data) ? data : [];
    } catch (error) {
        if (error.message === "Data peminjaman tidak ditemukan.") {
            return [];
        }

        throw error;
    }
};

export const createPeminjaman = (data) =>
    request("/peminjaman", {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updatePeminjaman = (id, data) =>
    request(`/peminjaman/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });

export const cancelPeminjaman = (id) =>
    request(`/peminjaman/${id}`, { method: "DELETE" });

export const downloadPeminjamanPdf = (params = {}) =>
    requestBlob("/laporan/peminjaman", params);

export const searchSiswaByNISN = async (nisn) => {
    const payload = await request(`/peminjaman/anggota/siswa/${encodeURIComponent(nisn)}`);
    return { ...payload, data: unwrapData(payload) };
};

export const searchKaryawanByNIP = async (nip) => {
    const payload = await request(`/peminjaman/anggota/karyawan/${encodeURIComponent(nip)}`);
    const data = unwrapData(payload);

    return {
        ...payload,
        data: {
            ...data,
            NIP_KARYAWAN: data?.NIP_KARYAWAN ?? data?.nip_karyawan,
            NAMA_KARYAWAN: data?.NAMA_KARYAWAN ?? data?.nama_karyawan,
        },
    };
};

export const searchKoleksi = async (search, params = {}) => {
    const payload = await request(
        `/peminjaman/koleksi/search${buildQuery({
            search,
            for_peminjaman: 1,
            ...params,
            limit: 10,
        })}`,
    );
    const data = unwrapData(payload);
    const copies = (Array.isArray(data) ? data : []).map(normalizeCopy);

    return {
        ...payload,
        data: copies.map((copy) => ({
            copy_id: copy.ID_CP_KOLEKSI,
            status: copy.STATUS_BUKU,
            can_borrow: copy.can_borrow,
            borrow_status_label: copy.borrow_status_label,
            collection_type: copy.mst_koleksi_laporan ? "laporan" : "buku",
            isbn: copy.ISBN,
            report_id: copy.mst_koleksi_laporan?.ID_MST_LAPORAN,
            pkl_student_id: copy.mst_koleksi_laporan?.ID_PKL_SISWA,
            active_booking: copy.active_booking,
            title:
                copy.mst_koleksi_buku?.JUDUL_KOLEKSI ??
                copy.mst_koleksi_laporan?.pkl_siswa?.JUDUL_LAPORAN_PKL ??
                "-",
            author: copy.mst_koleksi_buku?.PENGARANG ?? "-",
            publisher: copy.mst_koleksi_buku?.PENERBIT ?? "-",
            year: copy.mst_koleksi_buku?.TAHUN ?? "-",
            rack: copy.mst_koleksi_buku?.NO_RAK_BUKU ?? "-",
        })),
    };
};

export const searchByCopyId = async (copyId, params = {}) => {
    const payload = await request(
        `/peminjaman/koleksi/search${buildQuery({
            copy_id: copyId,
            for_peminjaman: 1,
            ...params,
            limit: 1,
        })}`,
    );
    const data = unwrapData(payload);
    const copy = Array.isArray(data) ? data[0] : data;

    if (!copy) {
        throw new Error("Koleksi tidak tersedia untuk peminjaman.");
    }

    return { ...payload, data: normalizeCopy(copy) };
};
