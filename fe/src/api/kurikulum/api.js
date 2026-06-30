const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

export const getHeaders = (isJson = true) => {
    const isSiswaPath = window.location.pathname.startsWith('/siswa');
    const token = isSiswaPath 
        ? (localStorage.getItem("siswa_token") || localStorage.getItem("token")) 
        : (localStorage.getItem("token") || localStorage.getItem("siswa_token"));

    const headers = {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
    };

    if (isJson) {
        headers["Content-Type"] = "application/json";
    }

    return headers;
};

export const normalizeResponse = (response, fallbackPage = 1, fallbackPerPage = 10) => {
    const payload = response?.data ?? response;

    let list = [];
    let meta = null;

    if (Array.isArray(payload?.[0])) {
        list = payload[0];
        meta = payload[1] || null;
    } else if (Array.isArray(payload?.items)) {
        list = payload.items;
        meta = payload.meta || payload.pagination || null;
    } else if (Array.isArray(payload?.data)) {
        list = payload.data;
        meta = payload.meta || payload.pagination || null;
    } else if (Array.isArray(payload)) {
        list = payload;
    }

    const metaSource = meta || response?.meta || response?.pagination || null;

    return {
        ...response,
        data: Array.isArray(list) ? list : [],
        meta: metaSource
            ? {
                  current_page: metaSource.current_page ?? metaSource.currentPage ?? metaSource.page ?? fallbackPage,
                  per_page: metaSource.per_page ?? metaSource.perPage ?? fallbackPerPage,
                  last_page: metaSource.last_page ?? metaSource.lastPage ?? metaSource.pages ?? 1,
                  total: metaSource.total ?? list.length ?? 0,
              }
            : null,
        pagination: response?.pagination ?? null,
    };
};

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

const handleResponse = async (response) => {
    const data = await response.json();

    if (!response.ok || data.status === false) {
        const error = new Error(data.message || "Terjadi kesalahan sistem.");
        error.data = data;
        throw error;
    }

    return data;
};

export const requestKurikulumBase = async (basePath, path, options = {}) => {
    const response = await fetch(`${API_URL}${basePath}${path}`, {
        ...options,
        headers: {
            ...getHeaders(),
            ...(options.headers || {}),
        },
    });
    return handleResponse(response);
};

export const kurikulumRequest = async (path, options = {}) => {
    return requestKurikulumBase("/kurikulum", path, options);
};

const normalizeKurikulumArgs = (first, second, third) => {
    if (third !== undefined) {
        return {
            basePath: first,
            path: second,
            params: third ?? {},
        };
    }

    return {
        basePath: "/kurikulum",
        path: first,
        params: second ?? {},
    };
};

export const getKurikulumList = (first, second, third) => {
    const { basePath, path, params } = normalizeKurikulumArgs(first, second, third);
    return requestKurikulumBase(basePath, `${path}${buildQueryString(params)}`);
};

export const getKurikulumDetail = (first, second, third) => {
    const { basePath, path, params } = normalizeKurikulumArgs(first, second, third);
    return requestKurikulumBase(basePath, `${path}/${params}`);
};

export const createKurikulumData = (first, second, third) => {
    const { basePath, path, params } = normalizeKurikulumArgs(first, second, third);
    return requestKurikulumBase(basePath, path, {
        method: "POST",
        body: JSON.stringify(params),
    });
};

export const updateKurikulumData = (first, second, third, fourth) => {
    if (fourth !== undefined) {
        return requestKurikulumBase(first, `${second}/${third}`, {
            method: "PATCH",
            body: JSON.stringify(fourth),
        });
    }

    return requestKurikulumBase("/kurikulum", `${first}/${second}`, {
        method: "PATCH",
        body: JSON.stringify(third),
    });
};

export const deleteKurikulumData = (first, second, third) => {
    const { basePath, path, params } = normalizeKurikulumArgs(first, second, third);
    return requestKurikulumBase(basePath, `${path}/${params}`, {
        method: "DELETE",
    });
};

export const normalizeKurikulumListResponse = (response, params = {}) => {
    return normalizeResponse(response, params.page ?? 1, params.per_page ?? 10);
};

export const normalizeKurikulumPagedObjectResponse = (response) => {
    const payload = response?.data ?? {};
    const meta = payload?.meta ?? {};

    return {
        ...response,
        data: payload?.data ?? [],
        meta: {
            current_page: meta.page,
            per_page: meta.per_page,
            last_page: meta.pages,
            total: meta.total,
        },
        ringkasan: payload?.ringkasan,
        filters: payload?.filters,
    };
};
