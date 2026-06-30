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

const createKaryawan = async (formData) => {
    const response = await fetch(`${API_URL}/karyawan/create`, {
        method: 'POST',
        headers: getHeaders(false),
        body: formData
    });
    return handleResponse(response);
}

const changePassword = async (password_lama, password_baru, password_baru_confirmation) => {
    const response = await fetch(`${API_URL}/karyawan/ganti-password`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({ password_lama, password_baru, password_baru_confirmation })
    });
    return handleResponse(response);
}

const exportKaryawanPdf = async (nip) => {
    return downloadPdfFromFetch(`${API_URL}/karyawan/export/${nip}`, `Profil_Karyawan_${nip}.pdf`);
}

const exportIdCardPdf = async (nip) => {
    return downloadPdfFromFetch(`${API_URL}/karyawan/id-card/${nip}`, `ID_Card_${nip}.pdf`);
}

const getKaryawan = async (page = null, perPage = null, filter = '', status = '', jabatan = '') => {
    const params = {};
    if (page) params.page = page;
    if (perPage) params.per_page = perPage;
    if (filter) params.filter = filter;
    if (status) params.status = status;
    if (jabatan) params.jabatan = jabatan;
    const query = new URLSearchParams(params).toString();
    const queryString = query ? `?${query}` : '';
    const res = await fetch(`${API_URL}/karyawan${queryString}`, { headers: getHeaders() });
    return handleResponse(res);
}

const getKaryawanByNip = async (nip) => {
    const res = await fetch(`${API_URL}/karyawan/${nip}`, { headers: getHeaders() });
    return handleResponse(res);
}

const updateKaryawan = async (nip, formData) => {
    // Use POST with _method=PUT for multipart FormData support
    formData.append('_method', 'PUT');
    const response = await fetch(`${API_URL}/karyawan/update/${nip}`, {
        method: 'POST',
        headers: getHeaders(false),
        body: formData
    });
    return handleResponse(response);
}

const deleteKaryawan = async (nip) => {
    const res = await fetch(`${API_URL}/karyawan/${nip}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
    return handleResponse(res);
}
const assignJabatan = async (payload) => {
    const res = await fetch(`${API_URL}/karyawan/assign-jabatan`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}

const batchAttachJabatan = async (payload) => {
    const res = await fetch(`${API_URL}/karyawan/batch-attach-jabatan`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}

const unassignJabatan = async (payload) => {
    const res = await fetch(`${API_URL}/karyawan/unassign-jabatan`, {
        method: 'DELETE',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}


export {
    createKaryawan,
    changePassword,
    exportKaryawanPdf,
    exportIdCardPdf,
    getKaryawan,
    getKaryawanByNip,
    updateKaryawan,
    deleteKaryawan,
    assignJabatan,
    batchAttachJabatan,
    unassignJabatan
}

