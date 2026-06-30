import {
    getKesiswaanList,
    kesiswaanRequest,
    normalizeKesiswaanPagedObjectResponse,
} from "./api.js";

const PATH = "/rekomendasi-pulang";
const NOTIFICATION_PATH = "/notifikasi-rekomendasi-pulang";

export const getRekomendasiPulang = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanPagedObjectResponse(response);
};

export const getNotifikasiRekomendasiPulang = () => {
    return kesiswaanRequest(NOTIFICATION_PATH);
};
