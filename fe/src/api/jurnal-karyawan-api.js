const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = (isJson = true) => {
    const headers = {
        'Authorization': `Bearer ${localStorage.getItem("token")}`,
        'Accept': 'application/json'
    };
    if (isJson) headers['Content-Type'] = 'application/json';
    return headers;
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

export const getAllJurnalKaryawan = async () => {
    const res = await fetch(`${API_URL}/jurnal-karyawan`, { headers: getHeaders() });
    return handleResponse(res);
}

export const createJurnalKaryawan = async (payload) => {
    const res = await fetch(`${API_URL}/jurnal-karyawan`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}
