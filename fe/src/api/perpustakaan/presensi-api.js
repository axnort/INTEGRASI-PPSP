const API_URL =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    "http://127.0.0.1:8000/api";

const getHeaders = () => ({
    Accept: "application/json",
    Authorization: `Bearer ${localStorage.getItem("token")}`,
});

const getErrorMessage = async (response) => {
    try {
        const payload = await response.json();
        return payload?.message || "Terjadi kesalahan saat menghubungkan ke server.";
    } catch {
        return "Terjadi kesalahan saat menghubungkan ke server.";
    }
};

const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...getHeaders(),
            ...(options.body ? { "Content-Type": "application/json" } : {}),
            ...options.headers,
        },
    });

    if (!response.ok) {
        throw new Error(await getErrorMessage(response));
    }

    return response;
};

const buildQuery = (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
        if (value !== "" && value !== null && value !== undefined) {
            query.set(key, value);
        }
    });
    const queryString = query.toString();
    return queryString ? `?${queryString}` : "";
};

export const getPresensi = async (params = {}) => {
    const response = await request(`/kunjungan${buildQuery(params)}`);
    return response.json();
};

export const addPresensiMasuk = async (nisn) => {
    const response = await request("/kunjungan/masuk", {
        method: "POST",
        body: JSON.stringify({ nisn }),
    });
    return response.json();
};

export const addPresensiKeluar = async (nisn) => {
    const response = await request("/kunjungan/keluar", {
        method: "POST",
        body: JSON.stringify({ nisn }),
    });
    return response.json();
};

export const getKelas = async () => {
    const response = await request("/kelas");
    const payload = await response.json();
    return payload?.data ?? [];
};

export const getSiswaByNisn = async (nisn) => {
    const response = await request(`/siswa/${encodeURIComponent(nisn)}`);
    return response.json();
};

const getFilename = (response, fallback) => {
    const disposition = response.headers.get("content-disposition") || "";
    const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/i);
    return match?.[1]?.replace(/['"]/g, "") || fallback;
};

const downloadReport = async (path, params, fallback) => {
    const response = await request(`${path}${buildQuery(params)}`);
    return {
        blob: await response.blob(),
        filename: getFilename(response, fallback),
    };
};

export const downloadDistribusiKunjunganHari = (tanggal) =>
    downloadReport(
        "/laporan/distribusi-kunjungan-hari",
        { tanggal },
        `laporan-distribusi-kunjungan-${tanggal}.pdf`
    );

export const downloadDistribusiKunjunganKelas = (tanggal, idKelas = "") =>
    downloadReport(
        "/laporan/distribusi-kunjungan-kelas",
        { tanggal, id_kelas: idKelas },
        `laporan-distribusi-kunjungan-kelas-${tanggal}.pdf`
    );

export const downloadRekapKunjunganBulanan = (tahun) =>
    downloadReport(
        "/laporan/jumlah-kunjungan-bulanan-rekap",
        { tahun },
        `laporan-rekap-kunjungan-${tahun}.pdf`
    );
