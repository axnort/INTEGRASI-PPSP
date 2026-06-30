import { requestKurikulumBase, getHeaders } from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const PATH = "/presensi-siswa";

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

export const fetchRekapPresensiKelasWali = (params = {}) =>
    requestKurikulumBase("", `${PATH}/wali-kelas/rekap${buildQueryString(params)}`);

export const exportRekapPresensiKelasWali = async (params = {}) => {
    const response = await fetch(`${API_URL}${PATH}/wali-kelas/rekap${buildQueryString({ ...params, export: "excel" })}`, {
        headers: getHeaders(false),
    });

    if (!response.ok) {
        let message = "Gagal mengunduh rekap presensi kelas.";
        try {
            const data = await response.json();
            message = data?.message || message;
        } catch {
            message = response.statusText || message;
        }
        throw new Error(message);
    }

    return response;
};

export const fetchRekapPresensiSiswaKelas = (idSiswaKelas, params = {}) =>
    requestKurikulumBase("", `${PATH}/wali-kelas/siswa/${idSiswaKelas}/rekap${buildQueryString(params)}`);

export const getDetailPresensiSiswa = (idSiswaKelas, params = {}) =>
    requestKurikulumBase("", `${PATH}/show/${idSiswaKelas}${buildQueryString(params)}`);

export const fetchPresensiSiswaDetail = async (params = {}) => {
    const response = await fetch(`${API_URL}/siswa${PATH}/siswa/detail-mapel${buildQueryString(params)}`, {
        headers: {
            Authorization: `Bearer ${localStorage.getItem("siswa_token")}`,
            Accept: "application/json",
        },
    });

    const data = await response.json();

    if (!response.ok || data.status === false) {
        const error = new Error(data.message || "Terjadi kesalahan sistem.");
        error.data = data;
        throw error;
    }

    return data;
};
