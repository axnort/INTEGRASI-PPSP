import { normalizeResponse, requestKurikulumBase } from "./api.js";
const PATH = "/kriteria-ketuntasan";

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

export const searchKkt = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        keyword,
        ...params,
    })}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchKkt = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchKktById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);

export const createKkt = (data) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateKkt = (id, data) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const verifyKkt = (id, status = "Terverifikasi") => {
    const payload = typeof status === "string"
        ? { STATUS_KKTP: status }
        : status;
    return requestKurikulumBase("", `${PATH}/verify/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
};

export const deleteKkt = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const exportKkt = async (params = {}) => {
    const queryString = buildQueryString(params);
    return requestKurikulumBase("", `${PATH}/export${queryString}`);
};
