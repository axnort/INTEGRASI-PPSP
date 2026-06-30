import api from './keuangan-api';

// GET LIST
export const fetchSumberDana = async (params = {}) => {
  const res = await api.get("/sumber-dana", { params });
  return res.data;
};

// GET TREE
export const fetchSumberDanaTree = async (params = {}) => {
  const res = await api.get("/sumber-dana/tree", { params });
  return res.data;
};

// DETAIL
export const getSumberDanaById = async (id) => {
  const res = await api.get(`/sumber-dana/${id}`);
  return res.data;
};

// CREATE
export const createSumberDana = async (data) => {
  const res = await api.post("/sumber-dana", data);
  return res.data;
};

// UPDATE
export const updateSumberDana = async (id, data) => {
  const res = await api.put(`/sumber-dana/${id}`, data);
  return res.data;
};

// DELETE
export const deleteSumberDana = async (id) => {
  const res = await api.delete(`/sumber-dana/${id}`);
  return res.data;
};
