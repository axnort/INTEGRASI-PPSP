import {
    requestKurikulumBase,
} from "./api.js";

const buildQueryString = (params = {}) => {
    const searchParams = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            searchParams.set(key, value);
        }
    });

    const queryString = searchParams.toString();
    return queryString ? `?${queryString}` : "";
};

const requestDashboard = (path, params = {}) =>
    requestKurikulumBase("/dashboard", `${path}${buildQueryString(params)}`);

export const fetchDashboardWaka = async (params = {}) => {
    return requestDashboard("/waka-kurikulum", params);
};

export const fetchDashboardWaliKelas = async (semesterOrParams = {}) => {
    const params = typeof semesterOrParams === "object" && semesterOrParams !== null
        ? semesterOrParams
        : { semester: semesterOrParams };

    return requestDashboard("/wali-kelas", params);
};

export const fetchDashboardKepsek = async (params = {}) => {
    return requestDashboard("/kepsek", params);
};

export const fetchDashboardKoordinatorPKL = async (params = {}) => {
    return requestDashboard("/koordinator-pkl", params);
};

export const fetchDashboardGuruMapel = async (params = {}) => {
    return requestDashboard("/guru-mapel", params);
};
