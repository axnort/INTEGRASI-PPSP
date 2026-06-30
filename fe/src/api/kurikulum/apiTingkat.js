import {
    createKurikulumData,
    deleteKurikulumData,
    getKurikulumDetail,
    getKurikulumList,
    normalizeResponse,
    updateKurikulumData,
} from "./api.js";

const PATH = "/tingkat";

export const fetchTingkat = async (params = {}) => {
    const response = await getKurikulumList("", PATH, params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchTingkat = async (keyword = "", params = {}) => {
    const response = await getKurikulumList("", `${PATH}/search`, {
        ...params,
        keyword,
    });
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const getTingkatById = (id) => getKurikulumDetail("", `${PATH}/show`, id);
export const fetchById = (id) => getTingkatById(id);

export const createTingkat = (payload) => createKurikulumData("", `${PATH}/create`, payload);

export const updateTingkat = (id, payload) => updateKurikulumData("", `${PATH}/update`, id, payload);

export const deleteTingkat = (id) => deleteKurikulumData("", `${PATH}/delete`, id);
