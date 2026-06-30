import { normalizeResponse, requestKurikulumBase } from "./api.js";
const PATH = "/atp";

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

export const searchAtp = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        keyword,
        ...params,
    })}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchAtp = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchAtpTujuanPembelajaranOptions = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/tujuan-pembelajaran-options${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 100);
};

export const fetchAtpById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);

export const createAtp = (data) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateAtp = (id, data) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deleteAtp = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const exportAtp = async (params = {}) => {
    const queryString = buildQueryString(params);
    return requestKurikulumBase("", `${PATH}/export${queryString}`);
};
