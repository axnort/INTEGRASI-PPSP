import {
    getHeaders,
    normalizeResponse,
    requestKurikulumBase,
} from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const PATH = "/raport";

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

export const fetchDaftarSiswa = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/daftar-siswa${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchDaftarSiswa = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/daftar-siswa${buildQueryString({
        ...params,
        keyword,
    })}`);

    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchKelolaNilaiSiswa = (idSiswaKelas, params = {}) =>
    requestKurikulumBase("", `${PATH}/kelola-nilai/${idSiswaKelas}${buildQueryString(params)}`);

export const generateCatatanPerkembanganSuggestion = (idSiswaKelas, payload) =>
    requestKurikulumBase("", `${PATH}/generate-catatan/${idSiswaKelas}`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const saveDraftKelolaNilai = (idSiswaKelas, payload) =>
    requestKurikulumBase("", `${PATH}/draft-wali-kelas/${idSiswaKelas}`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const verifyDraftKelolaNilai = (idSiswaKelas, payload) =>
    requestKurikulumBase("", `${PATH}/verifikasi-wali-kelas/${idSiswaKelas}`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const fetchRekapNilaiAkademik = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/rekap-nilai-akademik${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const exportRekapNilaiAkademik = async (params = {}) => {
    const response = await fetch(`${API_URL}${PATH}/rekap-nilai-akademik${buildQueryString({ ...params, export: "excel" })}`, {
        headers: getHeaders(false),
    });

    if (!response.ok) {
        let message = "Gagal mengunduh rekap nilai akademik.";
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

export const downloadCetakRapor = async (idSiswaKelas, params = {}) => {
    const response = await fetch(`${API_URL}${PATH}/unduh/${idSiswaKelas}${buildQueryString(params)}`, {
        headers: getHeaders(false),
    });

    if (!response.ok) {
        let message = "Gagal mengunduh rapor siswa.";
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
