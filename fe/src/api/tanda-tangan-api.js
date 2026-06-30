const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    Accept: "application/json",
});

const getJsonHeaders = () => {
    const token = localStorage.getItem("token");
    const headers = {
        Accept: "application/json",
        "Content-Type": "application/json",
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    return headers;
};

const parseJsonIfPossible = async (response) => {
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
        return null;
    }
    return response.json();
};

export const uploadTandaTangan = async ({ nip_karyawan, file_tanda_tangan }) => {
    const formData = new FormData();
    formData.append("nip_karyawan", nip_karyawan);
    formData.append("file_tanda_tangan", file_tanda_tangan);

    const res = await fetch(`${API_URL}/tanda-tangan`, {
        method: "POST",
        headers: getHeaders(),
        body: formData,
    });

    const data = await parseJsonIfPossible(res);
    if (!res.ok || (data && data.status === false)) {
        const error = new Error(data?.message || "Gagal menyimpan tanda tangan.");
        error.data = data;
        throw error;
    }
    return data;
};

export const downloadTandaTangan = async (nip_karyawan) => {
    const res = await fetch(`${API_URL}/tanda-tangan/${nip_karyawan}`, {
        method: "GET",
        headers: getHeaders(),
    });

    if (!res.ok) {
        const data = await parseJsonIfPossible(res);
        const error = new Error(data?.message || "Gagal memuat tanda tangan.");
        error.data = data;
        throw error;
    }

    return res.blob();
};

export const deleteTandaTangan = async (nip_karyawan) => {
    const res = await fetch(`${API_URL}/tanda-tangan/${nip_karyawan}`, {
        method: "DELETE",
        headers: getHeaders(),
    });

    const data = await parseJsonIfPossible(res);
    if (!res.ok || (data && data.status === false)) {
        const error = new Error(data?.message || "Gagal menghapus tanda tangan.");
        error.data = data;
        throw error;
    }

    return data;
};

export const validateSignatureToken = async (token) => {
    const res = await fetch(`${API_URL}/signature/validate`, {
        method: "POST",
        headers: getJsonHeaders(),
        body: JSON.stringify({ token }),
    });

    const data = await parseJsonIfPossible(res);
    if (!res.ok) {
        const error = new Error(data?.message || data?.pesan || "Gagal memvalidasi QR Code.");
        error.data = data;
        throw error;
    }

    return data;
};
