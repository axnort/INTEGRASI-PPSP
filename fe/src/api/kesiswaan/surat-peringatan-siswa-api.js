import { downloadPdfFromFetch } from "../../helper/export-helper.js";
import {
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanDetail,
    getKesiswaanList,
    kesiswaanRequest,
    normalizeKesiswaanPagedObjectResponse,
    updateKesiswaanData,
} from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const PATH = "/surat-peringatan-siswa";

const buildQueryString = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "" && value !== "all") {
            query.set(key, value);
        }
    });

    const queryString = query.toString();
    return queryString ? `?${queryString}` : "";
};

export const getSuratPeringatanSiswa = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanPagedObjectResponse(response);
};

export const getSuratPeringatanSiswaDetail = (id) => {
    return getKesiswaanDetail(PATH, id);
};

export const getNomorSuratPeringatanBerikutnya = () => {
    return kesiswaanRequest(`${PATH}/nomor-surat-berikutnya`);
};

export const createSuratPeringatanSiswa = (payload) => {
    return createKesiswaanData(PATH, payload);
};

export const updateSuratPeringatanSiswa = (id, payload) => {
    return updateKesiswaanData(PATH, id, payload);
};

export const deleteSuratPeringatanSiswa = (id) => {
    return deleteKesiswaanData(PATH, id);
};

export const exportSuratPeringatanSiswaPdf = (siswaId, params = {}) => {
    return downloadPdfFromFetch(
        `${API_URL}/pelanggaran-siswa/${siswaId}/surat-peringatan-pdf${buildQueryString(params)}`,
        "Surat Peringatan Siswa.pdf",
    );
};
