import { normalizeResponse, requestKurikulumBase } from "./api.js";

const getPath = () => {
    const isSiswaPath = window.location.pathname.startsWith('/siswa');
    return isSiswaPath ? "/siswa/mitra-pkl" : "/mitra-pkl";
};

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

export const fetchMitra = async (params = {}) => {
    const response = await requestKurikulumBase("", `${getPath()}${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchMitra = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${getPath()}/search${buildQueryString({
        keyword,
        ...params,
    })}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchDataById = (id) => requestKurikulumBase("", `${getPath()}/show/${id}`);

export const createMitra = (data) =>
    requestKurikulumBase("", `${getPath()}/create`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateMitra = (id, data) =>
    requestKurikulumBase("", `${getPath()}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deleteMitra = (id) =>
    requestKurikulumBase("", `${getPath()}/delete/${id}`, {
        method: "DELETE",
    });

export const verifyMitra = (id, data) =>
    requestKurikulumBase("", `${getPath()}/verify/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const submitPengajuan = (data) =>
    requestKurikulumBase("", `${getPath()}/submitPengajuan`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const fetchStatusPengajuanMitra = async (params = {}) => {
    const response = await requestKurikulumBase("", `${getPath()}/statusPengajuan${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const updatePengajuanMitra = (id, data) =>
    requestKurikulumBase("", `${getPath()}/updatePengajuan/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deletePengajuanMitra = (id) =>
    requestKurikulumBase("", `${getPath()}/cancelPengajuan/${id}`, {
        method: "PATCH",
    });
