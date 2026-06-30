import api from './keuangan-api';

export const fetchDashboardRktSummary = async (params = {}) => {
    try {
        const response = await api.get('/dashboard-rkt/summary', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};
