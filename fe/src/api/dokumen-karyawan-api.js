const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = (isJson = true) => {
    const headers = {
        'Authorization': `Bearer ${localStorage.getItem("token")}`,
        'Accept': 'application/json'
    };
    if (isJson) Object.assign(headers, { 'Content-Type': 'application/json' });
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

const getDokumenKaryawan = async (page = 1, perPage = 10, filter = '', status = '') => {
    const params = {};
    if (page) params.page = page;
    if (perPage) params.per_page = perPage;
    if (filter) params.filter = filter;
    if (status) params.status = status;
    
    const query = new URLSearchParams(params).toString();
    const queryString = query ? `?${query}` : '';
    
    const res = await fetch(`${API_URL}/dokumen/karyawan${queryString}`, { headers: getHeaders() });
    return handleResponse(res);
}

const createDokumenKaryawan = async (formData) => {
    const res = await fetch(`${API_URL}/dokumen/karyawan`, {
        method: 'POST',
        headers: getHeaders(false), // Do not set Content-Type for FormData
        body: formData
    });
    return handleResponse(res);
}

const deleteDokumenKaryawan = async (id) => {
    const res = await fetch(`${API_URL}/dokumen/karyawan/${id}`, {
        method: 'DELETE',
        headers: getHeaders()
    });
    return handleResponse(res);
}

const downloadDokumenKaryawan = async (id, fallbackName = 'dokumen') => {
    const response = await fetch(`${API_URL}/dokumen/karyawan/download/${id}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${localStorage.getItem("token")}`
        }
    });

    if (!response.ok) {
        const contentType = response.headers.get("content-type");
        if (contentType && contentType.includes("application/json")) {
            const errorData = await response.json();
            throw new Error(errorData.message || 'Gagal mengunduh dokumen');
        } else {
            throw new Error('Terjadi kesalahan saat mengunduh file.');
        }
    }

    // Attempt to extract filename from Content-Disposition header
    let filename = fallbackName;
    const disposition = response.headers.get('content-disposition');
    if (disposition && disposition.indexOf('attachment') !== -1) {
        const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
        const matches = filenameRegex.exec(disposition);
        if (matches != null && matches[1]) { 
            filename = matches[1].replace(/['"]/g, '');
        }
    }

    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = blobUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    
    window.URL.revokeObjectURL(blobUrl);
    document.body.removeChild(a);
}

export { getDokumenKaryawan, createDokumenKaryawan, deleteDokumenKaryawan, downloadDokumenKaryawan };
