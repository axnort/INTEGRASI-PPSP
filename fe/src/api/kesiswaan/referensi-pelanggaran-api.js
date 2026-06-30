import {
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanDetail,
    getKesiswaanList,
    normalizeKesiswaanListResponse,
    updateKesiswaanData,
} from "./api.js";

const PATH = "/referensi-pelanggaran";

export const getReferensiPelanggaran = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanListResponse(response, params);
};

export const getReferensiPelanggaranById = (id) => getKesiswaanDetail(PATH, id);

export const createReferensiPelanggaran = (payload) => createKesiswaanData(PATH, payload);

export const updateReferensiPelanggaran = (id, payload) => updateKesiswaanData(PATH, id, payload);

export const deleteReferensiPelanggaran = (id) => deleteKesiswaanData(PATH, id);
