import api from './keuangan-api';

// GET LIST
export const fetchRka = async (params = {}) => {
  const res = await api.get("/rka", { params });
  return res.data;
};

// DETAIL
export const getRkaById = async (id) => {
  const res = await api.get(`/rka/${id}`);
  return res.data;
};

// CREATE
export const createRka = async (data) => {
  const res = await api.post("/rka", data);
  return res.data;
};

// UPDATE
export const updateRka = async (id, data) => {
  const res = await api.put(`/rka/${id}`, data);
  return res.data;
};

// DELETE
export const deleteRka = async (id) => {
  const res = await api.delete(`/rka/${id}`);
  return res.data;
};

// GET RKA BY PROGRAM KERJA (untuk detail modal verifikasi)
export const getRkaByProgramKerja = async (idProgramKerja) => {
  const res = await api.get(`/rka/program-kerja/${idProgramKerja}`);
  return res.data;
};

// VERIFIKASI RKA (mengisi NIP_VALIDATOR_PROGKER di MST_PROGRAM_KERJA)
export const verifikasiRka = async (idProgramKerja) => {
  const res = await api.post(`/rka/program-kerja/${idProgramKerja}/verifikasi`);
  return res.data;
};

// EXPORT EXCEL
export const exportRkaExcel = async () => {
  const res = await api.get("/rka/export/excel", {
    responseType: "blob",
  });
  return res;
};

// EXPORT PDF
export const exportRkaPdf = async () => {
  const res = await api.get("/rka/export/pdf", {
    responseType: "blob",
  });
  return res;
};
