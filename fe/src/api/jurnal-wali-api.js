import { downloadPdfFromFetch } from '../helper/export-helper.js';

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || 'http://127.0.0.1:8000/api';

const getHeaders = (isJson = true) => {
    const headers = {
        'Authorization': `Bearer ${localStorage.getItem('token')}`,
        'Accept': 'application/json'
    };
    if (isJson) headers['Content-Type'] = 'application/json';
    return headers;
};

const handleResponse = async (response) => {
    const data = await response.json();
    if (!response.ok || data.status === false) {
        const error = new Error(data.message || 'Terjadi kesalahan sistem.');
        error.data = data;
        throw error;
    }
    return data;
};

const getJurnalWali = async (page = 1, limit = 10, filter = '') => {
    const params = {};
    if (page) params.page = page;
    if (limit) params.limit = limit;
    if (filter) params.filter = filter;

    const query = new URLSearchParams(params).toString();
    const queryString = query ? `?${query}` : '';

    const res = await fetch(`${API_URL}/jurnal-wali${queryString}`, { headers: getHeaders(false) });
    return handleResponse(res);
};

const getJurnalWaliById = async (id_jurnal_wali) => {
    const res = await fetch(`${API_URL}/jurnal-wali/${id_jurnal_wali}`, { headers: getHeaders(false) });
    return handleResponse(res);
};

const createJurnalWali = async (payload) => {
    const response = await fetch(`${API_URL}/jurnal-wali/create`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(response);
};

const updateJurnalWali = async (id_jurnal_wali, payload) => {
    const response = await fetch(`${API_URL}/jurnal-wali/update/${id_jurnal_wali}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(response);
};

const deleteJurnalWali = async (id_jurnal_wali) => {
    const res = await fetch(`${API_URL}/jurnal-wali/${id_jurnal_wali}`, {
        method: 'DELETE',
        headers: getHeaders(false)
    });
    return handleResponse(res);
};

const exportJurnalWaliPdf = async (id_jurnal_wali) => {
    return downloadPdfFromFetch(`${API_URL}/jurnal-wali/export/${id_jurnal_wali}`, `Jurnal_Wali_${id_jurnal_wali}.pdf`);
};

const validateJurnalWali = async (id_jurnal_wali, payload) => {
    const response = await fetch(`${API_URL}/jurnal-wali/validate/${id_jurnal_wali}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(response);
};

const rejectJurnalWali = async (id_jurnal_wali, payload) => {
    const response = await fetch(`${API_URL}/jurnal-wali/reject/${id_jurnal_wali}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(response);
};

const signJurnalWali = async (id_jurnal_wali) => {
    const response = await fetch(`${API_URL}/jurnal-wali/sign/${id_jurnal_wali}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({})
    });
    return handleResponse(response);
};

export {
    getJurnalWali,
    getJurnalWaliById,
    createJurnalWali,
    updateJurnalWali,
    deleteJurnalWali,
    exportJurnalWaliPdf,
    validateJurnalWali,
    rejectJurnalWali,
    signJurnalWali
};