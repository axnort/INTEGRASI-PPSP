const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const handleResponse = async (response) => {
    const data = await response.json();

    if (!response.ok || data.status === false) {
        const error = new Error(data.message || "Terjadi kesalahan sistem.");
        error.data = data;
        throw error;
    }

    return data;
};

export const getAlumniMe = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/alumni/me`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const getAlumniProfile = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/alumni/profil`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const getAlumniPasFotoPreview = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/alumni/profil/pas-foto/preview`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "image/jpeg,image/png",
        },
    });

    if (!response.ok) {
        return null;
    }

    return response.blob();
};

export const changePasswordAlumni = async (payload, token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/alumni/ganti-password`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
        body: JSON.stringify(payload),
    });

    return handleResponse(response);
};

export const logoutAlumni = async (token = localStorage.getItem("siswa_token")) => {
    if (!token) return;

    try {
        await fetch(`${API_URL}/alumni/logout`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
        });
    } catch {
        console.error("Terjadi kesalahan saat logout alumni.");
    }
};

export const getAlumniTracer = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/alumni/tracer`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const storeAlumniTracer = async (payload, token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/alumni/tracer`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
        body: JSON.stringify(payload),
    });

    return handleResponse(response);
};

export const updateAlumniTracer = async (payload, token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/alumni/tracer`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
        body: JSON.stringify(payload),
    });

    return handleResponse(response);
};
