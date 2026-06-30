import api from './keuangan-api';

export const fetchTarif = async (params) => {
    const response = await api.get('/tarif', { params });
    return response.data;
};

export const fetchTarifById = async (id) => {
    const response = await api.get(`/tarif/${id}`);
    return response.data;
};

export const createTarif = async (data) => {
    const response = await api.post('/tarif', data);
    return response.data;
};

export const updateTarif = async (id, data) => {
    const response = await api.put(`/tarif/${id}`, data);
    return response.data;
};

export const deleteTarif = async (id) => {
    const response = await api.delete(`/tarif/${id}`);
    return response.data;
};

export const exportTarifExcel = async (params) => {
    const response = await api.get('/tarif/export/excel', { 
        params,
        responseType: 'blob' 
    });
    return response;
};

export const exportTarifPdf = async (params) => {
    const response = await api.get('/tarif/export/pdf', { 
        params,
        responseType: 'blob' 
    });
    return response;
};
