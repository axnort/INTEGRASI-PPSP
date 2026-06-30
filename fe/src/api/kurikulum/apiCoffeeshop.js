import {
    requestKurikulumBase,
    normalizeResponse,
    getKurikulumList,
    getKurikulumDetail,
} from "./api.js";

const BASE_PATH = "/kurikulum/coffeeshop";

const buildQueryString = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            query.set(key, value);
        }
    });

    const queryString = query.toString();
    return queryString ? `?${queryString}` : "";
};

export const fetchKurikulumJadwalCoffeeshop = async (params = {}) => {
    const response = await getKurikulumList(BASE_PATH, "/jadwal-coffeeshop", params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchKurikulumJadwalCoffeeshopReferences = () =>
    requestKurikulumBase(BASE_PATH, "/jadwal-coffeeshop/references");

export const fetchKurikulumPresensiCoffeeshop = async (params = {}) => {
    const response = await getKurikulumList(BASE_PATH, "/presensi", params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchKurikulumPresensiActiveQr = (params = {}) =>
    requestKurikulumBase(BASE_PATH, `/presensi/active-qr${buildQueryString(params)}`);

export const fetchKurikulumNilaiKinerjaCoffeeshop = async (params = {}) => {
    const response = await getKurikulumList(BASE_PATH, "/nilai-kinerja", params);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const fetchKurikulumNilaiKinerjaCoffeeshopReferences = () =>
    requestKurikulumBase(BASE_PATH, "/nilai-kinerja/references");

export const fetchKurikulumNilaiKinerjaCoffeeshopById = (id) =>
    getKurikulumDetail(BASE_PATH, "/nilai-kinerja", id);
