import { normalizeResponse, requestKurikulumBase } from "./api.js";
const PATH = "/modul-ajar";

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

export const searchModulAjar = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        keyword,
        ...params,
    })}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchModulAjar = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchModulAjarById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);

export const createModulAjar = (data) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateModulAjar = (id, data) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deleteModulAjar = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const exportModulAjarPdf = async (params = {}) => {
    const queryString = buildQueryString(params);
    return requestKurikulumBase("", `${PATH}/export${queryString}`);
};
