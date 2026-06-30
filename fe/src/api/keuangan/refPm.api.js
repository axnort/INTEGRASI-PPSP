import api from './keuangan-api';

export const fetchRefPm = async (params) => {
    const response = await api.get('/ref-pm', { params });
    return response.data;
};

export const fetchRefPmTree = async (params) => {
    const response = await api.get('/ref-pm/tree', { params });
    return response.data;
};

export const fetchRefPmById = async (id) => {
    const response = await api.get(`/ref-pm/${id}`);
    return response.data;
};

export const createRefPm = async (data) => {
    const response = await api.post('/ref-pm', data);
    return response.data;
};

export const updateRefPm = async (id, data) => {
    const response = await api.put(`/ref-pm/${id}`, data);
    return response.data;
};

export const deleteRefPm = async (id) => {
    const response = await api.delete(`/ref-pm/${id}`);
    return response.data;
};
