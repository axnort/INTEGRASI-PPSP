import api from './keuangan-api';

// ==========================================
// JABATAN (ROLE)
// ==========================================
export const fetchJabatan = async (params = {}) => {
    try {
        const response = await api.get('/hak-akses/jabatan', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const updateJabatanMenus = async (id, menuIds) => {
    try {
        const response = await api.put(`/hak-akses/jabatan/${id}/menus`, { menu_ids: menuIds });
        return response.data;
    } catch (error) {
        throw error;
    }
};

// ==========================================
// KARYAWAN & JABATAN ASSIGNMENT
// ==========================================
export const fetchKaryawan = async (params = {}) => {
    try {
        const response = await api.get('/hak-akses/karyawan', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const fetchKaryawanDetail = async (nip) => {
    try {
        const response = await api.get(`/hak-akses/karyawan/${nip}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const assignJabatan = async (nip, data) => {
    try {
        const response = await api.post(`/hak-akses/karyawan/${nip}/jabatan`, data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const updateJabatanAssignment = async (id, data) => {
    try {
        const response = await api.put(`/hak-akses/karyawan-jabatan/${id}`, data);
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const removeJabatanAssignment = async (id) => {
    try {
        const response = await api.delete(`/hak-akses/karyawan-jabatan/${id}`);
        return response.data;
    } catch (error) {
        throw error;
    }
};

// ==========================================
// REFERENCES (MENU & SISTEM INFORMASI)
// ==========================================
export const fetchMenus = async (params = {}) => {
    try {
        const response = await api.get('/hak-akses/menus', { params });
        return response.data;
    } catch (error) {
        throw error;
    }
};

export const fetchSistemInformasi = async () => {
    try {
        const response = await api.get('/hak-akses/sistem-informasi');
        return response.data;
    } catch (error) {
        throw error;
    }
};
