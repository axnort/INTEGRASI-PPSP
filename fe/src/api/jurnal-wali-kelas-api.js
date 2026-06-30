const API_URL = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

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
    if (!response.ok || data.status === false) {
        const error = new Error(data.message || 'Terjadi kesalahan sistem.');
        error.data = data;
        throw error;
    }
    return data;
};

const getJurnalWaliKelas = async (page = 1, perPage = 10, filter = '') => {
    const query = new URLSearchParams({ page, per_page: perPage, filter }).toString();
    const res = await fetch(`${API_URL}/jurnal-wali-kelas?${query}`, { headers: getHeaders() });
    return handleResponse(res);
};

const getJurnalWaliKelasById = async (id) => {
    const res = await fetch(`${API_URL}/jurnal-wali-kelas/${id}`, { headers: getHeaders() });
    return handleResponse(res);
};

const createJurnalWaliKelas = async (formData) => {
    const response = await fetch(`${API_URL}/jurnal-wali-kelas/create`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(formData)
    });
    return handleResponse(response);
};

const updateJurnalWaliKelas = async (id, formData) => {
    const response = await fetch(`${API_URL}/jurnal-wali-kelas/update/${id}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(formData)
    });
    return handleResponse(response);
};

const submitJurnalWaliKelas = async (id) => {
    const response = await fetch(`${API_URL}/jurnal-wali-kelas/${id}/submit`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify({})
    });
    return handleResponse(response);
};

const deleteJurnalWaliKelas = async (id) => {
    const res = await fetch(`${API_URL}/jurnal-wali-kelas/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
    return handleResponse(res);
};

const exportJurnalWaliKelasPdf = async (id) => {
    const response = await fetch(`${API_URL}/jurnal-wali-kelas/export/${id}`, {
        method: 'GET',
        headers: { 'Authorization': `Bearer ${localStorage.getItem("token")}` }
    });
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Jurnal_Wali_Kelas_${id}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
};

export {
    getJurnalWaliKelas,
    getJurnalWaliKelasById,
    createJurnalWaliKelas,
    updateJurnalWaliKelas,
    submitJurnalWaliKelas,
    deleteJurnalWaliKelas,
    exportJurnalWaliKelasPdf
};
