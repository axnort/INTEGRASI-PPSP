import api from './keuangan-api';

export const fetchJenisTagihan = async (params = {}) => {
  const res = await api.get('/jenis-tagihan', { params });
  return res.data;
};

export const getJenisTagihanById = async (id) => {
  const res = await api.get(`/jenis-tagihan/${id}`);
  return res.data;
};

export const createJenisTagihan = async (data) => {
  const res = await api.post('/jenis-tagihan', data);
  return res.data;
};

export const updateJenisTagihan = async (id, data) => {
  const res = await api.put(`/jenis-tagihan/${id}`, data);
  return res.data;
};

export const deleteJenisTagihan = async (id) => {
  const res = await api.delete(`/jenis-tagihan/${id}`);
  return res.data;
};
