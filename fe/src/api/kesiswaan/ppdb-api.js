import {
    buildKesiswaanQuery,
    createKesiswaanData,
    deleteKesiswaanData,
    getKesiswaanDetail,
    getKesiswaanList,
    kesiswaanRawRequest,
    kesiswaanRequest,
    normalizeKesiswaanListResponse,
    updateKesiswaanData,
} from "./api.js";

export const getDashboardPpdb = async (params = {}) => {
    const response = await getKesiswaanList("/dashboard-ppdb", params);
    return response.data;
};

export const getJalurPendaftaran = async (params = {}) => {
    const response = await getKesiswaanList("/jalur-pendaftaran", params);
    return normalizeKesiswaanListResponse(response, params);
};

export const createJalurPendaftaran = (payload) => createKesiswaanData("/jalur-pendaftaran", payload);
export const updateJalurPendaftaran = (id, payload) => updateKesiswaanData("/jalur-pendaftaran", id, payload);
export const deleteJalurPendaftaran = (id) => deleteKesiswaanData("/jalur-pendaftaran", id);

export const getDataCalonSiswa = async (params = {}) => {
    const response = await getKesiswaanList("/data-calon-siswa", params);
    return normalizeKesiswaanListResponse(response, params);
};

export const getDetailCalonSiswa = (kode) => getKesiswaanDetail("/data-calon-siswa", kode);
export const deleteDataCalonSiswa = (kode) => deleteKesiswaanData("/data-calon-siswa", kode);
export const previewDataCalonPembayaranUrl = (id) => `/data-calon-siswa/pendaftaran/${id}/preview-pembayaran`;
export const previewDataCalonDokumenUrl = (id) => `/data-calon-siswa/dokumen/${id}/preview`;

const submitDataCalonSiswa = async (path, payload) => {
    const response = await kesiswaanRawRequest(path, {
        method: "POST",
        headers: {},
        body: payload,
    });
    const data = await response.json();

    if (!response.ok || data.status === false) {
        const error = new Error(data.message || "Data calon siswa gagal disimpan.");
        error.data = data;
        throw error;
    }

    return data;
};

export const createDataCalonSiswa = (payload) => submitDataCalonSiswa("/data-calon-siswa", payload);
export const updateDataCalonSiswa = (kode, payload) => {
    payload.set("_method", "PATCH");
    return submitDataCalonSiswa(`/data-calon-siswa/${kode}`, payload);
};
export const getProgramKeahlian = () => getKesiswaanList("/data-calon-siswa/program-keahlian");
export const getTahunAjaran = () => getKesiswaanList("/tahun-ajaran");
export const getNotifikasiPembayaran = () => getKesiswaanList("/notifikasi-pembayaran");
export const getProvinsi = () => getKesiswaanList("/data-calon-siswa/wilayah/provinsi");
export const getKotaKabupaten = (idProvinsi) => getKesiswaanList("/data-calon-siswa/wilayah/kota-kab", { ID_PROVINSI: idProvinsi });
export const getKecamatan = (idKotaKab) => getKesiswaanList("/data-calon-siswa/wilayah/kecamatan", { ID_KOTA_KAB: idKotaKab });
export const getKelurahan = (idKecamatan) => getKesiswaanList("/data-calon-siswa/wilayah/kelurahan", { ID_KECAMATAN: idKecamatan });

export const getManajemenCalonSiswa = async (params = {}) => {
    const response = await getKesiswaanList("/manajemen-calon-siswa", params);
    return normalizeKesiswaanListResponse(response, params);
};

export const getDetailDokumenCalon = (id) => kesiswaanRequest(`/manajemen-calon-siswa/${id}/dokumen`);
export const verifyPembayaran = (id, status) => updateKesiswaanData(
    "/manajemen-calon-siswa",
    `${id}/verifikasi-pembayaran`,
    { STATUS_VERIF_BAYAR: status },
);
export const verifyDokumen = (id, status, dokumenIds = []) => updateKesiswaanData(
    "/manajemen-calon-siswa",
    `${id}/verifikasi-dokumen`,
    { STATUS_VERIF_DOKUMEN: status, dokumen_ids: dokumenIds },
);
export const acceptCalonSiswa = (id) => updateKesiswaanData("/manajemen-calon-siswa", `${id}/accept`, {});
export const rejectCalonSiswa = (id) => updateKesiswaanData("/manajemen-calon-siswa", `${id}/reject`, {});
export const bulkAcceptCalonSiswa = (ids) => updateKesiswaanData(
    "/manajemen-calon-siswa",
    "bulk-accept",
    { ids },
);
export const publishPengumuman = (payload) => createKesiswaanData("/manajemen-calon-siswa/publish-pengumuman", payload);

export const previewPembayaranUrl = (id) => `/manajemen-calon-siswa/${id}/preview-pembayaran`;
export const previewDokumenUrl = (id) => `/manajemen-calon-siswa/dokumen/${id}/preview`;

export const openPpdbPreview = async (path) => {
    const response = await kesiswaanRawRequest(path);
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
    }
    const url = URL.createObjectURL(await response.blob());
    window.open(url, "_blank", "noopener,noreferrer");
    window.setTimeout(() => URL.revokeObjectURL(url), 60000);
};

export const downloadPpdbExport = async (params = {}) => {
    const response = await kesiswaanRawRequest(
        `/manajemen-calon-siswa/export-accepted-pdf${buildKesiswaanQuery(params)}`,
    );
    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message);
    }
    const url = URL.createObjectURL(await response.blob());
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "Hasil Seleksi Calon Siswa.pdf";
    anchor.click();
    URL.revokeObjectURL(url);
};
