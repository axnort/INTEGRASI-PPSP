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

export const loginSiswaAlumni = async (email, password) => {
    const response = await fetch(`${API_URL}/siswa/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
    });

    return handleResponse(response);
};

export const forgotPasswordSiswaAlumni = async (email) => {
    const response = await fetch(`${API_URL}/siswa/lupa-password`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({ email }),
    });

    return handleResponse(response);
};

export const getSiswaMe = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/siswa/me`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const getSiswaProfile = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/siswa/profil`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const getSiswaPasFotoPreview = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/siswa/profil/pas-foto/preview`, {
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

export const downloadSiswaKartuPelajar = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/siswa/profil/kartu-pelajar`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/pdf",
        },
    });

    if (!response.ok) {
        const data = await response.json();
        const error = new Error(data.message || "Kartu pelajar gagal dicetak.");
        error.data = data;
        throw error;
    }

    const disposition = response.headers.get("Content-Disposition") || "";
    const filenameMatch = disposition.match(/filename="?([^"]+)"?/i);

    return {
        blob: await response.blob(),
        filename: filenameMatch?.[1] || "kartu-pelajar.pdf",
    };
};

export const logoutSiswa = async (token = localStorage.getItem("siswa_token")) => {
    if (!token) return;

    try {
        await fetch(`${API_URL}/siswa/logout`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
        });
    } catch {
        console.error("Terjadi kesalahan saat logout siswa.");
    }
};

export const changePasswordSiswa = async (payload, token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/siswa/ganti-password`, {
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
