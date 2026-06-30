import {
    createKurikulumData,
    deleteKurikulumData,
    getKurikulumDetail,
    getKurikulumList,
    normalizeResponse,
    requestKurikulumBase,
    updateKurikulumData,
} from "./api.js";

const PATH = "/ta";

export const searchTahunAjaran = async (keyword = "", params = {}) => {
    const response = await getKurikulumList("", `${PATH}/search`, {
        ...params,
        keyword,
    });
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchTahunAjaran = async (params = {}) => {
    const response = await getKurikulumList("", PATH, params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchTahunAjaranAktif = async () => {
    return requestKurikulumBase("", `${PATH}/active`);
};

export const fetchTahunAjaranById = (id) => getKurikulumDetail("", `${PATH}/show`, id);

export const createTahunAjaran = (payload) =>
    createKurikulumData("", `${PATH}/create`, payload);

export const updateTahunAjaran = (id, payload) =>
    updateKurikulumData("", `${PATH}/update`, id, payload);

export const deleteTahunAjaran = (id) =>
    deleteKurikulumData("", `${PATH}/delete`, id);
