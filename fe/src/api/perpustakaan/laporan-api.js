const API_URL =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    "http://127.0.0.1:8000/api";

const authHeaders = (hasJsonBody = false) => ({
    Accept: "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    ...(hasJsonBody ? { "Content-Type": "application/json" } : {}),
});

const unwrapData = (payload) => payload?.data?.data ?? payload?.data ?? payload;

const buildQuery = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
            query.set(key, typeof value === "boolean" ? (value ? "1" : "0") : value);
        }
    });

    const value = query.toString();
    return value ? `?${value}` : "";
};

const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...authHeaders(Boolean(options.body)),
            ...options.headers,
        },
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || payload?.status === false) {
        const error = new Error(payload?.message || "Terjadi kesalahan saat menghubungkan ke server.");
        error.data = payload?.data;
        error.status = response.status;
        throw error;
    }

    return payload;
};

export const getLaporan = async (params = {}) => {
    const payload = await request(`/koleksi-laporan${buildQuery(params)}`);
    const data = unwrapData(payload);
    return Array.isArray(data) ? data : [];
};

export const getDetailLaporan = async (id) => {
    const payload = await request(`/koleksi-laporan/${id}`);
    return unwrapData(payload);
};

export const getPklSiswaLaporanOptions = async () => {
    const payload = await request("/koleksi-laporan/pkl-siswa-options");
    const data = unwrapData(payload);
    return Array.isArray(data) ? data : [];
};

export const createLaporan = (data) =>
    request("/koleksi-laporan", {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateLaporan = (id, data) =>
    request(`/koleksi-laporan/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });

export const deleteLaporan = (id) =>
    request(`/koleksi-laporan/${id}`, { method: "DELETE" });

export const getCopyLaporan = async (id) => {
    const payload = await request(`/koleksi-laporan/${id}/copy`);
    const data = unwrapData(payload);
    return Array.isArray(data) ? data : [];
};

export const createCopyLaporan = (id, data) =>
    request(`/koleksi-laporan/${id}/copy`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateCopyLaporan = (id, data) =>
    request(`/koleksi-copy/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });

export const deleteCopyLaporan = (id) =>
    request(`/koleksi-copy/${id}`, { method: "DELETE" });
