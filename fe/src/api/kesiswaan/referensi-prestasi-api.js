import {
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanDetail,
    getKesiswaanList,
    normalizeKesiswaanListResponse,
    updateKesiswaanData,
} from "./api.js";

const PATH = "/referensi-prestasi";

export const getReferensiPrestasi = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanListResponse(response, params);
};

export const getReferensiPrestasiById = (id) => getKesiswaanDetail(PATH, id);

export const createReferensiPrestasi = (payload) => createKesiswaanData(PATH, payload);

export const updateReferensiPrestasi = (id, payload) => updateKesiswaanData(PATH, id, payload);

export const deleteReferensiPrestasi = (id) => deleteKesiswaanData(PATH, id);
