import {
    getHeaders,
    normalizeResponse,
    requestKurikulumBase,
} from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const PATH = "/tp";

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

export const fetchTujuanPembelajaran = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchTujuanPembelajaran = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        ...params,
        keyword,
    })}`);

    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const getTujuanPembelajaranById = (id) =>
    requestKurikulumBase("", `${PATH}/show/${id}`);

export const createTujuanPembelajaran = (payload) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const updateTujuanPembelajaran = (id, payload) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });

export const deleteTujuanPembelajaran = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const exportTujuanPembelajaran = async (params = {}) => {
    const response = await fetch(`${API_URL}${PATH}/export${buildQueryString(params)}`, {
        headers: getHeaders(false),
    });

    if (!response.ok) {
        let message = "Gagal mengunduh data tujuan pembelajaran.";
        try {
            const data = await response.json();
            message = data?.errors || data?.message || message;
        } catch {
            message = response.statusText || message;
        }
        throw new Error(message);
    }

    return response;
};

export const fetchTp = fetchTujuanPembelajaran;
export const searchTp = searchTujuanPembelajaran;
export const fetchTpById = getTujuanPembelajaranById;
export const createTp = createTujuanPembelajaran;
export const updateTp = updateTujuanPembelajaran;
export const deleteTp = deleteTujuanPembelajaran;
export const exportTp = exportTujuanPembelajaran;
