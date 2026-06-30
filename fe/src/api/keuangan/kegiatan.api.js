import api from './keuangan-api';

export const fetchKegiatan = async (params) => {
    const response = await api.get('/kegiatan', { params });
    return response.data;
};

export const searchKegiatan = async (params) => {
    const response = await api.get('/kegiatan/search', { params });
    return response.data;
};

export const fetchAllKegiatan = async () => {
    // Digunakan untuk dropdown pilihan Parent Kegiatan (tanpa pagination)
    const response = await api.get('/kegiatan', { params: { per_page: 1000 } });
    return response.data;
};

export const createKegiatan = async (data) => {
    const response = await api.post('/kegiatan', data);
    return response.data;
};

export const updateKegiatan = async (id, data) => {
    const response = await api.put(`/kegiatan/${id}`, data);
    return response.data;
};

export const deleteKegiatan = async (id) => {
    const response = await api.delete(`/kegiatan/${id}`);
    return response.data;
};

export const exportKegiatanExcel = async (params) => {
    return api.get('/kegiatan/export/excel', {
        params,
        responseType: 'blob',
    });
};

export const exportKegiatanPdf = async (params) => {
    return api.get('/kegiatan/export/pdf', {
        params,
        responseType: 'blob',
    });
};
