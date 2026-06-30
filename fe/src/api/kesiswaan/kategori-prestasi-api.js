import {
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanDetail,
    getKesiswaanList,
    normalizeKesiswaanListResponse,
    updateKesiswaanData,
} from "./api.js";

const PATH = "/kategori-prestasi";

export const getKategoriPrestasi = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanListResponse(response, params);
};

export const getKategoriPrestasiById = (id) => getKesiswaanDetail(PATH, id);

export const createKategoriPrestasi = (payload) => createKesiswaanData(PATH, payload);

export const updateKategoriPrestasi = (id, payload) => updateKesiswaanData(PATH, id, payload);

export const deleteKategoriPrestasi = (id) => deleteKesiswaanData(PATH, id);
