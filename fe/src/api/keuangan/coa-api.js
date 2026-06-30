import apiKeuangan from "./keuangan-api";

// GET LIST
export const fetchCoa = async (params = {}) => {
  const res = await apiKeuangan.get("/coa/tree", { params });
  return res.data;
};

// DETAIL
export const getCoaById = async (id) => {
  const res = await apiKeuangan.get(`/coa/${id}`);
  return res.data;
};

// CREATE
export const createCoa = async (data) => {
  const res = await apiKeuangan.post("/coa", data);
  return res.data;
};

// UPDATE
export const updateCoa = async (id, data) => {
  const res = await apiKeuangan.put(`/coa/${id}`, data);
  return res.data;
};

// DELETE
export const deleteCoa = async (id) => {
  const res = await apiKeuangan.delete(`/coa/${id}`);
  return res.data;
};

// EXPORT EXCEL
export const exportCoaExcel = async () => {
  const res = await apiKeuangan.get("/coa/export/excel", {
    responseType: "blob",
  });
  return res;
};

// EXPORT PDF
export const exportCoaPdf = async () => {
  const res = await apiKeuangan.get("/coa/export/pdf", {
    responseType: "blob",
  });
  return res;
};
