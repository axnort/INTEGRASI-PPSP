import api from './keuangan-api';

export const fetchPenerimaan = async (params) => {
    const response = await api.get('/pencatatan-penerimaan', { params });
    return response.data;
};

export const fetchPenerimaanById = async (id) => {
    const response = await api.get(`/pencatatan-penerimaan/${id}`);
    return response.data;
};

export const createPenerimaan = async (data) => {
    const response = await api.post('/pencatatan-penerimaan', data);
    return response.data;
};

export const updatePenerimaan = async (id, data) => {
    const response = await api.put(`/pencatatan-penerimaan/${id}`, data);
    return response.data;
};

export const deletePenerimaan = async (id) => {
    const response = await api.delete(`/pencatatan-penerimaan/${id}`);
    return response.data;
};

export const exportPenerimaanExcel = async (params) => {
    const response = await api.get('/pencatatan-penerimaan/export/excel', {
        params,
        responseType: 'blob',
    });
    return response.data;
};

export const exportPenerimaanPdf = async (params) => {
    const response = await api.get('/pencatatan-penerimaan/export/pdf', {
        params,
        responseType: 'blob',
    });
    return response.data;
};

// Referensi
export const fetchRefSumberDana = async () => {
    const response = await api.get('/sumber-dana');
    return response.data;
};

export const fetchRefPenerimaan = async () => {
    const response = await api.get('/ref-penerimaan');
    return response.data;
};
