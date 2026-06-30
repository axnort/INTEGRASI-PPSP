import api from './keuangan-api';

export const fetchEvaluasiRkt = async (params = {}) => {
    try {
        const response = await api.get('/evaluasi-rkt', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const getEvaluasiRktById = async (id) => {
    try {
        const response = await api.get(`/evaluasi-rkt/${id}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const createEvaluasiRkt = async (data) => {
    try {
        const response = await api.post('/evaluasi-rkt', data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const updateEvaluasiRkt = async (id, data) => {
    try {
        const response = await api.put(`/evaluasi-rkt/${id}`, data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const deleteEvaluasiRkt = async (id) => {
    try {
        const response = await api.delete(`/evaluasi-rkt/${id}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const exportEvaluasiRktExcel = async (params = {}) => {
    try {
        const response = await api.get('/evaluasi-rkt/export/excel', { 
            responseType: 'blob',
            params
        });
        return response;
    } catch (error) {
        throw error;
    }
};

export const verifikasiEvaluasiRkt = async (id) => {
    try {
        const response = await api.post(`/evaluasi-rkt/${id}/verifikasi`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const getEvaluasiRktByProgramKerja = async (idProgramKerja) => {
    try {
        const response = await api.get(`/evaluasi-rkt/program-kerja/${idProgramKerja}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};
