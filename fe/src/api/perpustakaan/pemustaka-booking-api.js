const API_URL =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    "http://127.0.0.1:8000/api";

const headers = (hasBody = false) => ({
    Accept: "application/json",
    Authorization: `Bearer ${localStorage.getItem("siswa_token")}`,
    ...(hasBody ? { "Content-Type": "application/json" } : {}),
});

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

const request = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers: {
            ...headers(Boolean(options.body)),
            ...options.headers,
        },
    });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || payload?.status === false) {
        const error = new Error(payload?.message || "Terjadi kesalahan saat menghubungkan ke server.");
        error.data = payload?.errors ?? payload?.data;
        error.status = response.status;
        throw error;
    }

    return payload.data ?? payload;
};

export const getPemustakaCatalog = (params = {}) =>
    request(`/siswa/perpustakaan/katalog${buildQuery(params)}`);

export const getPemustakaBookings = (params = {}) =>
    request(`/siswa/perpustakaan/booking-saya${buildQuery(params)}`);

export const createPemustakaBooking = (idCpKoleksi) =>
    request("/siswa/perpustakaan/booking", {
        method: "POST",
        body: JSON.stringify({ id_cp_koleksi: idCpKoleksi }),
    });

export const cancelPemustakaBooking = (bookingId) =>
    request(`/siswa/perpustakaan/booking/${encodeURIComponent(bookingId)}/cancel`, {
        method: "PATCH",
    });
