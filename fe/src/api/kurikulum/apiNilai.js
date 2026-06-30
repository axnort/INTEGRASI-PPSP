import { requestKurikulumBase } from "./api.js";

const BASE_PATH = "/nilai";

export async function fetchKelasOptionsByMapel(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : "";
  return requestKurikulumBase("", `${BASE_PATH}/kelas-options${queryString}`);
}

export async function fetchDaftarNilaiKelasMapel(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });
  const queryString = query.toString() ? `?${query.toString()}` : "";
  return requestKurikulumBase("", `${BASE_PATH}/kelas-mapel${queryString}`);
}

export async function createNilaiKomponen(payload) {
  return requestKurikulumBase("", `${BASE_PATH}/create`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function deleteNilaiKomponen(payload) {
  return requestKurikulumBase("", `${BASE_PATH}/delete-komponen`, {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
