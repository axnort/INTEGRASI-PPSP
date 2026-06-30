import {
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanDetail,
    getKesiswaanList,
    normalizeKesiswaanListResponse,
    normalizeKesiswaanPagedObjectResponse,
    updateKesiswaanData,
} from "./api.js";

export const getJadwalWawancara = async (params = {}) => {
    const response = await getKesiswaanList("/jadwal-wawancara", params);
    return normalizeKesiswaanListResponse(response, params);
};

export const getDetailJadwalWawancara = (id) => getKesiswaanDetail("/jadwal-wawancara", id);

export const getCalonUntukJadwal = async (params = {}) => {
    const response = await getKesiswaanList("/jadwal-wawancara/calon-siswa", params);
    return response.data;
};

export const getKaryawanPpdb = async (params = {}) => {
    const response = await getKesiswaanList("/karyawan-ppdb", params);
    return response.data;
};

export const createJadwalWawancara = (payload) => createKesiswaanData("/jadwal-wawancara", payload);
export const updateJadwalWawancara = (id, payload) => updateKesiswaanData("/jadwal-wawancara", id, payload);
export const deleteJadwalWawancara = (id) => deleteKesiswaanData("/jadwal-wawancara", id);

export const getDataWawancara = async (params = {}) => {
    const response = await getKesiswaanList("/wawancara", params);
    return normalizeKesiswaanPagedObjectResponse(response);
};

export const saveHasilWawancara = (idPendaftaran, hasil) => updateKesiswaanData(
    "/wawancara/hasil",
    idPendaftaran,
    { HASIL_WAWANCARA: hasil },
);

export const deleteHasilWawancara = (id) => deleteKesiswaanData("/wawancara", id);
