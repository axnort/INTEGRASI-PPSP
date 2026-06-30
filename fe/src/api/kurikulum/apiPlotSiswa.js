import { normalizeResponse, requestKurikulumBase } from "./api.js";

const PATH = "/pembagian-siswa";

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

export const fetchPlotSiswaOptions = () => requestKurikulumBase("", `${PATH}/form-options`);

export const exportLaporanPenempatanPKL = async (params = {}) => {
    const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
    const queryString = buildQueryString(params);
    const response = await fetch(`${API_URL}${PATH}/export-laporan-penempatan${queryString}`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
    });

    if (!response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            const errorData = await response.json();
            throw new Error(errorData.message || "Gagal mengunduh laporan penempatan.");
        } else {
            throw new Error("Terjadi kesalahan saat mengunduh laporan penempatan.");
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
