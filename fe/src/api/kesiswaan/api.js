const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
    Accept: "application/json",
});

const handleResponse = async (response) => {
    const data = await response.json();

    if (!response.ok || data.status === false) {
        const error = new Error(data.message || "Terjadi kesalahan sistem.");
        error.data = data;
        throw error;
    }

    return data;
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

export const kesiswaanRequest = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...getHeaders(),
            ...(options.headers || {}),
        },
    });

    return handleResponse(response);
};

export const kesiswaanRawRequest = (path, options = {}) => {
    return fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            Accept: options.accept || "application/json",
            ...(options.headers || {}),
        },
    });
};

export const buildKesiswaanQuery = buildQueryString;

export const getKesiswaanList = (path, params = {}) => {
    return kesiswaanRequest(`${path}${buildQueryString(params)}`);
};

export const getKesiswaanDetail = (path, id) => {
    return kesiswaanRequest(`${path}/${id}`);
};

export const createKesiswaanData = (path, payload) => {
    return kesiswaanRequest(path, {
        method: "POST",
        body: JSON.stringify(payload),
    });
};

export const updateKesiswaanData = (path, id, payload) => {
    return kesiswaanRequest(`${path}/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
    });
};

export const deleteKesiswaanData = (path, id) => {
    return kesiswaanRequest(`${path}/${id}`, {
        method: "DELETE",
    });
};

export const normalizeKesiswaanListResponse = (response, params = {}) => {
    const [list = [], pagination = null] = Array.isArray(response?.data)
        ? response.data
        : [[], null];

    return {
        ...response,
        data: Array.isArray(list) ? list : [],
        meta: pagination
            ? {
                current_page: pagination.current_page,
                per_page: pagination.per_page,
                last_page: pagination.last_page,
                total: pagination.total,
            }
            : {
                current_page: params.page ?? 1,
                per_page: params.per_page ?? 10,
                last_page: 1,
                total: Array.isArray(list) ? list.length : 0,
            },
    };
};

export const normalizeKesiswaanPagedObjectResponse = (response) => {
    const payload = response.data;
    const meta = payload.meta;

    return {
        ...response,
        data: payload.data,
        meta: {
            current_page: meta.page,
            per_page: meta.per_page,
            last_page: meta.pages,
            total: meta.total,
        },
        ringkasan: payload.ringkasan,
        filters: payload.filters,
    };
};
