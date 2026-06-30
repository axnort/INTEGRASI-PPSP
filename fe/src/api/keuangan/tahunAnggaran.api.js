import api from './keuangan-api';

// GET LIST
export const fetchTahunAnggaran = async (params = {}) => {
  const res = await api.get("/tahun-anggaran", { params });
  return res.data;
};

// DETAIL
export const getTahunAnggaranById = async (id) => {
  const res = await api.get(`/tahun-anggaran/${id}`);
  return res.data;
};

// CREATE
export const createTahunAnggaran = async (data) => {
  const res = await api.post("/tahun-anggaran", data);
  return res.data;
};

// UPDATE
export const updateTahunAnggaran = async (id, data) => {
  const res = await api.put(`/tahun-anggaran/${id}`, data);
  return res.data;
};

// DELETE
export const deleteTahunAnggaran = async (id) => {
  const res = await api.delete(`/tahun-anggaran/${id}`);
  return res.data;
};
