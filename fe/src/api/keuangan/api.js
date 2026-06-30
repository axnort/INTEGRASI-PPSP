import axios from 'axios';
import Swal from 'sweetalert2';

// Konfigurasi dasar untuk menghubungi backend Laravel
const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const api = axios.create({
    baseURL: API_URL, // Ambil dari .env atau default ke localhost
    headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
    }
});

// Interceptor Request: Secara otomatis menyisipkan Token di setiap panggilan API ke backend
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => {
    return Promise.reject(error);
});

let isAlertShown = false;

api.interceptors.response.use((response) => {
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
    if (error.response && error.response.status === 401) {
        console.error('API 401 ERROR ON URL:', error.config?.url);
        // Hapus token jika ditolak oleh backend (misalnya karena terhapus atau login di device B)
        localStorage.removeItem('token');

        if (!isAlertShown && window.location.pathname !== '/login') {
            isAlertShown = true;
            Swal.fire({
                title: 'Sesi Berakhir',
                text: 'Sesi Anda telah berakhir atau Anda masuk dari perangkat lain. Silakan login kembali.',
                icon: 'warning',
                confirmButtonColor: '#265F9C',
                confirmButtonText: 'OK'
            }).then(() => {
                isAlertShown = false;
                window.location.href = '/login';
            });
        }
    }
    return Promise.reject(error);
});

export default api;
