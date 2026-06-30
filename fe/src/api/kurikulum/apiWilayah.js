import { requestKurikulumBase } from "./api.js";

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

export const getProvinsiKurikulum = () => requestKurikulumBase("", "/wilayah/provinsi");
export const getKotaKabupatenKurikulum = (idProvinsi) => requestKurikulumBase(
    "",
    `/wilayah/kota-kab${buildQueryString({ ID_PROVINSI: idProvinsi })}`,
);
export const getKecamatanKurikulum = (idKotaKab) => requestKurikulumBase(
    "",
    `/wilayah/kecamatan${buildQueryString({ ID_KOTA_KAB: idKotaKab })}`,
);
export const getKelurahanKurikulum = (idKecamatan) => requestKurikulumBase(
    "",
    `/wilayah/kelurahan${buildQueryString({ ID_KECAMATAN: idKecamatan })}`,
);
