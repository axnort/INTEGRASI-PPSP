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
        const error = new Error(data.message || 'Terjadi kesalahan sistem.');
        error.data = data;
        throw error;
    }
    return data;
};

export const getSi = async (page = 1, perPage = 100, filter = '') => {
    const params = {};
    if (page) params.page = page;
    if (perPage) params.perPage = perPage; // Backend controller uses `$request->query('perPage')`
    if (filter) params.filter = filter;
    const query = new URLSearchParams(params).toString();
    const queryString = query ? `?${query}` : '';
    const res = await fetch(`${API_URL}/si${queryString}`, { headers: getHeaders() });
    
    return handleResponse(res);
};

export const getSiById = async (id) => {
    const res = await fetch(`${API_URL}/si/${id}`, { headers: getHeaders() });
    return handleResponse(res);
}

export const createSi = async (payload) => {
    const res = await fetch(`${API_URL}/si/create`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}

export const updateSi = async (id, payload) => {
    const res = await fetch(`${API_URL}/si/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}

export const deleteSi = async (id) => {
    const res = await fetch(`${API_URL}/si/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
    return handleResponse(res);
}
