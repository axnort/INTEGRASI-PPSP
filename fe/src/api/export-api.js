import { downloadPdfFromFetch } from '../helper/export-helper.js';

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

// FR 105 - Jurnal Harian Guru PDF
export const exportJurnalGuruPdf = async (id) => {
    return downloadPdfFromFetch(`${API_URL}/jurnal-guru/export/${id}`, `Jurnal_Guru_${id}.pdf`);
};

// FR 106 - Jurnal Manajemen PDF
export const exportJurnalManajemenPdf = async (id) => {
    return downloadPdfFromFetch(`${API_URL}/jurnal-manajemen/export/${id}`, `Jurnal_Manajemen_${id}.pdf`);
};

// FR 107 - Jurnal Wali PDF
export const exportJurnalWaliPdf = async (id) => {
    return downloadPdfFromFetch(`${API_URL}/jurnal-wali/export/${id}`, `Jurnal_Wali_${id}.pdf`);
};

// FR 108 - Jurnal Karyawan PDF
export const exportJurnalKaryawanPdf = async (id) => {
    return downloadPdfFromFetch(`${API_URL}/jurnal-karyawan/export/${id}`, `Jurnal_Karyawan_${id}.pdf`);
};

// FR 109 - Evaluasi Mandiri PDF
export const exportEvaluasiMandiriPdf = async (id) => {
    return downloadPdfFromFetch(`${API_URL}/evaluasi-mandiri/export/${id}`, `Evaluasi_Mandiri_${id}.pdf`);
};

// FR 110 - PKG PDF
export const exportPkgPdf = async (id) => {
    return downloadPdfFromFetch(`${API_URL}/pkg/export/${id}`, `PKG_${id}.pdf`);
};
