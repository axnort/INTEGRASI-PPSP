import {
    createKurikulumData,
    deleteKurikulumData,
    getKurikulumDetail,
    getKurikulumList,
    normalizeResponse,
    updateKurikulumData,
} from "./api.js";

const PATH = "/konsentrasi-keahlian";

export const fetchKonsentrasiKeahlian = async (params = {}) => {
    const response = await getKurikulumList("", PATH, params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchKonsentrasiKeahlian = async (keyword = "", params = {}) => {
    const response = await getKurikulumList("", `${PATH}/search`, {
        ...params,
        keyword,
    });
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const getKonsentrasiKeahlianById = (id) => getKurikulumDetail("", `${PATH}/show`, id);
export const fetchById = (id) => getKonsentrasiKeahlianById(id);

export const createKonsentrasiKeahlian = (payload) =>
    createKurikulumData("", `${PATH}/create`, payload);

export const updateKonsentrasiKeahlian = (id, payload) =>
    updateKurikulumData("", `${PATH}/update`, id, payload);

export const deleteKonsentrasiKeahlian = (id) =>
    deleteKurikulumData("", `${PATH}/delete`, id);
