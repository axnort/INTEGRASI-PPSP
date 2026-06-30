import {
    getPeminjamanEntries,
    updatePeminjaman,
} from "./peminjaman-api.js";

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
        const error = new Error(payload?.message || "Terjadi kesalahan saat menghubungkan ke server.");
        error.status = response.status;
        throw error;
    }

    return payload;
};

export const getPengembalianCandidates = (params = {}) =>
    getPeminjamanEntries(params);

export const savePengembalian = async (idPeminjaman, data) => {
    try {
        return await request(`/pengembalian/${idPeminjaman}`, {
            method: "PUT",
            body: JSON.stringify({
                STATUS_PENGEMBALIAN: data.STATUS_PENGEMBALIAN ?? "Tidak Aktif",
                STATUS_PEMINJAMAN: data.STATUS_PEMINJAMAN,
                TGL_KEMBALI: data.TGL_KEMBALI,
                TGL_HARUS_KEMBALI: data.TGL_HARUS_KEMBALI,
                KONDISI_BUKU: data.KONDISI_BUKU,
                KETERANGAN_PEMINJAMAN: data.KETERANGAN_PEMINJAMAN,
                METODE_PENYELESAIAN: data.METODE_PENYELESAIAN,
                DENDA_PEMINJAMAN: data.DENDA_PEMINJAMAN,
            }),
        });
    } catch (error) {
        if (error.status !== 404 && !String(error.message || "").toLowerCase().includes("not found")) {
            throw error;
        }

        return updatePeminjaman(idPeminjaman, data);
    }
};

export const cancelPengembalian = async (idPeminjaman, data = {}) => {
    try {
        return await request(`/pengembalian/${idPeminjaman}`, {
            method: "DELETE",
        });
    } catch (error) {
        if (error.status !== 404 && !String(error.message || "").toLowerCase().includes("not found")) {
            throw error;
        }

        return updatePeminjaman(idPeminjaman, {
            TGL_HARUS_KEMBALI: data.TGL_HARUS_KEMBALI,
            TGL_KEMBALI: null,
            STATUS_PEMINJAMAN: "Dipinjam",
            KONDISI_BUKU: null,
            KETERANGAN_PEMINJAMAN: null,
            DENDA_PEMINJAMAN: 0,
        });
    }
};
