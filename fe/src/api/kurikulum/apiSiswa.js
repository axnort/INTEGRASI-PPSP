import {
    createKurikulumData,
    deleteKurikulumData,
    getKurikulumDetail,
    getKurikulumList,
    normalizeResponse,
    updateKurikulumData,
    requestKurikulumBase,
} from "./api.js";

const PATH = "/siswa";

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

export const fetchSiswa = async (params = {}) => {
    const response = await getKurikulumList("", PATH, params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchSiswa = async (keyword = "", params = {}) => {
    const response = await getKurikulumList("", `${PATH}/search`, {
        ...params,
        keyword,
    });
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const getSiswaById = (id) => getKurikulumDetail("", `${PATH}/show`, id);
export const fetchSiswaById = getSiswaById;

export const fetchSiswaFormOptions = () => requestKurikulumBase("", `${PATH}/form-options`);

export const createSiswa = (payload) =>
    createKurikulumData("", `${PATH}/create`, payload);

export const updateSiswa = (id, payload) =>
    updateKurikulumData("", `${PATH}/update`, id, payload);

export const deleteSiswa = (id) =>
    deleteKurikulumData("", `${PATH}/delete`, id);

export const fetchSiswaQuery = (params = {}) =>
    requestKurikulumBase("", `${PATH}${buildQueryString(params)}`);
