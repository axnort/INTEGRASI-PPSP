import { normalizeResponse, requestKurikulumBase } from "./api.js";

const ROUTES = ["/guru-mapel", "/jadwal/guru-mapel"];

const buildQueryString = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            query.set(key, String(value));
        }
    });

    const queryString = query.toString();
    return queryString ? `?${queryString}` : "";
};

const isNotFoundError = (error) => {
    const message = String(error?.message || error?.data?.message || "").toLowerCase();
    return message.includes("not found") || message.includes("tidak ditemukan");
};

const normalizeGuruMapelResponse = (response, params = {}) => {
    const normalized = normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
    const normalizedMeta = normalized.meta ?? {};
    const backendMeta = response?.meta ?? response?.pagination ?? null;
    const lastPage =
        normalizedMeta.last_page ??
        backendMeta?.pages ??
        backendMeta?.last_page ??
        1;

    return {
        ...normalized,
        meta: {
            ...normalizedMeta,
            current_page: normalizedMeta.current_page ?? backendMeta?.page ?? params.page ?? 1,
            per_page: normalizedMeta.per_page ?? backendMeta?.per_page ?? params.per_page ?? 10,
            last_page: lastPage,
            pages: lastPage,
            total: normalizedMeta.total ?? backendMeta?.total ?? normalized.data.length ?? 0,
        },
    };
};

export const fetchGuruMapel = async (params = {}) => {
    const queryString = buildQueryString(params);
    let lastError = null;

    for (const route of ROUTES) {
        try {
            const response = await requestKurikulumBase(
                "",
                `${route}${queryString}`,
            );
            return normalizeGuruMapelResponse(response, params);
        } catch (error) {
            lastError = error;
            if (!isNotFoundError(error)) {
                throw error;
            }
        }
    }

    throw lastError;
};
