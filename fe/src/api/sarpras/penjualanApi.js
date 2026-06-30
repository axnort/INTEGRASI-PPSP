import api from "./axiosInstance";

// =========================
// Helpers
// =========================

// Untuk input type="date"
const toDateInput = (value) => {
  if (!value) return "";
  return String(value).slice(0, 10);
};

// Untuk kirim ke backend datetime
const toDateTimeNow = (dateValue) => {
  if (!dateValue) return null;

  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");

  return `${dateValue} ${hh}:${mm}:${ss}`;
};

// Normalisasi data dari backend
const normalizePenjualan = (item) => ({
  ...item,
  TGL_PENGHAPUSAN_INV: toDateInput(item.TGL_PENGHAPUSAN_INV),
  TGL_PENJUALAN_INV: toDateInput(item.TGL_PENJUALAN_INV),
});

const normalizePenjualanList = (data) => {
  if (!Array.isArray(data)) return [];
  return data.map(normalizePenjualan);
};

// Siapkan payload untuk backend
export const buildPenjualanPayload = (form) => ({
  ...form,
  ID_INVENTARIS: Number(form.ID_INVENTARIS),
  NOMINAL_PENJUALAN: Number(form.NOMINAL_PENJUALAN),
  TGL_PENGHAPUSAN_INV: toDateTimeNow(form.TGL_PENGHAPUSAN_INV),
  TGL_PENJUALAN_INV: form.TGL_PENJUALAN_INV
    ? toDateTimeNow(form.TGL_PENJUALAN_INV)
    : null,
  NIP_VALIDATOR_PENGHAPUSAN: form.NIP_VALIDATOR_PENGHAPUSAN || undefined,
});

// =========================
// API
// =========================

export const getAllPenjualan = async () => {
  const response = await api.get("/tr-penghapusan-inventaris");
  return normalizePenjualanList(response.data);
};

export const getPenjualanById = async (id) => {
  const response = await api.get(`/tr-penghapusan-inventaris/${id}`);
  return normalizePenjualan(response.data);
};

export const createPenjualan = async (payload) => {
  const response = await api.post(
    "/tr-penghapusan-inventaris/create",
    payload
  );
  return response.data;
};

export const updatePenjualan = async (id, payload) => {
  const response = await api.post(
    `/tr-penghapusan-inventaris/update/${id}`,
    payload
  );
  return response.data;
};

export const deletePenjualan = async (id) => {
  const response = await api.delete(
    `/tr-penghapusan-inventaris/delete/${id}`
  );
  return response.data;
};

export const konfirmasiPenjualan = async (id, payload) => {
  const response = await api.post(
    `/tr-penghapusan-inventaris/${id}/konfirmasi`,
    payload
  );
  return response.data;
};

export const jualBarangPenjualan = async (id) => {
  const response = await api.post(`/tr-penghapusan-inventaris/${id}/jual`);
  return response.data;
};

export const tandaiTerjualPenjualan = async (id, payload = {}) => {
  const response = await api.post(`/tr-penghapusan-inventaris/${id}/terjual`, payload);
  return response.data;
};

export default api;
