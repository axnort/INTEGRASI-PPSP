const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = () => {
    return {
        'Authorization': `Bearer ${localStorage.getItem("token")}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    };
};

const handleResponse = async (response) => {
    const data = await response.json();
    if (!response.ok || (data.status === false)) {
        const error = new Error(data.message || 'Terjadi kesalahan saat memuat data log.');
        error.data = data;
        throw error;
    }
    return data;
};

const normalizeDateTimeParam = (value) => {
    if (!value) return "";
    const normalized = value.replace("T", " ");
    return normalized.length === 16 ? `${normalized}:00` : normalized;
};

const appendDateRangeFilters = (url, dateFilters = {}) => {
    const filterKeys = ["start_login_from", "start_login_to", "end_login_from", "end_login_to", "start_login", "end_login", "event_time_from", "event_time_to"];
    filterKeys.forEach((key) => {
        if (dateFilters[key]) {
            url.searchParams.append(key, normalizeDateTimeParam(dateFilters[key]));
        }
    });
};

const getLogs = async (page = 1, perPage = 10, filter = "", dateFilters = {}, sortConfig = {}) => {
    const url = new URL(`${API_URL}/log`);
    url.searchParams.append("page", page);
    url.searchParams.append("perPage", perPage);
    if (filter) {
        url.searchParams.append("filter", filter);
    }
    appendDateRangeFilters(url, dateFilters);
    if (sortConfig && sortConfig.key) {
        url.searchParams.append("sort_by", sortConfig.key);
        url.searchParams.append("sort_dir", sortConfig.direction || "asc");
    }

    const res = await fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
    return handleResponse(res);
};

const getMyLogs = async (page = 1, perPage = 10, filter = "", dateFilters = {}, sortConfig = {}) => {
    const url = new URL(`${API_URL}/my-log`);
    url.searchParams.append("page", page);
    url.searchParams.append("perPage", perPage);
    if (filter) {
        url.searchParams.append("filter", filter);
    }
    appendDateRangeFilters(url, dateFilters);
    if (sortConfig && sortConfig.key) {
        url.searchParams.append("sort_by", sortConfig.key);
        url.searchParams.append("sort_dir", sortConfig.direction || "asc");
    }

    const res = await fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
    return handleResponse(res);
};

const getLogDetail = async (id, page = null, perPage = null, filter = "", dateFilters = {}) => {
    const url = new URL(`${API_URL}/log/${id}`);
    if (page !== null && page !== undefined) {
        url.searchParams.append("page", page);
    }
    if (perPage !== null && perPage !== undefined) {
        url.searchParams.append("perPage", perPage);
    }
    if (filter) {
        url.searchParams.append("filter", filter);
    }
    appendDateRangeFilters(url, dateFilters);

    const res = await fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });
    return handleResponse(res);
};

const getAllLog = async (page = null, perPage = null, filter = "", dateFilters = {}, sortConfig = {}) => {
    const url = new URL(`${API_URL}/all-log`);
    if (page !== null && page !== undefined) {
        url.searchParams.append("page", page);
    }
    if (perPage !== null && perPage !== undefined) {
        url.searchParams.append("perPage", perPage);
    }
    if (filter) {
        url.searchParams.append("filter", filter);
    }
    appendDateRangeFilters(url, dateFilters);
    if (sortConfig && sortConfig.key) {
        url.searchParams.append("sort_by", sortConfig.key);
        url.searchParams.append("sort_dir", sortConfig.direction || "asc");
    }

    const response = await fetch(url, {
        method: 'GET',
        headers: getHeaders()
    });

    return handleResponse(response);
}

export { getLogs, getMyLogs, getLogDetail, getAllLog };
