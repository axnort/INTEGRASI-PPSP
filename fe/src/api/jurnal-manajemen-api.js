import { downloadPdfFromFetch } from '../helper/export-helper.js';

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

const getJurnalManajemen = async (page = 1, perPage = 10, filter = '') => {
    const params = {};
    if (page) params.page = page;
    if (perPage) params.per_page = perPage;
    if (filter) params.filter = filter;
    const query = new URLSearchParams(params).toString();
    const queryString = query ? `?${query}` : '';
    const res = await fetch(`${API_URL}/jurnal-manajemen${queryString}`, { headers: getHeaders() });
    return handleResponse(res);
};

const getJurnalManajemenById = async (id) => {
    const res = await fetch(`${API_URL}/jurnal-manajemen/${id}`, { headers: getHeaders() });
    return handleResponse(res);
};

const createJurnalManajemen = async (payload) => {
    const response = await fetch(`${API_URL}/jurnal-manajemen/create`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(response);
};

const updateJurnalManajemen = async (id, payload) => {
    const response = await fetch(`${API_URL}/jurnal-manajemen/update/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(response);
};

const deleteJurnalManajemen = async (id) => {
    const res = await fetch(`${API_URL}/jurnal-manajemen/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
    return handleResponse(res);
};

const exportJurnalManajemenPdf = async (id) => {
    return downloadPdfFromFetch(`${API_URL}/jurnal-manajemen/export/${id}`, `Jurnal_Manajemen_${id}.pdf`);
};

const validateJurnalManajemen = async (id, payload) => {
    const response = await fetch(`${API_URL}/jurnal-manajemen/validate/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(response);
};

const rejectJurnalManajemen = async (id, payload) => {
    const response = await fetch(`${API_URL}/jurnal-manajemen/reject/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(response);
};

const signJurnalManajemen = async (id) => {
    const response = await fetch(`${API_URL}/jurnal-manajemen/sign/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({})
    });
    return handleResponse(response);
};

export {
    getJurnalManajemen,
    getJurnalManajemenById,
    createJurnalManajemen,
    updateJurnalManajemen,
    deleteJurnalManajemen,
    exportJurnalManajemenPdf,
    validateJurnalManajemen,
    rejectJurnalManajemen,
    signJurnalManajemen
};