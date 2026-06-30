const API_URL =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    "http://127.0.0.1:8000/api";

const authHeaders = () => ({
    Accept: "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const buildQuery = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
            query.set(key, value);
        }
    });

    const value = query.toString();
    return value ? `?${value}` : "";
};

const extractFilename = (contentDisposition, defaultFilename) => {
    if (!contentDisposition) return defaultFilename;

    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1]);

    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
    return filenameMatch?.[1] ? filenameMatch[1].replace(/['"]/g, "") : defaultFilename;
};

const request = async (path) => {
    const response = await fetch(`${API_URL}${path}`, {
        headers: authHeaders(),
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || payload?.status === false) {
        throw new Error(payload?.message || "Terjadi kesalahan saat menghubungkan ke server.");
    }

    return payload?.data ?? payload;
};

const requestBlob = async (path, params = {}, defaultFilename = "laporan-dashboard-perpustakaan.pdf") => {
    const response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
        headers: authHeaders(),
    });

    if (!response.ok) {
        const text = await response.text().catch(() => "");
        let message = "Gagal mengunduh laporan dashboard perpustakaan.";

        try {
            message = JSON.parse(text)?.message || message;
        } catch {
            if (text) message = text;
        }

        throw new Error(message);
    }

    return {
        blob: await response.blob(),
        filename: extractFilename(response.headers.get("content-disposition"), defaultFilename),
    };
};

export const downloadBlob = ({ blob, filename }) => {
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
};

export const getDashboardPerpustakaan = (params = {}) =>
    request(`/dashboard-perpustakaan${buildQuery(params)}`);

export const downloadDashboardPerpustakaanReport = (jenis, params = {}) =>
    requestBlob(
        `/dashboard-perpustakaan/laporan/${encodeURIComponent(jenis)}`,
        params,
        `laporan-${jenis}.pdf`,
    );
