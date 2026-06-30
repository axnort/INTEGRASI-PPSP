import {
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanDetail,
    getKesiswaanList,
    kesiswaanRequest,
    normalizeKesiswaanPagedObjectResponse,
} from "./api.js";

const PATH = "/prestasi-siswa";

export const getPrestasiSiswa = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanPagedObjectResponse(response);
};

export const getPrestasiSiswaDetail = (id, params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            query.set(key, value);
        }
    });

    const queryString = query.toString();
    return kesiswaanRequest(`${PATH}/${id}${queryString ? `?${queryString}` : ""}`);
};

export const lookupSiswaPrestasi = (search) => {
    return getKesiswaanList(`${PATH}/lookup-siswa`, { search });
};

export const createPrestasiSiswa = (payload) => createKesiswaanData(PATH, payload);

export const deletePrestasiSiswa = (id) => deleteKesiswaanData(PATH, id);
