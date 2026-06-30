import api from './keuangan-api';

// GET LIST (paginated)
export const fetchFpd = async (params = {}) => {
  const res = await api.get("/fpd", { params });
  return res.data;
};

// DETAIL
export const getFpdById = async (id) => {
  const res = await api.get(`/fpd/${id}`);
  return res.data;
};

// CREATE
export const createFpd = async (data) => {
  const res = await api.post("/fpd", data);
  return res.data;
};

// UPDATE
export const updateFpd = async (id, data) => {
  const res = await api.put(`/fpd/${id}`, data);
  return res.data;
};

// DELETE
export const deleteFpd = async (id) => {
  const res = await api.delete(`/fpd/${id}`);
  return res.data;
};

// VERIFIKASI
export const verifikasiFpd = async (id) => {
  const res = await api.post(`/fpd/${id}/verifikasi`);
  return res.data;
};

// EXPORT EXCEL
export const exportFpdExcel = async () => {
  const res = await api.get("/fpd/export/excel", {
    responseType: "blob",
  });
  return res;
};
