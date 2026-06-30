import { downloadPdfFromFetch } from "../../helper/export-helper.js";
import {
    getKesiswaanList,
    normalizeKesiswaanPagedObjectResponse,
} from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const PATH = "/rekap-poin-siswa";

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

export const getRekapPoinSiswa = async (params = {}) => {
    const response = await getKesiswaanList(PATH, params);
    return normalizeKesiswaanPagedObjectResponse(response);
};

export const exportRekapPoinSiswaPdf = (params = {}) => {
    return downloadPdfFromFetch(
        `${API_URL}${PATH}/export-pdf${buildQueryString(params)}`,
        "Rekap Poin Siswa.pdf",
    );
};
