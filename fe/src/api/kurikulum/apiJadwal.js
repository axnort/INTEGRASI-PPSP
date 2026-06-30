import { normalizeResponse, requestKurikulumBase } from "./api.js";

const PATH = "/jadwal";
const PRESENSI_BASE_PATH = "/presensi-siswa/guru";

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

const normalizeJadwalResponse = (response, params = {}) => {
    const normalized = normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
    const backendMeta = response?.meta ?? response?.pagination ?? null;
    const normalizedMeta = normalized.meta ?? {};

    const lastPage =
        normalizedMeta.last_page ??
        backendMeta?.pages ??
        backendMeta?.last_page ??
        1;

    const currentPage =
        normalizedMeta.current_page ??
        backendMeta?.page ??
        params.page ??
        1;

    const perPage =
        normalizedMeta.per_page ??
        backendMeta?.per_page ??
        params.per_page ??
        10;

    const total =
        normalizedMeta.total ??
        backendMeta?.total ??
        normalized.data.length ??
        0;

    return {
        ...normalized,
        meta: {
            ...normalizedMeta,
            current_page: currentPage,
            per_page: perPage,
            last_page: lastPage,
            pages: lastPage,
            total,
        },
    };
};

export const searchJadwal = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        keyword,
        ...params,
    })}`);
    return normalizeJadwalResponse(response, params);
};

export const fetchJadwal = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}${buildQueryString(params)}`);
    return normalizeJadwalResponse(response, params);
};

export const fetchById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);

export const fetchJadwalProgramKeahlian = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/program-keahlian${buildQueryString(params)}`);
    return normalizeJadwalResponse(response, params);
};

export const fetchJadwalKelas = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/kelas${buildQueryString(params)}`);
    return normalizeJadwalResponse(response, params);
};

export const fetchJadwalMapel = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/mapel${buildQueryString(params)}`);
    return normalizeJadwalResponse(response, params);
};

export const fetchJadwalGuruMapel = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/guru-mapel${buildQueryString(params)}`);
    return normalizeJadwalResponse(response, params);
};

export const fetchJadwalPresensiGuru = async (params = {}) => {
    const response = await requestKurikulumBase(PRESENSI_BASE_PATH, `/jadwal${buildQueryString(params)}`);
    return normalizeJadwalResponse(response, params);
};

export const fetchJadwalPresensiGuruById = (id) =>
    requestKurikulumBase(PRESENSI_BASE_PATH, `/jadwal/show/${id}`);

export const fetchSiswaPresensiJadwal = (id) =>
    requestKurikulumBase(PRESENSI_BASE_PATH, `/jadwal/show/${id}/siswa`);

export const updateSiswaPresensiJadwal = (id, data) =>
    requestKurikulumBase(PRESENSI_BASE_PATH, `/jadwal/show/${id}/siswa`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const createJadwal = (data) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateJadwal = (id, data) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deleteJadwal = (id, data = {}) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
        body: Object.keys(data).length ? JSON.stringify(data) : undefined,
    });
