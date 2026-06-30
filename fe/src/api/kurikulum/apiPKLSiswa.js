import { normalizeResponse, requestKurikulumBase } from "./api.js";

const PATH = "/pklSiswa";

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

export const fetchPKLSiswa = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchPKLSiswa = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        keyword,
        ...params,
    })}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);

export const createPKLSiswa = (data) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updatePKLSiswa = (id, data) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deletePKLSiswa = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const resetPKLSiswa = (id, data = {}) =>
    requestKurikulumBase("", `${PATH}/reset/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const validasiLaporan = (id, status) =>
    requestKurikulumBase("", `${PATH}/validasi/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ STATUS_PKL_SISWA: status }),
    });

export const verifyLaporan = (id, status) =>
    requestKurikulumBase("", `${PATH}/verify/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ STATUS_PKL_SISWA: status }),
    });

export const downloadTemplateLaporanPKL = async () => {
    const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
    const response = await fetch(`${API_URL}${PATH}/download-template-laporan`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });

    if (!response.ok) {
        throw new Error("Gagal mengunduh template laporan.");
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.style.display = "none";
    a.href = blobUrl;
    a.download = "Template_Laporan_PKL.doc";
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(blobUrl);
    document.body.removeChild(a);
};
