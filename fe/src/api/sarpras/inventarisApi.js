import api from "./axiosInstance";

export const getAllInventaris = async () => {
  const response = await api.get("/mst-inventaris");
  return response.data;
};

export const getInventarisById = async (id) => {
  const response = await api.get(`/mst-inventaris/${id}`);
  return response.data;
};

export const createInventaris = async (payload) => {
  const response = await api.post("/mst-inventaris/create", payload);
  return response.data;
};

export const updateInventaris = async (id, payload) => {
  const response = await api.post(`/mst-inventaris/update/${id}`, payload);
  return response.data;
};

export const deleteInventaris = async (id) => {
  const response = await api.delete(`/mst-inventaris/delete/${id}`);
  return response.data;
};

export default api;
