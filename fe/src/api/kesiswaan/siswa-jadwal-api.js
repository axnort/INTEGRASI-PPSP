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

export const getSiswaJadwalPelajaran = async (token = localStorage.getItem("siswa_token")) => {
    const response = await fetch(`${API_URL}/siswa/jadwal-pelajaran`, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
        },
    });

    return handleResponse(response);
};
