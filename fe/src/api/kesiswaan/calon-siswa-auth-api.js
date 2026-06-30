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

const getCalonSiswaHeaders = (token = localStorage.getItem("calon_siswa_token")) => ({
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
});

const calonSiswaRequest = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...getCalonSiswaHeaders(),
            ...(options.body instanceof FormData ? {} : { "Content-Type": "application/json" }),
            ...(options.headers || {}),
        },
    });

    return handleResponse(response);
};

const buildQueryString = (params = {}) => {
    const query = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") {
            query.set(key, value);
        }
    });

    const queryString = query.toString();
    return queryString ? `?${queryString}` : "";
};

const calonSiswaBlobRequest = async (path) => {
    const response = await fetch(`${API_URL}${path}`, {
        method: "GET",
        headers: getCalonSiswaHeaders(),
    });

    if (!response.ok) {
        let message = "File gagal dimuat.";
        try {
            const data = await response.json();
            message = data.message || message;
        } catch {
            // response is not JSON
        }
        throw new Error(message);
    }

    return response.blob();
};

export const registerCalonSiswa = async (payload) => {
    const response = await fetch(`${API_URL}/calon-siswa/register`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify(payload),
    });

    return handleResponse(response);
};

export const loginCalonSiswa = async (email, password) => {
    const response = await fetch(`${API_URL}/calon-siswa/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({ email, password }),
    });

    return handleResponse(response);
};

export const forgotPasswordCalonSiswa = async (email) => {
    const response = await fetch(`${API_URL}/calon-siswa/lupa-password`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
        },
        body: JSON.stringify({ email }),
    });

    return handleResponse(response);
};

export const getCalonSiswaMe = async (token = localStorage.getItem("calon_siswa_token")) => {
    const response = await fetch(`${API_URL}/calon-siswa/me`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const logoutCalonSiswa = async (token = localStorage.getItem("calon_siswa_token")) => {
    if (!token) return;

    try {
        await fetch(`${API_URL}/calon-siswa/logout`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                Accept: "application/json",
            },
        });
    } catch {
        console.error("Terjadi kesalahan saat logout calon siswa.");
    }
};

export const changePasswordCalonSiswa = (payload) => calonSiswaRequest("/calon-siswa/ganti-password", {
    method: "POST",
    body: JSON.stringify(payload),
});

export const getCalonSiswaPendaftaran = async (token = localStorage.getItem("calon_siswa_token")) => {
    const response = await fetch(`${API_URL}/calon-siswa/pendaftaran`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const getCalonSiswaJadwalWawancara = async (token = localStorage.getItem("calon_siswa_token")) => {
    const response = await fetch(`${API_URL}/calon-siswa/jadwal-wawancara`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const getCalonSiswaJalurPendaftaran = async (token = localStorage.getItem("calon_siswa_token")) => {
    const response = await fetch(`${API_URL}/calon-siswa/pendaftaran/jalur-pendaftaran`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const getCalonSiswaProgramKeahlian = async (token = localStorage.getItem("calon_siswa_token")) => {
    const response = await fetch(`${API_URL}/calon-siswa/pendaftaran/program-keahlian`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};

export const getCalonSiswaProvinsi = () => calonSiswaRequest("/calon-siswa/wilayah/provinsi");
export const getCalonSiswaKotaKabupaten = (idProvinsi) => calonSiswaRequest(
    `/calon-siswa/wilayah/kota-kab${buildQueryString({ ID_PROVINSI: idProvinsi })}`,
);
export const getCalonSiswaKecamatan = (idKotaKab) => calonSiswaRequest(
    `/calon-siswa/wilayah/kecamatan${buildQueryString({ ID_KOTA_KAB: idKotaKab })}`,
);
export const getCalonSiswaKelurahan = (idKecamatan) => calonSiswaRequest(
    `/calon-siswa/wilayah/kelurahan${buildQueryString({ ID_KECAMATAN: idKecamatan })}`,
);

export const uploadCalonSiswaBuktiBayar = (formData) => calonSiswaRequest("/calon-siswa/pendaftaran/bukti-bayar", {
    method: "POST",
    body: formData,
});

export const previewCalonSiswaBuktiBayar = () => calonSiswaBlobRequest("/calon-siswa/pendaftaran/bukti-bayar/preview");

export const previewCalonSiswaDokumen = (dokumenId) => calonSiswaBlobRequest(`/calon-siswa/pendaftaran/dokumen/${dokumenId}/preview`);

export const saveDraftCalonSiswaPendaftaran = (formData) => calonSiswaRequest("/calon-siswa/pendaftaran/draft", {
    method: "POST",
    body: formData,
});

export const submitCalonSiswaPendaftaran = (formData) => calonSiswaRequest("/calon-siswa/pendaftaran/submit", {
    method: "POST",
    body: formData,
});
