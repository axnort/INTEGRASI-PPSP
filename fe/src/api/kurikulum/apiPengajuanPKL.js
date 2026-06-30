import { requestKurikulumBase } from "./api.js";

const PATH = "/siswa/pengajuan-siswa-pkl";

export const fetchPendaftaran = () => requestKurikulumBase("", `${PATH}/me`);

export const createPendaftaran = (data) =>
    requestKurikulumBase("", `${PATH}/submit`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updatePendaftaran = (id, data) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deletePendaftaran = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const fetchLaporan = () => requestKurikulumBase("", `${PATH}/laporan/me`);

export const submitLaporan = (data) =>
    requestKurikulumBase("", `${PATH}/laporan/submit`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateLaporan = (id, data) =>
    requestKurikulumBase("", `${PATH}/laporan/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const exportFormatPenilaianPKL = async () => {
    const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
    const token = localStorage.getItem("siswa_token") || localStorage.getItem("token");
    const response = await fetch(`${API_URL}${PATH}/laporan/export`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
        },
    });

    if (!response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            const errData = await response.json();
            throw new Error(errData.message || "Gagal mengunduh format penilaian.");
        }
        throw new Error("Gagal mengunduh format penilaian PKL.");
    }

    const blob = await response.blob();
    const contentDisposition = response.headers.get("content-disposition");
    return {
        data: blob,
        headers: {
            "content-disposition": contentDisposition,
        },
    };
};
