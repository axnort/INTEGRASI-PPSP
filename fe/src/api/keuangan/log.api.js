import api from './keuangan-api';

export const fetchAccessLogs = async (params) => {
    const response = await api.get('/log/akses', { params });
    return response.data;
};

export const fetchActivityLogs = async (params) => {
    const response = await api.get('/log/aktivitas', { params });
    return response.data;
};
