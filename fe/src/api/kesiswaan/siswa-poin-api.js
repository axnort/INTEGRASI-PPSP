const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("siswa_token")}`,
    Accept: "application/json",
});

const handleResponse = async (response) => {
    const data = await response.json();

    if (!response.ok || data.status === false) {
        const error = new Error(data.message || "Terjadi kesalahan sistem.");
        error.data = data;
        throw error;
    }

    return data;
};

export const getSiswaPoinPrestasi = async () => {
    const response = await fetch(`${API_URL}/siswa/poin-prestasi`, {
        method: "GET",
        headers: getHeaders(),
    });

    return handleResponse(response);
};

export const getSiswaPoinPrestasiDetail = async (id) => {
    const response = await fetch(`${API_URL}/siswa/poin-prestasi/${id}`, {
        method: "GET",
        headers: getHeaders(),
    });

    return handleResponse(response);
};

export const getSiswaPoinPelanggaran = async () => {
    const response = await fetch(`${API_URL}/siswa/poin-pelanggaran`, {
        method: "GET",
        headers: getHeaders(),
    });

    return handleResponse(response);
};

export const getSiswaPoinPelanggaranDetail = async (id) => {
    const response = await fetch(`${API_URL}/siswa/poin-pelanggaran/${id}`, {
        method: "GET",
        headers: getHeaders(),
    });

    return handleResponse(response);
};
