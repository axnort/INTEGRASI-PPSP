import api from './keuangan-api';

export const fetchRefPenerimaan = async (params) => {
    const response = await api.get('/ref-penerimaan', { params });
    return response.data;
};

export const fetchRefPenerimaanTree = async (params) => {
    const response = await api.get('/ref-penerimaan/tree', { params });
    return response.data;
};

export const fetchRefPenerimaanById = async (id) => {
    const response = await api.get(`/ref-penerimaan/${id}`);
    return response.data;
};

export const createRefPenerimaan = async (data) => {
    const response = await api.post('/ref-penerimaan', data);
    return response.data;
};

export const updateRefPenerimaan = async (id, data) => {
    const response = await api.put(`/ref-penerimaan/${id}`, data);
    return response.data;
};

export const deleteRefPenerimaan = async (id) => {
    const response = await api.delete(`/ref-penerimaan/${id}`);
    return response.data;
};
