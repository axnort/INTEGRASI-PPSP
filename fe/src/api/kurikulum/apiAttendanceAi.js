import { getHeaders, requestKurikulumBase } from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const handleResponse = async (response) => {
    const data = await response.json();

    if (!response.ok || data.status === false) {
        const error = new Error(data.message || "Terjadi kesalahan sistem.");
        error.data = data;
        throw error;
    }

    return data;
};

export async function detectAttendanceAi(formData) {
    const response = await fetch(`${API_URL}/attendance-ai/detect`, {
        method: "POST",
        headers: getHeaders(false),
        body: formData,
    });
    return handleResponse(response);
}

export const fetchAttendanceAiSession = (id) =>
    requestKurikulumBase("/attendance-ai", `/show/${id}`);

export const confirmAttendanceAiSession = (id) =>
    requestKurikulumBase("/attendance-ai", `/show/${id}/confirm`, {
        method: "PATCH",
    });

export const cancelAttendanceAiSession = (id) =>
    requestKurikulumBase("/attendance-ai", `/show/${id}/cancel`, {
        method: "PATCH",
    });

export async function fetchAttendanceAiImageBlob(id) {
    const response = await fetch(`${API_URL}/attendance-ai/show/${id}/image`, {
        method: "GET",
        headers: getHeaders(),
    });
    if (!response.ok) {
        throw new Error("Gagal mengambil preview gambar.");
    }
    return response.blob();
}
