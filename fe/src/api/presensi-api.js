const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

// Presensi Karyawan APIs
export const getPresensiKaryawan = async (page = 1, perPage = 10, filters = {}) => {
    const token = localStorage.getItem("token");
    const url = new URL(`${API_URL}/presensi-karyawan`);
    url.searchParams.append("page", page);
    url.searchParams.append("per_page", perPage);
    Object.keys(filters).forEach(key => {
        if (filters[key]) url.searchParams.append(key, filters[key]);
    });

    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return res.json();
};

export const getPresensiKaryawanSaya = async (page = 1, perPage = 10, filters = {}) => {
    const token = localStorage.getItem("token");
    const url = new URL(`${API_URL}/presensi-karyawan/saya`);
    url.searchParams.append("page", page);
    url.searchParams.append("per_page", perPage);
    Object.keys(filters).forEach(key => {
        if (filters[key]) url.searchParams.append(key, filters[key]);
    });

    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return res.json();
};

export const getPresensiKaryawanDetail = async (id) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/presensi-karyawan/${id}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return res.json();
};

export const createPresensiKaryawan = async (data) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/presensi-karyawan/create`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });
    return res.json();
};

export const updatePresensiKaryawan = async (id, data) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/presensi-karyawan/update/${id}`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });
    return res.json();
};

export const deletePresensiKaryawan = async (id) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/presensi-karyawan/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return res.json();
};

// Presensi Guru APIs
export const getPresensiGuru = async (page = 1, perPage = 10, filters = {}) => {
    const token = localStorage.getItem("token");
    const url = new URL(`${API_URL}/presensi-guru`);
    url.searchParams.append("page", page);
    url.searchParams.append("per_page", perPage);
    Object.keys(filters).forEach(key => {
        if (filters[key]) url.searchParams.append(key, filters[key]);
    });

    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return res.json();
};

export const getPresensiGuruSaya = async (page = 1, perPage = 10, filters = {}) => {
    const token = localStorage.getItem("token");
    const url = new URL(`${API_URL}/presensi-guru/saya`);
    url.searchParams.append("page", page);
    url.searchParams.append("per_page", perPage);
    Object.keys(filters).forEach(key => {
        if (filters[key]) url.searchParams.append(key, filters[key]);
    });

    const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return res.json();
};

export const getPresensiGuruDetail = async (id) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/presensi-guru/${id}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return res.json();
};

export const updatePresensiGuru = async (id, data) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/presensi-guru/update/${id}`, {
        method: "PUT",
        headers: {
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
    });
    return res.json();
};

export const deletePresensiGuru = async (id) => {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/presensi-guru/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return res.json();
};
