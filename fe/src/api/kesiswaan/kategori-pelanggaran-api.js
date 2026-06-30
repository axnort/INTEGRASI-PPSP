import {
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanDetail,
    getKesiswaanList,
    normalizeKesiswaanListResponse,
    updateKesiswaanData,
} from "./api.js";

const PATH = "/kategori-pelanggaran";

export const getKategoriPelanggaran = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanListResponse(response, params);
};

export const getKategoriPelanggaranById = (id) => getKesiswaanDetail(PATH, id);

export const createKategoriPelanggaran = (payload) => createKesiswaanData(PATH, payload);

export const updateKategoriPelanggaran = (id, payload) => updateKesiswaanData(PATH, id, payload);

export const deleteKategoriPelanggaran = (id) => deleteKesiswaanData(PATH, id);
