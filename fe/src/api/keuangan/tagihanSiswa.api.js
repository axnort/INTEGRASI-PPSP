import api from './keuangan-api';

export const fetchTagihanSiswa = async (params) => {
    const response = await api.get('/tagihan-siswa', { params });
    return response.data;
};

export const fetchSiswaAktif = async (params = {}) => {
    const response = await api.get('/tagihan-siswa/siswa-aktif', { params });
    return response.data;
};

export const fetchRiwayatPembayaran = async (params) => {
    const response = await api.get('/tagihan-siswa/riwayat-pembayaran', { params });
    return response.data;
};

export const getTagihanSiswaById = async (id) => {
    const response = await api.get(`/tagihan-siswa/${id}`);
    return response.data;
};

export const bayarTagihan = async (id, formData) => {
    // Gunakan konfigurasi multipart/form-data
    const response = await api.post(`/tagihan-siswa/${id}/bayar`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const createTagihanSiswa = async (data) => {
    const response = await api.post('/tagihan-siswa', data);
    return response.data;
};

export const updateTagihanSiswa = async (id, data) => {
    const response = await api.put(`/tagihan-siswa/${id}`, data);
    return response.data;
};

export const deleteTagihanSiswa = async (id) => {
    const response = await api.delete(`/tagihan-siswa/${id}`);
    return response.data;
};

export const exportTagihanSiswaExcel = async (params = {}) => {
    const response = await api.get('/tagihan-siswa/export', {
        params,
        responseType: 'blob',
    });
    return response;
};

export const verifikasiPembayaran = async (id, data = {}) => {
    const response = await api.post(`/tagihan-siswa/pembayaran/${id}/verifikasi`, data);
    return response.data;
};
