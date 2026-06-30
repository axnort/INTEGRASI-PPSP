import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * SmartRedirect - Mengarahkan user ke halaman pertama yang mereka punya aksesnya.
 * 
 * Urutan pengecekan sesuai dengan menuConfig di Sidebar.
 * Jika tidak ada satupun halaman yang bisa diakses → redirect ke /403.
 */

// Daftar halaman beserta ability / role yang dibutuhkan
// Urutan ini menentukan prioritas redirect
const pageAccessMap = [
    // Dashboard (Sudah aktif dengan Halaman Generic)
    { path: '/dashboard-rka', ability: 'Menampilkan RKA' },
    { path: '/dashboard-rkt', ability: 'Dashboard RKT' },
    { path: '/dashboard-keuangan', ability: 'Dashboard Keuangan' },

    // Perencanaan
    { path: '/tahun-anggaran', ability: 'Menampilkan Thn Anggaran' },
    { path: '/tahun-akademik', ability: 'Menampilkan Thn Akademik' },
    { path: '/coa', ability: 'Menampilkan COA' },
    { path: '/jenis-pembayaran', ability: 'Menampilkan Jenis Bayar' },
    { path: '/jenis-tarif', ability: 'Menampilkan Jenis Tarif' },
    { path: '/susun-rka', ability: 'Menampilkan RKA' },
    { path: '/kegiatan', ability: 'Menampilkan Kegiatan' },
    { path: '/susun-rkt', ability: 'Menampilkan RKT' },
    { path: '/sumber-dana', ability: 'Menampilkan Sumber Dana' },

    // Keuangan
    // { path: '/penerimaan', ability: 'Menampilkan Penerimaan' },
    // { path: '/bayar-tagihan', role: 'siswa' },
    // { path: '/kelola-tagihan', ability: 'Menambah Tagihan Siswa' },

    // Inventaris
    // { path: '/inventaris', ability: 'Menampilkan Inventaris' },

    // Administrasi
    // { path: '/ref-penjaminan-mutu', ability: 'Menampilkan Ref PM' },
    // { path: '/hak-akses', ability: 'Mengelola Hak Akses' },

    // Verifikasi
    // { path: '/verifikasi-rka', ability: 'Memverifikasi RKA' },
    // { path: '/verifikasi-rkt', ability: 'Memverifikasi RKT' },
    // { path: '/verifikasi-fpd', ability: 'Memverifikasi FPD' },
    // { path: '/verifikasi-evaluasi-rkt', ability: 'Memverifikasi Evaluasi RKT' },
];

const SmartRedirect = () => {
    const { abilities, role } = useAuth();

    // Cari halaman pertama yang user punya aksesnya
    for (const page of pageAccessMap) {
        if (page.role) {
            if (role === page.role) {
                return <Navigate to={page.path} replace />;
            }
        } else if (page.ability) {
            if (abilities?.includes(`menu:${page.ability}`)) {
                return <Navigate to={page.path} replace />;
            }
        }
    }

    // Tidak ada halaman yang bisa diakses
    return <Navigate to="/403" replace />;
};

export default SmartRedirect;
