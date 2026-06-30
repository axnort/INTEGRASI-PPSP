import { normalizeResponse, requestKurikulumBase } from "./api.js";

const PATH = "/koleksi-laporan-pkl";
const PKL_SISWA_PATH = "/pklSiswa";

const buildQueryString = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            query.set(key, value);
        }
    });

    const queryString = query.toString();
    return queryString ? `?${queryString}` : "";
};

export const fetchKoleksiLaporan = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchDataById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);

export const fetchKoleksiLaporanPeriodeOptions = () => requestKurikulumBase("", `${PATH}/periode-options`);

export const deleteKoleksiLaporan = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const fetchPKLProgramOptions = () => requestKurikulumBase("", `${PKL_SISWA_PATH}/program-options`);

export const exportLaporanTerverifikasiPKL = async (params = {}) => {
    const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
    const queryString = buildQueryString(params);
    const response = await fetch(`${API_URL}${PKL_SISWA_PATH}/export-laporan-terverifikasi${queryString}`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });

    if (!response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            const errorData = await response.json();
            throw new Error(errorData.message || "Gagal mengunduh rekap nilai PKL.");
        } else {
            throw new Error("Terjadi kesalahan saat mengunduh rekap nilai PKL.");
        }
    }

    const blob = await response.blob();
    return {
        data: blob,
        headers: {
            "content-disposition": response.headers.get("content-disposition"),
        },
    };
};
