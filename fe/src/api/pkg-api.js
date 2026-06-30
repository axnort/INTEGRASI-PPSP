const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const getHeaders = (isJson = true) => {
    const headers = {
        'Authorization': `Bearer ${localStorage.getItem("token")}`,
        'Accept': 'application/json'
    };
    if (isJson) headers['Content-Type'] = 'application/json';
    return headers;
};

const handleResponse = async (response) => {
    const data = await response.json();
    if (!response.ok || (data.status === false)) {
        const error = new Error(data.message || 'Terjadi kesalahan sistem.');
        error.data = data;
        throw error;
    }
    return data;
};

export const getAllPkg = async () => {
    const res = await fetch(`${API_URL}/pkg`, { headers: getHeaders() });
    return handleResponse(res);
}

export const createPkg = async (payload) => {
    const res = await fetch(`${API_URL}/pkg`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
}

// ================================================================
// Fungsi-fungsi untuk fitur Validasi PKG (Kepala Sekolah)
// ================================================================

/**
 * Mengambil daftar guru yang PKG-nya siap ditandatangani.
 * GET /api/pkg/validasi
 */
export const getPkgValidasiList = async (filter = '') => {
    const url = new URL(`${API_URL}/pkg/validasi`);
    if (filter) url.searchParams.set('filter', filter);
    const res = await fetch(url, { headers: getHeaders() });
    return handleResponse(res);
};

/**
 * Mengambil detail/rekap PKG berdasarkan NIP guru.
 * Menampilkan semua evaluasi (submitted/validated) untuk satu guru.
 * GET /api/pkg/validasi/result/{nip_karyawan}
 */
export const getPkgResultByNip = async (nip_karyawan, tanggal = "") => {
    let url = `${API_URL}/pkg/validasi/result/${nip_karyawan}`;
    if (tanggal) {
        const formattedDate = tanggal.split(/[ T]/)[0];
        url += `?tanggal=${formattedDate}`;
    }
    const res = await fetch(url, {
        headers: getHeaders(),
    });
    return handleResponse(res);
};

/**
 * Menandatangani (update status) satu record PKG menjadi "Ditandatangani".
 * Hanya mengubah nilai kolom status — TIDAK ada barcode/PDF/tanda tangan gambar.
 * PUT /api/pkg/validasi/sign/{id_tr_pkg}
 */
export const signPkgById = async (id_tr_pkg) => {
    const res = await fetch(`${API_URL}/pkg/validasi/sign/${id_tr_pkg}`, {
        method: 'PUT',
        headers: getHeaders(),
    });
    return handleResponse(res);
};

/**
 * Menolak (update status) satu record PKG menjadi "Ditolak".
 * PUT /api/pkg/validasi/reject/{id_tr_pkg}
 */
export const rejectPkgById = async (id_tr_pkg, alasan_penolakan = '') => {
    const res = await fetch(`${API_URL}/pkg/validasi/reject/${id_tr_pkg}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify({ alasan_penolakan }),
    });
    return handleResponse(res);
};

/**
 * Mengunduh laporan PKG dalam format PDF.
 * GET /api/pkg/export/{id_tr_pkg}
 * Mengembalikan Blob untuk diunduh di browser.
 */
export const exportPkgPdf = async (id_tr_pkg) => {
    const res = await fetch(`${API_URL}/pkg/export/${id_tr_pkg}`, {
        headers: {
            'Authorization': `Bearer ${localStorage.getItem("token")}`,
            'Accept': 'application/pdf',
        },
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || 'Gagal mengunduh PDF PKG.');
    }
    return res.blob();
};

export const getAllSchedule = async (params = {}) => {
    const url = new URL(`${API_URL}/pkg/all-schedule`);
    Object.keys(params).forEach(key => {
        if (params[key] !== undefined && params[key] !== null && params[key] !== "") {
            url.searchParams.set(key, params[key]);
        }
    });
    const res = await fetch(url, { headers: getHeaders(false) });
    return handleResponse(res);
};

export const updateSingleSchedule = async (id_tr_pkg, payload) => {
    const res = await fetch(`${API_URL}/pkg/update-single-schedule/${id_tr_pkg}`, {
        method: 'PUT',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
};

export const createManualSchedule = async (payload) => {
    const res = await fetch(`${API_URL}/pkg/create-manual-schedule`, {
        method: 'POST',
        headers: getHeaders(),
        body: JSON.stringify(payload)
    });
    return handleResponse(res);
};

export const deleteSchedule = async (id_tr_pkg) => {
    const res = await fetch(`${API_URL}/pkg/delete-schedule/${id_tr_pkg}`, {
        method: 'DELETE',
        headers: getHeaders(false)
    });
    return handleResponse(res);
};

export const getAvailableEvaluator = async (id_tr_jadwal) => {
    const res = await fetch(`${API_URL}/pkg/available-evaluator/${id_tr_jadwal}`, {
        headers: getHeaders(false)
    });
    return handleResponse(res);
};

export const getJadwalGuru = async (nip_karyawan, exceptDate = "") => {
    const url = new URL(`${API_URL}/pkg/get-jadwal-guru/${nip_karyawan}`);
    if (exceptDate) {
        url.searchParams.set("except_date", exceptDate);
    }
    const res = await fetch(url, { headers: getHeaders(false) });
    return handleResponse(res);
};
