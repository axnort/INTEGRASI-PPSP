import api from "./axiosInstance";

export const getPeminjamanInventaris = async (params = {}) => {
  const response = await api.get("/tr-peminjaman-inventaris", {
    params,
  });

  return response.data;
};

export const getPeminjamanInventarisById = async (id) => {
  const response = await api.get(`/tr-peminjaman-inventaris/${id}`);
  return response.data;
};

export const createPeminjamanInventaris = async (payload) => {
  const response = await api.post("/tr-peminjaman-inventaris/create", payload, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
};

export const updatePeminjamanInventaris = async (id, payload) => {
  const response = await api.post(
    `/tr-peminjaman-inventaris/update/${id}`,
    payload,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

export const deletePeminjamanInventaris = async (id, payload = {}) => {
  const response = await api.delete(`/tr-peminjaman-inventaris/delete/${id}`, {
    data: payload,
  });

  return response.data;
};

export const getDropdownRuangan = async () => {
  const response = await api.get("/dropdown/ruangan");
  return response.data;
};

export const getDropdownInventaris = async () => {
  const response = await api.get("/dropdown/inventaris");
  return response.data;
};

export const konfirmasiPeminjamanInventaris = async (id, payload) => {
  const response = await api.post(
    `/tr-peminjaman-inventaris/${id}/konfirmasi`,
    payload
  );

  return response.data;
};

export const downloadSuratPeminjaman = async (id) => {
  const response = await api.get(
    `/tr-peminjaman-inventaris/${id}/download-surat`,
    {
      responseType: "blob",
    }
  );

  return response;
};

export const updateKondisiSebelum = async (id, payload) => {
  const response = await api.post(
    `/dt-peminjaman-inventaris/${id}/kondisi-sebelum`,
    payload
  );

  return response.data;
};

export const updateKondisiSesudah = async (id, payload) => {
  const response = await api.post(
    `/dt-peminjaman-inventaris/${id}/kondisi-sesudah`,
    payload
  );

  return response.data;
};

export default api;