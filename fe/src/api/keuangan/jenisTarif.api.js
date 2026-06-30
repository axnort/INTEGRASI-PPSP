import api from './keuangan-api';

export const fetchJenisTarif = async (params = {}) => {
  const res = await api.get('/jenis-tarif', { params });
  return res.data;
};

export const getJenisTarifById = async (id) => {
  const res = await api.get(`/jenis-tarif/${id}`);
  return res.data;
};

export const createJenisTarif = async (data) => {
  const res = await api.post('/jenis-tarif', data);
  return res.data;
};

export const updateJenisTarif = async (id, data) => {
  const res = await api.put(`/jenis-tarif/${id}`, data);
  return res.data;
};

export const deleteJenisTarif = async (id) => {
  const res = await api.delete(`/jenis-tarif/${id}`);
  return res.data;
};

export const exportJenisTarifExcel = async (params = {}) => {
  const res = await api.get('/jenis-tarif/export/excel', {
    params,
    responseType: 'blob',
  });
  return res;
};

export const exportJenisTarifPdf = async (params = {}) => {
  const res = await api.get('/jenis-tarif/export/pdf', {
    params,
    responseType: 'blob',
  });
  return res;
};
