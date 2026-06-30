import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute - Komponen pembungkus rute yang mengecek hak akses (RBAC).
 *
 * @param {React.ReactNode} children - Komponen halaman yang akan dirender
 * @param {string} requiredAbility - Ability yang dibutuhkan (contoh: "Menampilkan Thn Anggaran")
 *        Akan dicek sebagai "menu:{requiredAbility}" di dalam array abilities user.
 * @param {string} requiredRole - Role yang dibutuhkan (contoh: "siswa" atau "karyawan") [opsional]
 * @param {string} redirectTo - Path tujuan redirect jika tidak punya akses (default: "/403")
 */
const ProtectedRoute = ({ children, requiredAbility, requiredRole, redirectTo = '/403' }) => {
    const { abilities, role } = useAuth();

    // Cek role jika diminta
    if (requiredRole && role !== requiredRole) {
        return <Navigate to={redirectTo} replace />;
    }

    // Cek ability jika diminta
    if (requiredAbility) {
        if (Array.isArray(requiredAbility)) {
            const hasAnyAbility = requiredAbility.some(ab => abilities?.includes(`menu:${ab}`));
            if (!hasAnyAbility) return <Navigate to={redirectTo} replace />;
        } else {
            const fullAbility = `menu:${requiredAbility}`;
            if (!abilities?.includes(fullAbility)) {
                return <Navigate to={redirectTo} replace />;
            }
        }
    }

    return children;
};

export default ProtectedRoute;
