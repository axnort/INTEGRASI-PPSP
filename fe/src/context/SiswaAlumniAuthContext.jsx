/* eslint-disable react-hooks/set-state-in-effect, react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { getAlumniMe, logoutAlumni } from "../api/kesiswaan/alumni-auth-api.js";
import { getSiswaMe, logoutSiswa } from "../api/kesiswaan/siswa-auth-api.js";

const SiswaAlumniAuthContext = createContext();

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

const isValidActorType = (value) => value === "siswa" || value === "alumni";

export const SiswaAlumniAuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [actorType, setActorType] = useState(null);
    const [loading, setLoading] = useState(true);

    const clearSession = useCallback(() => {
        localStorage.removeItem("siswa_token");
        localStorage.removeItem("siswa_actor_type");
        setUser(null);
        setActorType(null);
    }, []);

    const logout = useCallback(async () => {
        const token = localStorage.getItem("siswa_token");
        const storedActorType = localStorage.getItem("siswa_actor_type");

        if (storedActorType === "alumni") {
            await logoutAlumni(token);
        } else if (storedActorType === "siswa") {
            await logoutSiswa(token);
        }

        clearSession();
    }, [clearSession]);

    const fetchUserData = useCallback(async () => {
        const token = localStorage.getItem("siswa_token");
        const storedActorType = localStorage.getItem("siswa_actor_type");

        if (!token || !isValidActorType(storedActorType)) {
            clearSession();
            setLoading(false);
            return;
        }

        try {
            const response = storedActorType === "alumni"
                ? await getAlumniMe(token)
                : await getSiswaMe(token);
            const payload = normalizeKeys(response.data);

            setUser(payload.user ?? payload);
            setActorType(payload.actor_type ?? storedActorType);
        } catch {
            clearSession();
        } finally {
            setLoading(false);
        }
    }, [clearSession]);

    useEffect(() => {
        fetchUserData();
    }, [fetchUserData]);

    const login = async (token, nextActorType) => {
        if (!isValidActorType(nextActorType)) {
            throw new Error("Tipe akun tidak dikenali.");
        }

        localStorage.setItem("siswa_token", token);
        localStorage.setItem("siswa_actor_type", nextActorType);
        setActorType(nextActorType);
        await fetchUserData();
    };

    return (
        <SiswaAlumniAuthContext.Provider
            value={{
                user,
                actorType,
                loading,
                login,
                logout,
                fetchUserData,
            }}
        >
            {children}
        </SiswaAlumniAuthContext.Provider>
    );
};

export const useSiswaAlumniAuth = () => useContext(SiswaAlumniAuthContext);
