import {
    createKurikulumData,
    deleteKurikulumData,
    getKurikulumDetail,
    getKurikulumList,
    normalizeResponse,
    updateKurikulumData,
} from "./api.js";

const PATH = "/mapel";

export const searchMapel = async (keyword = "", params = {}) => {
    const response = await getKurikulumList("", `${PATH}/search`, {
        ...params,
        keyword,
    });
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchMapel = async (params = {}) => {
    const response = await getKurikulumList("", PATH, params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchMapelByTahunAjaran = async (params = {}) => {
    return fetchMapel(params);
};

export const fetchById = (id) => getKurikulumDetail("", `${PATH}/show`, id);

export const getMapelById = (id) => fetchById(id);

export const createMapel = (data) =>
    createKurikulumData("", `${PATH}/create`, data);

export const storeAllMapelByTa = (data) =>
    createKurikulumData("", `${PATH}/store-all-by-ta`, data);

export const updateMapel = (id, data) =>
    updateKurikulumData("", `${PATH}/update`, id, data);

export const deleteMapel = (id) =>
    deleteKurikulumData("", `${PATH}/delete`, id);
