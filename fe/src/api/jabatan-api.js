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

const getJabatan = async (page = 1, perPage = 10, filter = '') => {
    const params = {};
    if (page) params.page = page;
    if (perPage) params.per_page = perPage;
    if (filter) params.filter = filter;
    const query = new URLSearchParams(params).toString();
    const queryString = query ? `?${query}` : '';
    const res = await fetch(`${API_URL}/jabatan${queryString}`, { headers: getHeaders() });
    return handleResponse(res);
}

const getJabatanById = async (id) => {
    const res = await fetch(`${API_URL}/jabatan/${id}`, { headers: getHeaders() });
    return handleResponse(res);
}

const createJabatan = async (payload) => {
    const res = await fetch(`${API_URL}/jabatan/create`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}

const updateJabatan = async (id, payload) => {
    const res = await fetch(`${API_URL}/jabatan/update/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}

const deleteJabatan = async (id) => {
    const res = await fetch(`${API_URL}/jabatan/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
    return handleResponse(res);
}

export { getJabatan, getJabatanById, createJabatan, updateJabatan, deleteJabatan };
