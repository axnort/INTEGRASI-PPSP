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

const getDashboardSummary = async () => {
    const res = await fetch(`${API_URL}/dashboard/summary`, { headers: getHeaders() });
    return handleResponse(res);
}

const getDashboardCharts = async () => {
    const res = await fetch(`${API_URL}/dashboard/charts`, { headers: getHeaders() });
    return handleResponse(res);
}

const getDashboardStatistik = async () => {
    const res = await fetch(`${API_URL}/dashboard/statistik`, { headers: getHeaders() });
    return handleResponse(res);
}

const getDashboardPengembangan = async (tahunAjaran, semester) => {
    let url = `${API_URL}/dashboard/pengembangan`;
    const params = new URLSearchParams();
    if (tahunAjaran) params.append('tahun_ajaran', tahunAjaran);
    if (semester) params.append('semester', semester);
    
    if (params.toString()) {
        url += `?${params.toString()}`;
    }
    
    const res = await fetch(url, { headers: getHeaders() });
    return handleResponse(res);
}

export {
    getDashboardSummary,
    getDashboardCharts,
    getDashboardStatistik,
    getDashboardPengembangan
}
