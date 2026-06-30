import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getCalonSiswaMe, logoutCalonSiswa } from "../api/kesiswaan/calon-siswa-auth-api.js";

const CalonSiswaAuthContext = createContext();

const normalizeKeys = (obj) => {
    if (Array.isArray(obj)) {
        return obj.map(normalizeKeys);
    }

    if (obj !== null && typeof obj === "object") {
        return Object.keys(obj).reduce((acc, key) => {
            acc[key.toLowerCase()] = normalizeKeys(obj[key]);
            return acc;
        }, {});
    }

    return obj;
};

export const CalonSiswaAuthProvider = ({ children }) => {
    const [calonSiswa, setCalonSiswa] = useState(null);
    const [loading, setLoading] = useState(true);

    const logout = useCallback(async () => {
        const token = localStorage.getItem("calon_siswa_token");
        await logoutCalonSiswa(token);
        localStorage.removeItem("calon_siswa_token");
        setCalonSiswa(null);
    }, []);

    const fetchCalonSiswaData = useCallback(async () => {
        const token = localStorage.getItem("calon_siswa_token");

        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const response = await getCalonSiswaMe(token);
            const payload = normalizeKeys(response.data);
            setCalonSiswa(payload.user ?? payload);
        } catch (error) {
            await logout();
        } finally {
            setLoading(false);
        }
    }, [logout]);

    useEffect(() => {
        fetchCalonSiswaData();
    }, [fetchCalonSiswaData]);

    const login = async (token) => {
        localStorage.setItem("calon_siswa_token", token);
        await fetchCalonSiswaData();
    };

    return (
        <CalonSiswaAuthContext.Provider value={{ calonSiswa, loading, login, logout, fetchCalonSiswaData }}>
            {children}
        </CalonSiswaAuthContext.Provider>
    );
};

export const useCalonSiswaAuth = () => useContext(CalonSiswaAuthContext);
