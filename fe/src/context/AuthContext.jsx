import { createContext, useState, useContext, useEffect, useCallback } from "react";
import { logout as logoutApi, changeRole as changeRoleApi } from "../api/auth-api.js";

const AuthContext = createContext();

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const normalizeKeys = (obj) => {
    if (Array.isArray(obj)) {
        return obj.map(normalizeKeys);
    } else if (obj !== null && typeof obj === 'object') {
        return Object.keys(obj).reduce((acc, key) => {
            acc[key.toLowerCase()] = normalizeKeys(obj[key]);
            return acc;
        }, {});
    }
    return obj;
};

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeRole, setActiveRole] = useState(null);

    const logout = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (token) {
            await logoutApi(token);
        }
        setUser(null);
        setActiveRole(null);
        localStorage.removeItem("token");
    }, []);

    const fetchUserData = useCallback(async () => {
        const token = localStorage.getItem("token");
        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const response = await fetch(`${API_URL}/karyawan/saya`, {
                method: "GET",
                headers: {
                    "Authorization": `Bearer ${token}`,
                    "Content-Type": "application/json",
                },
            });

            // 401 → belum login / token expired → logout
            if (response.status === 401) {
                await logout();
                return;
            }

            // 403 → sudah login tapi belum pilih role → logout paksa
            if (response.status === 403) {
                await logout();
                return;
            }

            if (response.ok) {
                const json = await response.json();
                if (json.status && json.data) {
                    const normalizedData = normalizeKeys(json.data);
                    setUser(normalizedData);

                    // Derive activeRole dari jabatan_aktif jika ada,
                    // atau dari jabatan_roles yang menus-nya cocok
                    if (normalizedData.jabatan_aktif) {
                        setActiveRole(normalizedData.jabatan_aktif);
                    } else if (normalizedData.jabatan_roles?.length === 1) {
                        setActiveRole(normalizedData.jabatan_roles[0]);
                    }
                    // Jika lebih dari 1 dan tidak ada jabatan_aktif,
                    // activeRole tetap null sampai user memilih
                } else {
                    await logout();
                }
            } else {
                await logout();
            }
        } catch (error) {
            console.error("Terjadi kesalahan sesi.");
            await logout();
        } finally {
            setLoading(false);
        }
    }, [logout]);

    useEffect(() => {
        fetchUserData();
    }, []);

    const login = async (token) => {
        localStorage.setItem("token", token);
        await fetchUserData();
    };

    /**
     * Ganti peran aktif via API POST /auth/change-role.
     * Token di-upgrade server, lalu refetch /karyawan/saya.
     * Returns true jika sukses, throws jika gagal.
     */
    const switchRole = async (roleId) => {
        await changeRoleApi(roleId);
        // Setelah server upgrade token, refetch agar menus terupdate
        await fetchUserData();
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading, fetchUserData, activeRole, setActiveRole, switchRole }}>
            {!loading ? children : (
                <div style={{ display: 'flex', justifyContent: 'center', marginTop: '50px' }}>
                    <p>Memuat...</p>
                </div>
            )}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);