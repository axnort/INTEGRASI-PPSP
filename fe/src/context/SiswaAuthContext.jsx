/* eslint-disable react-refresh/only-export-components */
import { SiswaAlumniAuthProvider, useSiswaAlumniAuth } from "./SiswaAlumniAuthContext.jsx";

export const SiswaAuthProvider = SiswaAlumniAuthProvider;

export const useSiswaAuth = () => {
    const auth = useSiswaAlumniAuth();

    return {
        ...auth,
        siswa: auth.actorType === "siswa" ? auth.user : null,
        fetchSiswaData: auth.fetchUserData,
    };
};
