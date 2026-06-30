import {
    getHeaders,
    normalizeResponse,
    requestKurikulumBase,
} from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const PATH = "/penempatan-siswa";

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

export const fetchSiswaKelas = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchSiswaKelas = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        ...params,
        keyword,
    })}`);

    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const getSiswaKelasById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);

export const createSiswaKelas = (payload) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const updateSiswaKelas = (id, payload) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });

export const deleteSiswaKelas = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const fetchFormOptions = () => requestKurikulumBase("", `${PATH}/form-options`);
