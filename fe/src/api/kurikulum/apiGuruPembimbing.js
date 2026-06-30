import { normalizeResponse, requestKurikulumBase } from "./api.js";

const PATH = "/plotgurupembimbing";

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

export const fetchPembimbing = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchPembimbing = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        keyword,
        ...params,
    })}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchDataById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);

export const addPembimbing = (data) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updatePembimbing = (id, data) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deletePembimbing = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const addSiswaPKL = (data) =>
    requestKurikulumBase("", `${PATH}/add`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const deleteSiswaPKL = (id) =>
    requestKurikulumBase("", `${PATH}/deleteSiswa/${id}`, {
        method: "DELETE",
    });

export const fetchSiswaByGuru = async (id, params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/showSiswa/${id}${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchKaryawan = async (params = {}) => {
    const response = await requestKurikulumBase("/kurikulum", `/karyawan${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 9999);
};

export const fetchKaryawanById = (id) => requestKurikulumBase("/kurikulum", `/karyawan/show/${id}`);

