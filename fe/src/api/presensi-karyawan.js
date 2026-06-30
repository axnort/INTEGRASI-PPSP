const API_URL =
    import.meta.env.VITE_API_URL ||
    import.meta.env.API_URL ||
    "http://127.0.0.1:8000/api";

const getHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("token")}`,
    "Content-Type": "application/json",
    Accept: "application/json",
});

export const fetchAll = async (
    page = 1,
    perPage = 10,
    filter = "",
    tglMasuk = ""
) => {
    const url = new URL(
        `${API_URL}/presensi-karyawan`
    );

    url.searchParams.append("page", page);
    url.searchParams.append("per_page", perPage);

    if (filter) {
        url.searchParams.append(
            "filter",
            filter
        );
    }

    if (tglMasuk) {
        url.searchParams.append(
            "tgl_masuk",
            tglMasuk
        );
    }

    return fetch(url, {
        method: "GET",
        headers: getHeaders(),
    });
};

export const fetchMyData = async (
    page = 1,
    perPage = 10,
    tglMasuk = ""
) => {
    const url = new URL(
        `${API_URL}/presensi-karyawan/saya`
    );

    url.searchParams.append("page", page);
    url.searchParams.append("per_page", perPage);

    if (tglMasuk) {
        url.searchParams.append(
            "tgl_masuk",
            tglMasuk
        );
    }

    return fetch(url, {
        method: "GET",
        headers: getHeaders(),
    });
};