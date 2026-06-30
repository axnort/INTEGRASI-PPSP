import api from './keuangan-api';

export const fetchJenisPembayaran = async (params = {}) => {
  const res = await api.get('/metode-pembayaran', { params });
  return res.data;
};

export const getJenisPembayaranById = async (id) => {
  const res = await api.get(`/metode-pembayaran/${id}`);
  return res.data;
};

export const createJenisPembayaran = async (data) => {
  const res = await api.post('/metode-pembayaran', data);
  return res.data;
};

export const updateJenisPembayaran = async (id, data) => {
  const res = await api.put(`/metode-pembayaran/${id}`, data);
  return res.data;
};

export const deleteJenisPembayaran = async (id) => {
  const res = await api.delete(`/metode-pembayaran/${id}`);
  return res.data;
};

export const exportJenisPembayaranExcel = async (params = {}) => {
  const res = await api.get('/metode-pembayaran/export/excel', {
    params,
    responseType: 'blob',
  });
  return res;
};

export const exportJenisPembayaranPdf = async (params = {}) => {
  const res = await api.get('/metode-pembayaran/export/pdf', {
    params,
    responseType: 'blob',
  });
  return res;
};
