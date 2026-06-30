import api from './keuangan-api';

export const fetchMetodePembayaran = async (params) => {
    const response = await api.get('/metode-pembayaran', { params });
    return response.data;
};
