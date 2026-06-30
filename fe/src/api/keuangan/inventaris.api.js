import api from './keuangan-api';

export const fetchInventarisPerencanaan = async (params = {}) => {
    try {
        const response = await api.get('/inventaris/perencanaan', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};
