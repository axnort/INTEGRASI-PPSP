import {
    getHeaders,
    normalizeResponse,
    requestKurikulumBase,
} from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const PATH = "/kurikulum";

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

export const fetchKurikulum = async (params = {}) => {
    const response = await requestKurikulumBase(PATH, buildQueryString(params));
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchKurikulum = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase(PATH, `/search${buildQueryString({
        ...params,
        keyword,
    })}`);

    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const getKurikulumById = (id) => requestKurikulumBase(PATH, `/show/${id}`);

export const createKurikulum = (payload) =>
    requestKurikulumBase(PATH, "/create", {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const updateKurikulum = (id, payload) =>
    requestKurikulumBase(PATH, `/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });

export const deleteKurikulum = (id) =>
    requestKurikulumBase(PATH, `/delete/${id}`, {
        method: "DELETE",
    });

export const validateKurikulum = (id, payload) =>
    requestKurikulumBase(PATH, `/validate/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });


export const exportKurikulum = async (params = {}) => {
    const queryString = buildQueryString(params);
    const response = await fetch(`${API_URL}${PATH}/export${queryString}`, {
        headers: getHeaders(false),
    });

    if (!response.ok) {
        let message = "Gagal mengunduh kurikulum.";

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
