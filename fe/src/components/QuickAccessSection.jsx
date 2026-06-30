import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router";
import { motion, AnimatePresence } from "framer-motion";
import { useAlert } from "../hooks/useAlert.js";

const ALL_SHORTCUTS = [
    // Master Data
    { id: "kelola-jabatan", name: "Master Jabatan", path: "/sdm/jabatan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>, color: "#4f46e5", requiredMenu: "jabatan_read" },
    { id: "kelola-unit", name: "Master Unit", path: "/sdm/unit", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>, color: "#2563eb", requiredMenu: "unit_read" },
    { id: "tambah-karyawan", name: "Tambah Karyawan", path: "/sdm/karyawan/create", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" /></svg>, color: "#3b82f6", requiredMenu: "karyawan_create" },
    { id: "kelola-karyawan", name: "Kelola Karyawan", path: "/sdm/karyawan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>, color: "#6366f1", requiredMenu: "karyawan_read" },
    { id: "dokumen-karyawan", name: "Dokumen Karyawan", path: "/sdm/dokumen-karyawan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>, color: "#8b5cf6", requiredMenu: "dokumen_karyawan_read" },

    // Sistem Informasi
    { id: "kelola-si", name: "Sistem Informasi", path: "/sdm/si", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>, color: "#0ea5e9", requiredMenu: "si_read" },
    { id: "kelola-menu", name: "Kelola Menu SI", path: "/sdm/si-menu", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>, color: "#0284c7", requiredMenu: "si_menu_read" },
    { id: "assign-menu", name: "Assign Menu", path: "/sdm/assign-menu", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" /></svg>, color: "#0369a1", requiredMenu: "assign_menu" },
    { id: "assign-jabatan", name: "Assign Jabatan", path: "/sdm/assign-jabatan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>, color: "#075985", requiredMenu: "assign_jabatan" },

    // Jurnal
    { id: "jurnal-karyawan", name: "Isi Jurnal Karyawan", path: "/sdm/jurnal-karyawan/create", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>, color: "#f59e0b", requiredMenu: "jurnal_karyawan_create" },
    { id: "daftar-jurnal-karyawan", name: "Daftar Jurnal Krywn", path: "/sdm/daftar-jurnal-karyawan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>, color: "#d97706", requiredMenu: "jurnal_karyawan_read" },
    { id: "jurnal-guru", name: "Isi Jurnal Guru", path: "/sdm/jurnal-guru/create", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>, color: "#14b8a6", requiredMenu: "jurnal_guru_create" },
    { id: "daftar-jurnal-guru", name: "Daftar Jurnal Guru", path: "/sdm/daftar-jurnal-guru", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>, color: "#0d9488", requiredMenu: "jurnal_guru_read" },
    { id: "jurnal-manajemen", name: "Isi Jurnal Mnjm", path: "/sdm/jurnal-manajemen/create", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>, color: "#8b5cf6", requiredMenu: "jurnal_manajemen_create" },
    { id: "daftar-jurnal-manajemen", name: "Daftar Jurnal Mnjm", path: "/sdm/daftar-jurnal-manajemen", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>, color: "#7c3aed", requiredMenu: "jurnal_manajemen_read" },
    { id: "jurnal-wali", name: "Isi Jurnal Wali", path: "/sdm/jurnal-wali-kelas/create", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>, color: "#ec4899", requiredMenu: "jurnal_wali_kelas_create" },
    { id: "daftar-jurnal-wali", name: "Daftar Jurnal Wali", path: "/sdm/daftar-jurnal-wali", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>, color: "#db2777", requiredMenu: "jurnal_wali_read" },

    // Evaluasi & PKG
    { id: "evaluasi-mandiri", name: "Isi Evaluasi Mandiri", path: "/sdm/evaluasi-mandiri/create", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>, color: "#10b981", requiredMenu: "evaluasi_mandiri_create" },
    { id: "daftar-evaluasi-mandiri", name: "Daftar Evaluasi Mandiri", path: "/sdm/daftar-evaluasi-mandiri", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>, color: "#059669", requiredMenu: "evaluasi_mandiri_read" },
    { id: "master-evaluasi-mandiri", name: "Master Evaluasi", path: "/sdm/mst-evaluasi-mandiri", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16m-7 6h7" /></svg>, color: "#047857", requiredMenu: "mst_evaluasi_mandiri_read" },
    { id: "jadwal-pkg", name: "Jadwal PKG", path: "/sdm/pkg/jadwal", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>, color: "#6ee7b7", requiredMenu: "pkg_schedule" },
    { id: "buat-pkg", name: "Buat PKG", path: "/sdm/pkg/create", icon: <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-notepad-text-icon lucide-notepad-text"><path d="M8 2v4" /><path d="M12 2v4" /><path d="M16 2v4" /><rect width="16" height="18" x="4" y="4" rx="2" /><path d="M8 10h6" /><path d="M8 14h8" /><path d="M8 18h5" /></svg>, color: "#34d399", requiredMenu: "pkg_create" },
    { id: "master-pkg", name: "Master PKG", path: "/sdm/mst-pkg", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h7" /></svg>, color: "#059669", requiredMenu: "mst_pkg_read" },
    { id: "validasi-pkg", name: "Validasi PKG", path: "/sdm/pkg/validasi", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "#10b981", requiredMenu: "pkg_sign" },

    // Presensi & Izin
    { id: "presensi-guru", name: "Daftar Presensi Guru", path: "/sdm/presensi-guru", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>, color: "#6366f1", requiredMenu: "presensi_guru_read" },
    { id: "presensi-saya-guru", name: "Presensi Saya (Guru)", path: "/sdm/presensi-guru-saya", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>, color: "#4f46e5", requiredMenu: "presensi_guru_saya" },
    { id: "presensi-karyawan", name: "Daftar Presensi Krywn", path: "/sdm/presensi-karyawan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>, color: "#3b82f6", requiredMenu: "presensi_karyawan_read" },
    { id: "presensi-saya-karyawan", name: "Presensi Saya (Krywn)", path: "/sdm/presensi-saya-karyawan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>, color: "#2563eb", requiredMenu: "presensi_karyawan_saya" },
    { id: "ijin-guru", name: "Buat Izin Guru", path: "/sdm/presensi/ijin-guru", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>, color: "#f43f5e", requiredMenu: "ijin_guru_create" },
    { id: "ijin-karyawan", name: "Buat Izin Karyawan", path: "/sdm/presensi/ijin-karyawan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>, color: "#e11d48", requiredMenu: "ijin_karyawan_create" },
    { id: "ijin-saya", name: "Izin Saya", path: "/sdm/presensi/ijin-saya", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>, color: "#be123c", requiredMenu: "ijin_saya_read" },
    { id: "validasi-ijin-guru", name: "Validasi Izin Guru", path: "/sdm/presensi/validasi-ijin-guru", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "#f43f5e", requiredMenu: "ijin_guru_review" },
    { id: "validasi-ijin-karyawan", name: "Validasi Izin Krywn", path: "/sdm/presensi/validasi-ijin-karyawan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "#e11d48", requiredMenu: "ijin_karyawan_review" },

    // Pengembangan SDM
    { id: "upload-pelatihan", name: "Upload Pelatihan", path: "/sdm/bukti-pelatihan", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>, color: "#06b6d4", requiredMenu: "bukti_pelatihan_read" },
    { id: "validasi-pelatihan", name: "Validasi Pelatihan", path: "/sdm/bukti-pelatihan/validasi", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "#0891b2", requiredMenu: "bukti_pelatihan_review" },
    { id: "pengembangan-sdm", name: "Pengembangan SDM", path: "/sdm/pengembangan-sdm", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>, color: "#0ea5e9", requiredMenu: "dashboard_pengembangan_read" },

    // Umum & Pengaturan
    { id: "validasi-qr", name: "Validasi QR Code", path: "/sdm/signature/validasi", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>, color: "#ef4444", requiredMenu: null },
    { id: "log-aktivitas", name: "Log Aktivitas", path: "/sdm/log", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "#64748b", requiredMenu: "log_read" },
    { id: "log-saya", name: "Log Saya", path: "/sdm/my-log", icon: <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>, color: "#475569", requiredMenu: "my_log_read" }
];

export default function QuickAccessSection({ userMenus = [], roleKey = 'global' }) {
    const storageKey = `sim_sdm_quick_access_${roleKey}`;
    const [selectedIds, setSelectedIds] = useState([]);
    const [isManaging, setIsManaging] = useState(false);
    const { error: errorMsg } = useAlert();

    useEffect(() => {
        const saved = localStorage.getItem(storageKey);
        if (saved) {
            try {
                setSelectedIds(JSON.parse(saved));
                return;
            } catch (e) {
                console.error("Failed to parse quick access settings", e);
            }
        }

        // Auto-select based on user permissions if no saved settings
        if (userMenus && userMenus.length > 0) {
            const defaultAccessible = ALL_SHORTCUTS.filter(s =>
                !s.requiredMenu || userMenus.includes(s.requiredMenu)
            ).slice(0, 8).map(s => s.id);
            setSelectedIds(defaultAccessible);
        } else {
            const defaultAccessible = ALL_SHORTCUTS.filter(s => !s.requiredMenu).slice(0, 8).map(s => s.id);
            setSelectedIds(defaultAccessible);
        }
    }, [userMenus, roleKey, storageKey]);

    const saveSettings = (newIds) => {
        setSelectedIds(newIds);
        localStorage.setItem(storageKey, JSON.stringify(newIds));
    };

    // Filter shortcuts based on user permissions
    const accessibleShortcuts = ALL_SHORTCUTS.filter(s =>
        !s.requiredMenu || userMenus.includes(s.requiredMenu)
    );

    const displayedShortcuts = accessibleShortcuts.filter(s => selectedIds.includes(s.id));

    const toggleShortcut = (id) => {
        if (selectedIds.includes(id)) {
            saveSettings(selectedIds.filter(i => i !== id));
        } else {
            if (displayedShortcuts.length >= 8) {
                errorMsg("Maksimal 8 akses cepat.");
                return;
            }
            saveSettings([...selectedIds, id]);
        }
    };

    return (
        <div className="space-y-4">
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <span className="text-brand-primary-500">
                        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                        </svg>
                    </span>
                    <h4 className="text-lg font-bold text-gray-800 m-0">Akses Cepat</h4>
                </div>
                <button
                    onClick={() => setIsManaging(true)}
                    className="text-sm font-medium text-brand-primary-600 hover:text-brand-primary-700 transition-colors flex items-center gap-1 bg-brand-primary-50 px-3 py-1.5 rounded-lg"
                >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    </svg>
                    Kustomisasi
                </button>
            </div>

            <motion.div
                layout
                className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-4"
                style={{ gap: '4px' }}
            >
                <AnimatePresence mode="popLayout">
                    {displayedShortcuts.map((shortcut) => (
                        <motion.div
                            key={shortcut.id}
                            layout
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            whileHover={{ y: -5 }}
                            className="relative group"
                        >
                            <Link
                                to={shortcut.path}
                                className="flex flex-col items-center justify-center p-4 bg-white rounded-lg border border-slate-200 shadow-sm hover:shadow-md transition-all h-full aspect-square text-center"
                            >
                                <div
                                    className="w-12 h-12 rounded-lg mb-3 flex items-center justify-center text-2xl shadow-inner"
                                    style={{ backgroundColor: `${shortcut.color}15`, color: shortcut.color }}
                                >
                                    {shortcut.icon}
                                </div>
                                <span className="text-xs font-bold text-slate-700 leading-tight" style={{ fontFamily: 'var(--font-body, Roboto)' }}>
                                    {shortcut.name}
                                </span>
                            </Link>
                        </motion.div>
                    ))}
                    {displayedShortcuts.length === 0 && (
                        <motion.div
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="col-span-full py-8 text-center text-slate-400 border-2 border-dashed border-slate-200 rounded-2xl"
                        >
                            Belum ada akses cepat terpilih. Klik kustomisasi untuk menambahkan.
                        </motion.div>
                    )}
                </AnimatePresence>
            </motion.div>

            {/* Customization Modal */}
            {createPortal(
                <AnimatePresence>
                    {isManaging && (
                        <>
                            <motion.div
                                key="quick-access-backdrop"
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsManaging(false)}
                                className="modal-backdrop-global"
                                aria-hidden="true"
                            />
                            <div className="modal-content-container-global" onClick={() => setIsManaging(false)}>
                                <motion.div
                                    onClick={(e) => e.stopPropagation()}
                                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                    className="relative bg-white rounded-lg shadow-2xl w-full max-w-2xl overflow-hidden"
                                >
                                    <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                                        <div>
                                            <h3 className="text-xl font-bold text-slate-800 m-0" style={{ fontFamily: 'var(--font-heading, Montserrat)' }}>Kustomisasi Akses Cepat</h3>
                                            <p className="text-sm text-slate-500 m-0" style={{ fontFamily: 'var(--font-body, Roboto)' }}>Pilih hingga 8 menu yang sering Anda gunakan</p>
                                        </div>
                                        <button
                                            onClick={() => setIsManaging(false)}
                                            className="p-2 hover:bg-slate-200 rounded-lg transition-colors text-slate-400 hover:text-slate-600"
                                        >
                                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                            </svg>
                                        </button>
                                    </div>

                                    <div className="p-6 max-h-[60vh] overflow-y-auto custom-scrollbar grid grid-cols-1 sm:grid-cols-2 gap-3" style={{ fontFamily: 'var(--font-body, Roboto)' }}>
                                        {accessibleShortcuts.map((shortcut) => {
                                            const isSelected = selectedIds.includes(shortcut.id);
                                            return (
                                                <button
                                                    key={shortcut.id}
                                                    onClick={() => toggleShortcut(shortcut.id)}
                                                    className={`flex items-center gap-3 p-3 rounded-lg border transition-all text-left group ${isSelected
                                                        ? "bg-blue-50 border-blue-200 shadow-sm"
                                                        : "bg-white border-slate-100 hover:border-slate-200"
                                                        }`}
                                                    style={isSelected ? { backgroundColor: 'var(--color-background, #F6F7F9)', borderColor: 'var(--color-primary, #265F9C)' } : {}}
                                                >
                                                    <div
                                                        className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl transition-all ${isSelected ? "scale-110 shadow-sm" : "opacity-70 group-hover:opacity-100"
                                                            }`}
                                                        style={{ backgroundColor: `${shortcut.color}15`, color: shortcut.color }}
                                                    >
                                                        {shortcut.icon}
                                                    </div>
                                                    <div className="flex-1">
                                                        <div className="text-sm font-bold" style={{ color: isSelected ? 'var(--color-primary, #265F9C)' : 'var(--text-high-emphasis, #1A1A2E)' }}>
                                                            {shortcut.name}
                                                        </div>
                                                    </div>
                                                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${isSelected
                                                        ? "text-white"
                                                        : "border-slate-200"
                                                        }`}
                                                        style={isSelected ? { backgroundColor: 'var(--color-primary, #265F9C)', borderColor: 'var(--color-primary, #265F9C)' } : {}}
                                                    >
                                                        {isSelected && (
                                                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                            </svg>
                                                        )}
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    <div className="p-6 border-t border-slate-100 flex justify-start gap-2 bg-slate-50/50">
                                        <button
                                            onClick={() => setIsManaging(false)}
                                            className="px-6 py-2.5 bg-white border border-gray-300 text-gray-700 font-bold rounded-lg hover:bg-gray-50 transition-all focus:outline-none focus:ring-2 focus:ring-gray-200"
                                            style={{ fontFamily: 'var(--font-heading, Montserrat)' }}
                                        >
                                            Batal
                                        </button>
                                        <button
                                            onClick={() => setIsManaging(false)}
                                            className="px-6 py-2.5 text-white font-bold rounded-lg shadow-sm transition-all hover:-translate-y-0.5 active:translate-y-0"
                                            style={{ backgroundColor: 'var(--color-primary, #265F9C)', fontFamily: 'var(--font-heading, Montserrat)' }}
                                        >
                                            Simpan
                                        </button>
                                    </div>
                                </motion.div>
                            </div>
                        </>
                    )}
                </AnimatePresence>,
                document.body
            )}
        </div>
    );
}
