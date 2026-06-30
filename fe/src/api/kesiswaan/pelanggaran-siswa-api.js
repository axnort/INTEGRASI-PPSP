import {
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanList,
    kesiswaanRequest,
    normalizeKesiswaanPagedObjectResponse,
} from "./api.js";

const PATH = "/pelanggaran-siswa";

export const getPelanggaranSiswa = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanPagedObjectResponse(response);
};

export const getPelanggaranSiswaDetail = (id, params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            query.set(key, value);
        }
    });

    const queryString = query.toString();
    return kesiswaanRequest(`${PATH}/${id}${queryString ? `?${queryString}` : ""}`);
};

export const lookupSiswaPelanggaran = (search) => {
    return getKesiswaanList(`${PATH}/lookup-siswa`, { search });
};

export const createPelanggaranSiswa = (payload) => createKesiswaanData(PATH, payload);

export const deletePelanggaranSiswa = (id) => deleteKesiswaanData(PATH, id);
