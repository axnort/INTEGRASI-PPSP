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

const extractFilename = (contentDisposition, defaultFilename) => {
    if (!contentDisposition) return defaultFilename;

    const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
    if (utf8Match?.[1]) return decodeURIComponent(utf8Match[1]);

    const filenameMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
    return filenameMatch?.[1] ? filenameMatch[1].replace(/['"]/g, "") : defaultFilename;
};

const buildQuery = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
            if (Array.isArray(value)) {
                value.forEach((item) => {
                    if (item !== "" && item !== null && item !== undefined) {
                        query.append(`${key}[]`, item);
                    }
                });
                return;
            }

            query.set(key, typeof value === "boolean" ? (value ? "1" : "0") : value);
        }
    });

    const value = query.toString();
    return value ? `?${value}` : "";
};

const request = async (path, options = {}) => {
    const isFormData = options.body instanceof FormData;
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...authHeaders(Boolean(options.body) && !isFormData),
            ...options.headers,
        },
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || payload?.status === false) {
        const error = new Error(payload?.message || "Terjadi kesalahan saat menghubungkan ke server.");
        error.data = payload?.data;
        error.errors = payload?.errors;
        error.payload = payload;
        error.status = response.status;
        throw error;
    }

    return payload;
};

const requestBlob = async (path, params = {}, defaultFilename = "download") => {
    const response = await fetch(`${API_URL}${path}${buildQuery(params)}`, {
        headers: authHeaders(false),
    });

    if (!response.ok) {
        const text = await response.text().catch(() => "");
        let message = "Gagal mengunduh file.";

        try {
            message = JSON.parse(text)?.message || message;
        } catch {
            if (text) message = text;
        }

        const error = new Error(message);
        error.status = response.status;
        throw error;
    }

    return {
        blob: await response.blob(),
        filename: extractFilename(response.headers.get("content-disposition"), defaultFilename),
    };
};

const requestBlobJson = async (path, body = {}, defaultFilename = "download") => {
    const response = await fetch(`${API_URL}${path}`, {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify(body),
    });

    if (!response.ok) {
        const text = await response.text().catch(() => "");
        let message = "Gagal mengunduh file.";

        try {
            message = JSON.parse(text)?.message || message;
        } catch {
            if (text) message = text;
        }

        const error = new Error(message);
        error.status = response.status;
        throw error;
    }

    return {
        blob: await response.blob(),
        filename: extractFilename(response.headers.get("content-disposition"), defaultFilename),
    };
};

const downloadBlob = ({ blob, filename }) => {
    const downloadUrl = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = downloadUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(downloadUrl);
};

const buildBookBody = (data = {}, method = "POST") => {
    if (data.COVER_BUKU instanceof File) {
        const formData = new FormData();

        Object.entries(data).forEach(([key, value]) => {
            if (value === undefined || value === null || value === "") return;

            if (Array.isArray(value)) {
                value.forEach((item) => formData.append(`${key}[]`, item));
                return;
            }

            formData.append(key, value);
        });

        if (method !== "POST") {
            formData.append("_method", method);
        }

        return formData;
    }

    return JSON.stringify(data);
};

export const getBuku = async (params = {}) => {
    const payload = await request(`/koleksi-buku${buildQuery(params)}`);
    const data = unwrapData(payload);
    return Array.isArray(data) ? data : [];
};

export const getDetailBuku = async (isbn) => {
    const payload = await request(`/koleksi-buku/${encodeURIComponent(isbn)}`);
    return unwrapData(payload);
};

export const createBuku = (data) =>
    request("/koleksi-buku", {
        method: "POST",
        body: buildBookBody(data),
    });

export const updateBuku = (isbn, data) => {
    const body = buildBookBody(data, "PUT");

    return request(`/koleksi-buku/${encodeURIComponent(isbn)}`, {
        method: body instanceof FormData ? "POST" : "PUT",
        body,
    });
};

export const deleteBuku = (isbn) =>
    request(`/koleksi-buku/${encodeURIComponent(isbn)}`, { method: "DELETE" });

export const getCopyBuku = async (isbn) => {
    const payload = await request(`/koleksi-buku/${encodeURIComponent(isbn)}/copy`);
    const data = unwrapData(payload);
    return Array.isArray(data) ? data : [];
};

export const createCopyBuku = (isbn, data) =>
    request(`/koleksi-buku/${encodeURIComponent(isbn)}/copy`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateCopyBuku = (id, data) =>
    request(`/koleksi-copy/${id}`, {
        method: "PUT",
        body: JSON.stringify(data),
    });

export const deleteCopyBuku = (id) =>
    request(`/koleksi-copy/${id}`, { method: "DELETE" });

export const exportBukuExcel = (params = {}) =>
    requestBlob("/koleksi-buku/export", params, "master-buku.xlsx");

export const exportBukuPdf = (params = {}) =>
    requestBlob("/koleksi-buku/export-pdf", params, "master-buku-print.pdf");

export const downloadTemplateImportBukuExcel = () =>
    requestBlob("/koleksi-buku/import-template", {}, "template-import-master-buku.xlsx");

export const downloadInventarisasiBukuPdf = (params = {}) =>
    requestBlob("/laporan/inventarisasi-buku-pdf", params, "laporan-inventarisasi-buku.pdf");

export const getBarcodeBukuData = async (params = {}) => {
    const payload = await request(`/koleksi-buku/barcode-data${buildQuery(params)}`);
    return unwrapData(payload);
};

export const downloadBarcodeBukuPdf = (params = {}, barcodes = null) => {
    if (barcodes) {
        return requestBlobJson("/koleksi-buku/barcode-pdf", {
            ...params,
            barcodes,
        }, "barcode-buku.pdf");
    }

    return requestBlob("/koleksi-buku/barcode-pdf", params, "barcode-buku.pdf");
};

export const importBukuExcel = async (file) => {
    const formData = new FormData();
    formData.append("file", file);

    const payload = await request("/koleksi-buku/import", {
        method: "POST",
        body: formData,
    });

    return unwrapData(payload);
};

export { downloadBlob };
