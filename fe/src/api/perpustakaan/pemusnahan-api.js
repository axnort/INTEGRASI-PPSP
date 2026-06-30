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

const requestBlob = async (path, params = {}) => {
    const response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
        headers: {
            Accept: "application/pdf",
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });

    if (!response.ok) {
        const text = await response.text().catch(() => "");
        let message = "Gagal mengunduh berita acara pemusnahan.";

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
        filename: filenameMatch?.[1] || "berita-acara-pemusnahan-buku.pdf",
    };
};

export const getPemusnahan = async (params = {}) => {
    const payload = await request(`/pemusnahan${buildQuery(params)}`);
    const data = unwrapData(payload);
    return Array.isArray(data) ? data : [];
};

export const getPemusnahanCandidatesRusak = async () => {
    const payload = await request("/pemusnahan/cek-rusak");
    const data = unwrapData(payload);
    return Array.isArray(data) ? data : [];
};

export const getPemusnahanCandidatesHilang = async () => {
    const payload = await request("/pemusnahan/cek-hilang");
    const data = unwrapData(payload);
    return Array.isArray(data) ? data : [];
};

export const createPemusnahan = (data) =>
    request("/pemusnahan", {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updatePemusnahan = (id, data) =>
    request(`/pemusnahan/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });

export const deletePemusnahan = (id) =>
    request(`/pemusnahan/${id}`, { method: "DELETE" });

export const finishPemusnahan = (id) =>
    updatePemusnahan(id, { IS_DELETE: 1 });

export const downloadPemusnahanBeritaAcara = (ids = []) =>
    requestBlob("/laporan/pemusnahan", { ids: ids.join(",") });
