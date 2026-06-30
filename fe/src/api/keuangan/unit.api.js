import api from './keuangan-api';

export const fetchUnit = async (params = {}) => {
  const res = await api.get('/unit', { params });
  return res.data;
};

export const getUnitById = async (id) => {
  const res = await api.get(`/unit/${id}`);
  return res.data;
};

export const createUnit = async (data) => {
  const res = await api.post('/unit', data);
  return res.data;
};

export const updateUnit = async (id, data) => {
  const res = await api.put(`/unit/${id}`, data);
  return res.data;
};

export const deleteUnit = async (id) => {
  const res = await api.delete(`/unit/${id}`);
  return res.data;
};
