import api from './keuangan-api';

// ================= LAPORAN PENERIMAAN KM =================
export const fetchLaporanKm = async (params = {}) => {
  const res = await api.get("/reporting-dashboard/laporan-penerimaan-km", { params });
  return res.data;
};

export const exportLaporanKmExcel = async (params = {}) => {
  return api.get("/reporting-dashboard/laporan-penerimaan-km/export/excel", {
    params,
    responseType: "blob",
  });
};

export const exportLaporanKmPdf = async (params = {}) => {
  return api.get("/reporting-dashboard/laporan-penerimaan-km/export/pdf", {
    params,
    responseType: "blob",
  });
};

// ================= LAPORAN PENGELUARAN KK =================
export const fetchLaporanKk = async (params = {}) => {
  const res = await api.get("/reporting-dashboard/laporan-pengeluaran-kk", { params });
  return res.data;
};

export const exportLaporanKkExcel = async (params = {}) => {
  return api.get("/reporting-dashboard/laporan-pengeluaran-kk/export/excel", {
    params,
    responseType: "blob",
  });
};

export const exportLaporanKkPdf = async (params = {}) => {
  return api.get("/reporting-dashboard/laporan-pengeluaran-kk/export/pdf", {
    params,
    responseType: "blob",
  });
};

// ================= LAPORAN RKAS =================
export const fetchLaporanRkas = async (params = {}) => {
  const res = await api.get("/reporting-dashboard/laporan-rkas", { params });
  return res.data;
};

export const exportLaporanRkasExcel = async (params = {}) => {
  return api.get("/reporting-dashboard/laporan-rkas/export/excel", {
    params,
    responseType: "blob",
  });
};

export const exportLaporanRkasPdf = async (params = {}) => {
  return api.get("/reporting-dashboard/laporan-rkas/export/pdf", {
    params,
    responseType: "blob",
  });
};

// ================= LAPORAN YAYASAN =================
export const fetchLaporanYayasan = async (params = {}) => {
  const res = await api.get("/yayasan", { params });
  return res.data;
};

export const exportLaporanYayasanExcel = async (params = {}) => {
  return api.get("/yayasan/export/excel", {
    params,
    responseType: "blob",
  });
};

// ================= LAPORAN KAS UMUM =================
export const fetchLaporanKasUmum = async (params = {}) => {
  const res = await api.get("/reporting-dashboard/laporan-kas-umum", { params });
  return res.data;
};

export const exportLaporanKasUmumExcel = async (params = {}) => {
  return api.get("/reporting-dashboard/laporan-kas-umum/export/excel", {
    params,
    responseType: "blob",
  });
};

export const exportLaporanKasUmumPdf = async (params = {}) => {
  return api.get("/reporting-dashboard/laporan-kas-umum/export/pdf", {
    params,
    responseType: "blob",
  });
};
