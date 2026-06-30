import api from './keuangan-api';

// GET LIST
export const fetchRkt = async (params = {}) => {
  const res = await api.get("/rkt", { params });
  return res.data;
};

// DETAIL
export const getRktById = async (id) => {
  const res = await api.get(`/rkt/${id}`);
  return res.data;
};

// CREATE
export const createRkt = async (data) => {
  const res = await api.post("/rkt", data);
  return res.data;
};

// UPDATE
export const updateRkt = async (id, data) => {
  const res = await api.put(`/rkt/${id}`, data);
  return res.data;
};

// DELETE
export const deleteRkt = async (id) => {
  const res = await api.delete(`/rkt/${id}`);
  return res.data;
};

// VERIFIKASI
export const verifikasiRkt = async (id) => {
  const res = await api.post(`/rkt/${id}/verifikasi`);
  return res.data;
};

// GET ELIGIBLE FOR EVALUASI
export const fetchRktEligibleEvaluasi = async (params = {}) => {
  const res = await api.get("/rkt/eligible-evaluasi", { params });
  return res.data;
};

// EXPORT EXCEL
export const exportRktExcel = async (params = {}) => {
  const res = await api.get("/rkt/export/excel", {
    params,
    responseType: "blob",
  });
  return res;
};
