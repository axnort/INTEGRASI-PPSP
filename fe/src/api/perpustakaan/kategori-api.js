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
        error.data = payload?.data;
        error.status = response.status;
        throw error;
    }

    return payload;
};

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

export const getKategoriBuku = async (params = {}) => {
    try {
        const payload = await request(`/ref-koleksi${buildQuery(params)}`);
        const data = unwrapData(payload);
        return Array.isArray(data) ? data : [];
    } catch (error) {
        if (String(error.message || "").includes("tidak ditemukan")) {
            return [];
        }

        throw error;
    }
};

export const createKategoriBuku = (data) =>
    request("/ref-koleksi", {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateKategoriBuku = (id, data) =>
    request(`/ref-koleksi/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });

export const deleteKategoriBuku = (id) =>
    request(`/ref-koleksi/${id}`, { method: "DELETE" });
