import { normalizeResponse, requestKurikulumBase } from "./api.js";

const KELAS_PATH = "/kelas";
const SISWA_KELAS_PATH = "/penempatan-siswa";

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

const normalizeList = (response, params = {}, defaultPerPage = 10) =>
    normalizeResponse(response, params.page ?? 1, params.per_page ?? defaultPerPage);

export const getKelas = async (params = {}) => {
    const response = await requestKurikulumBase("", `${KELAS_PATH}${buildQueryString(params)}`);
    return normalizeList(response, params);
};

export const fetchKelas = getKelas;

export const searchKelas = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase(
        "",
        `${KELAS_PATH}/search${buildQueryString({
            keyword,
            ...params,
        })}`,
    );
    return normalizeList(response, params);
};

export const getKelasById = (id) => requestKurikulumBase("", `${KELAS_PATH}/show/${id}`);
export const fetchKelasById = getKelasById;
export const fetchKelasSaya = () => requestKurikulumBase("", `${KELAS_PATH}/saya`);

export const createKelas = (payload) =>
    requestKurikulumBase("", `${KELAS_PATH}/create`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const updateKelas = (id, payload) =>
    requestKurikulumBase("", `${KELAS_PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });

export const deleteKelas = (id) =>
    requestKurikulumBase("", `${KELAS_PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const getWaliKelasAvailable = async (params = {}) => {
    const response = await requestKurikulumBase(
        "",
        `${KELAS_PATH}/wali-kelas-available${buildQueryString(params)}`,
    );
    return normalizeList(response, params, 100);
};

export const fetchWaliKelasAvailable = getWaliKelasAvailable;

export const fetchWaliKelas = async (params = {}) => {
    const response = await requestKurikulumBase(
        "",
        `${KELAS_PATH}/wali-kelas${buildQueryString(params)}`,
    );
    return normalizeList(response, params);
};

export const searchWaliKelas = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase(
        "",
        `${KELAS_PATH}/wali-kelas/search${buildQueryString({
            keyword,
            ...params,
        })}`,
    );
    return normalizeList(response, params);
};

export const fetchSiswaKelasFormOptions = (params = {}) =>
    requestKurikulumBase("", `${SISWA_KELAS_PATH}/form-options${buildQueryString(params)}`);

export const fetchSiswaKelas = async (params = {}) => {
    const response = await requestKurikulumBase(
        "",
        `${SISWA_KELAS_PATH}${buildQueryString(params)}`,
    );
    return normalizeList(response, params);
};

export const searchSiswaKelas = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase(
        "",
        `${SISWA_KELAS_PATH}/search${buildQueryString({
            keyword,
            ...params,
        })}`,
    );
    return normalizeList(response, params);
};

export const createSiswaKelas = (payload) =>
    requestKurikulumBase("", `${SISWA_KELAS_PATH}/create`, {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const updateSiswaKelas = (id, payload) =>
    requestKurikulumBase("", `${SISWA_KELAS_PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });

export const deleteSiswaKelas = (id) =>
    requestKurikulumBase("", `${SISWA_KELAS_PATH}/delete/${id}`, {
        method: "DELETE",
    });
