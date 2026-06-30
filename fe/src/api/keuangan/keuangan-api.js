import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const apiKeuangan = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }
});

apiKeuangan.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    const siswaToken = localStorage.getItem('siswa_token');
    
    let activeToken = token;
    
    if (window.location.pathname.startsWith('/siswa')) {
        activeToken = siswaToken || token;

        // Redirect URL to use /siswa/ prefix for specific endpoints to avoid 403
        if (config.url.startsWith('/metode-pembayaran') || config.url.startsWith('/tagihan-siswa')) {
            config.url = '/siswa' + config.url;
        }
    } else if (!activeToken && siswaToken) {
        activeToken = siswaToken;
    }

    if (activeToken) {
        config.headers.Authorization = `Bearer ${activeToken}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

apiKeuangan.interceptors.response.use((response) => {
    if (response.data && typeof response.data === 'object') {
        // Map backend 'status' to 'success' expected by FE
        if (response.data.status !== undefined && response.data.success === undefined) {
            response.data.success = response.data.status;
        }

        // Handle double-nested response (e.g. from PencatatanPenerimaanController)
        if (response.data.data && response.data.data.status !== undefined && response.data.data.data !== undefined) {
            const nested = response.data.data;
            const extraKeys = Object.keys(nested).filter(k => !['status', 'message', 'data'].includes(k));
            
            if (nested.data && nested.data.items !== undefined) {
                response.data.meta = nested.data.meta;
                response.data.data = nested.data.items;
            } else {
                response.data.data = nested.data;
            }

            extraKeys.forEach(k => {
                response.data[k] = nested[k];
            });
        } 
        // Handle custom reports with data and summary
        else if (response.data.data && response.data.data.data !== undefined && response.data.data.summary !== undefined) {
            response.data.summary = response.data.data.summary;
            response.data.data = response.data.data.data;
        }
        // Handle standard paginated response
        else if (response.data.data && response.data.data.items !== undefined && response.data.data.meta !== undefined) {
            response.data.meta = response.data.data.meta;
            response.data.data = response.data.data.items;
        }
    }
    return response;
}, (error) => {
    return Promise.reject(error);
});

export default apiKeuangan;
