import {
    createKurikulumData,
    deleteKurikulumData,
    getKurikulumDetail,
    getKurikulumList,
    normalizeResponse,
    updateKurikulumData,
} from "./api.js";

const PATH = "/program-keahlian";

export const fetchProgramKeahlian = async (params = {}) => {
    const response = await getKurikulumList("", PATH, params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchProgramKeahlian = async (keyword = "", params = {}) => {
    const response = await getKurikulumList("", `${PATH}/search`, {
        ...params,
        keyword,
    });
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const getProgramKeahlianById = (id) => getKurikulumDetail("", `${PATH}/show`, id);
export const fetchById = (id) => getProgramKeahlianById(id);

export const createProgramKeahlian = (payload) =>
    createKurikulumData("", `${PATH}/create`, payload);

export const updateProgramKeahlian = (id, payload) =>
    updateKurikulumData("", `${PATH}/update`, id, payload);

export const deleteProgramKeahlian = (id) =>
    deleteKurikulumData("", `${PATH}/delete`, id);
