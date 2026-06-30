import api from './keuangan-api';

export const fetchTahunAkademik = async (params) => {
    const response = await api.get('/tahun-akademik', { params });
    return response.data;
};

export const createTahunAkademik = async (data) => {
    const response = await api.post('/tahun-akademik', data);
    return response.data;
};

export const updateTahunAkademik = async (id, data) => {
    const response = await api.put(`/tahun-akademik/${id}`, data);
    return response.data;
};

export const deleteTahunAkademik = async (id) => {
    const response = await api.delete(`/tahun-akademik/${id}`);
    return response.data;
};
