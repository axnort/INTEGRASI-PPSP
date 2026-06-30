import {
    getHeaders,
    normalizeResponse,
    requestKurikulumBase,
} from "./api.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const PATH = "/kurikulum/lesson-plan";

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

export const fetchLessonPlan = async (params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const searchLessonPlan = async (keyword = "", params = {}) => {
    const response = await requestKurikulumBase("", `${PATH}/search${buildQueryString({
        ...params,
        keyword,
    })}`);

    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const getLessonPlanById = (id) => requestKurikulumBase("", `${PATH}/show/${id}`);
export const getLessonPlanSiswaById = (id) => requestKurikulumBase("", `/siswa/lesson-plan/show/${id}`);

export const validateLessonPlan = (id, payload) =>
    requestKurikulumBase("", `${PATH}/validate/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });

export const createLessonPlan = (data) =>
    requestKurikulumBase("", `${PATH}/create`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const updateLessonPlan = (id, data) =>
    requestKurikulumBase("", `${PATH}/update/${id}`, {
        method: "PATCH",
        body: JSON.stringify(data),
    });

export const deleteLessonPlan = (id) =>
    requestKurikulumBase("", `${PATH}/delete/${id}`, {
        method: "DELETE",
    });

export const generateWeeklyLessonPlan = (data) =>
    requestKurikulumBase("", `${PATH}/generate-weekly`, {
        method: "POST",
        body: JSON.stringify(data),
    });

export const fetchLessonPlanSiswa = async (params = {}) => {
    const response = await requestKurikulumBase("", `/siswa/lesson-plan${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const exportRekapLessonPlan = async (params = {}) => {
    const response = await fetch(`${API_URL}${PATH}/export-rekap${buildQueryString(params)}`, {
        headers: getHeaders(false),
    });

    if (!response.ok) {
        let message = "Gagal mengunduh rekap lesson plan.";

        try {
            const data = await response.json();
            message = data?.message || message;
        } catch {
            message = response.statusText || message;
        }

        throw new Error(message);
    }

    return response;
};

export const exportRekapLessonPlanSiswa = async (params = {}) => {
    const response = await fetch(`${API_URL}/siswa/lesson-plan/export-rekap${buildQueryString(params)}`, {
        headers: getHeaders(false),
    });

    if (!response.ok) {
        let message = "Gagal mengunduh rekap lesson plan.";

        try {
            const data = await response.json();
            message = data?.message || message;
        } catch {
            message = response.statusText || message;
        }

        throw new Error(message);
    }

    return response;
};

export const fetchLessonPlanOptions = () => requestKurikulumBase("", `${PATH}/form-options`);

export const fetchProsem = async (params = {}) => {
    const response = await requestKurikulumBase("", `/prosem${buildQueryString(params)}`);
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 100);
};
