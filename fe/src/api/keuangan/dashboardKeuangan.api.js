import api from './keuangan-api';

export const fetchDashboardKeuanganSummary = async (params = {}) => {
    try {
        const response = await api.get('/dashboard-keuangan/summary', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const fetchDashboardKeuanganCharts = async (params = {}) => {
    try {
        const response = await api.get('/dashboard-keuangan/charts', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};
