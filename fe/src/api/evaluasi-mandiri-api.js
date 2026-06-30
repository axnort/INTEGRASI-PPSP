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

export const getAllEvaluasiMandiri = async () => {
    const res = await fetch(`${API_URL}/evaluasi-mandiri`, { headers: getHeaders(false) });
    return handleResponse(res);
};

export async function getMasterEvaluasiMandiri(filter = '') {
    const token = localStorage.getItem('token');

    const params = new URLSearchParams();
    if (filter) params.append('filter', filter);
    const query = params.toString();
    const queryString = query ? `?${query}` : '';

    const response = await fetch(`${API_URL}/mst-evaluasi-mandiri${queryString}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal mengambil master kompetensi evaluasi mandiri');
    }

    return data;
}

export async function getEvaluasiMandiri(page = 1, limit = 10) {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}/evaluasi-mandiri?page=${page}&limit=${limit}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal mengambil data evaluasi mandiri');
    }

    return data;
}

export async function getEvaluasiMandiriById(id_tr_evaluasi_mandiri) {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}/evaluasi-mandiri/${id_tr_evaluasi_mandiri}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal mengambil data evaluasi mandiri');
    }

    return data;
}

export async function createEvaluasiMandiri(payload) {
    const token = localStorage.getItem('token');

    const normalizedPayload = { ...(payload || {}) };
    if (!normalizedPayload.detailEvaluasi && normalizedPayload.detail_evaluasi) {
        normalizedPayload.detailEvaluasi = normalizedPayload.detail_evaluasi;
        delete normalizedPayload.detail_evaluasi;
    }

    const response = await fetch(`${API_URL}/evaluasi-mandiri/create`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(normalizedPayload)
    });

    const rawText = await response.text();
    let data;
    try {
        data = rawText ? JSON.parse(rawText) : null;
    } catch {
        data = null;
    }

    if (!response.ok) {
        console.error('createEvaluasiMandiri HTTP error', {
            status: response.status,
            data,
            rawText: rawText ? rawText.slice(0, 2000) : rawText,
        });
        const message =
            data?.message ||
            data?.error ||
            (rawText ? `HTTP ${response.status} — ${rawText.slice(0, 300)}` : `HTTP ${response.status} — Gagal membuat evaluasi mandiri`);
        const error = new Error(message);
        error.data = data;
        error.status = response.status;
        throw error;
    }

    return data ?? rawText;
}

export async function updateEvaluasiMandiri(id_tr_evaluasi_mandiri, payload) {
    const token = localStorage.getItem('token');

    const normalizedPayload = { ...(payload || {}) };
    if (!normalizedPayload.detailEvaluasi && normalizedPayload.detail_evaluasi) {
        normalizedPayload.detailEvaluasi = normalizedPayload.detail_evaluasi;
        delete normalizedPayload.detail_evaluasi;
    }

    const response = await fetch(`${API_URL}/evaluasi-mandiri/update/${id_tr_evaluasi_mandiri}`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(normalizedPayload)
    });

    const rawText = await response.text();
    let data;
    try {
        data = rawText ? JSON.parse(rawText) : null;
    } catch {
        data = null;
    }

    if (!response.ok) {
        console.error('updateEvaluasiMandiri HTTP error', {
            status: response.status,
            data,
            rawText: rawText ? rawText.slice(0, 2000) : rawText,
        });
        const message =
            data?.message ||
            data?.error ||
            (rawText ? `HTTP ${response.status} — ${rawText.slice(0, 300)}` : `HTTP ${response.status} — Gagal memperbarui evaluasi mandiri`);
        const error = new Error(message);
        error.data = data;
        error.status = response.status;
        throw error;
    }

    return data ?? rawText;
}

export async function deleteEvaluasiMandiri(id_tr_evaluasi_mandiri) {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}/evaluasi-mandiri/${id_tr_evaluasi_mandiri}`, {
        method: 'DELETE',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal menghapus evaluasi mandiri');
    }

    return data;
}

export async function exportEvaluasiMandiriPdf(id_tr_evaluasi_mandiri) {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}/evaluasi-mandiri/export/${id_tr_evaluasi_mandiri}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/pdf'
        }
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || 'Gagal mengunduh PDF');
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Evaluasi_Mandiri_${id_tr_evaluasi_mandiri}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
}

export async function validateEvaluasiMandiri(id_tr_evaluasi_mandiri, payload) {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}/evaluasi-mandiri/validate/${id_tr_evaluasi_mandiri}`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal memvalidasi evaluasi mandiri');
    }

    return data;
}

export async function rejectEvaluasiMandiri(id_tr_evaluasi_mandiri, payload) {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}/evaluasi-mandiri/reject/${id_tr_evaluasi_mandiri}`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal menolak evaluasi mandiri');
    }

    return data;
}

export async function signEvaluasiMandiri(id_tr_evaluasi_mandiri) {
    const token = localStorage.getItem('token');

    const response = await fetch(`${API_URL}/evaluasi-mandiri/sign/${id_tr_evaluasi_mandiri}`, {
        method: 'PUT',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({})
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || data.error || 'Gagal menandatangani evaluasi mandiri');
    }

    return data;
}