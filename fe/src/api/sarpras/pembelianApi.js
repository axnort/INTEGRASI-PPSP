import axiosInstance from "./axiosInstance";

/*
|--------------------------------------------------------------------------
| GET ALL PEMBELIAN
|--------------------------------------------------------------------------
*/
export const getAllPembelian = async () => {
  const response = await axiosInstance.get("/tr-pembelian-inventaris");
  return response.data;
};

/*
|--------------------------------------------------------------------------
| GET DETAIL PEMBELIAN
|--------------------------------------------------------------------------
*/
export const getPembelianById = async (id) => {
  const response = await axiosInstance.get(`/tr-pembelian-inventaris/${id}`);
  return response.data;
};

/*
|--------------------------------------------------------------------------
| CREATE PEMBELIAN
|--------------------------------------------------------------------------
*/
export const createPembelian = async (payload) => {
  const response = await axiosInstance.post(
    "/tr-pembelian-inventaris/create",
    payload,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};

/*
|--------------------------------------------------------------------------
| UPDATE TANGGAL DATANG / STATUS DITERIMA
|--------------------------------------------------------------------------
*/
export const updatePembelian = async (id, payload) => {
  const response = await axiosInstance.post(
    `/tr-pembelian-inventaris/update/${id}`,
    payload
  );

  return response.data;
};

/*
|--------------------------------------------------------------------------
| DELETE PEMBELIAN
|--------------------------------------------------------------------------
*/
export const deletePembelian = async (id) => {
  const response = await axiosInstance.delete(
    `/tr-pembelian-inventaris/delete/${id}`
  );

  return response.data;
};

/*
|--------------------------------------------------------------------------
| GET REF PEMBELIAN (untuk dropdown)
|--------------------------------------------------------------------------
*/
export const getRefPembelian = async () => {
  const response = await axiosInstance.get("/ref-pembelian");
  return response.data;
};

/*
|--------------------------------------------------------------------------
| CRUD REF PEMBELIAN
|--------------------------------------------------------------------------
*/
export const getRefPembelianList = async (params = {}) => {
  const response = await axiosInstance.get("/ref-pembelian", { params });
  return response.data;
};

export const createRefPembelian = async (data) => {
  const response = await axiosInstance.post("/ref-pembelian/create", data);
  return response.data;
};

export const updateRefPembelian = async (id, data) => {
  const response = await axiosInstance.post(`/ref-pembelian/update/${id}`, data);
  return response.data;
};

export const deleteRefPembelian = async (id) => {
  const response = await axiosInstance.delete(`/ref-pembelian/delete/${id}`);
  return response.data;
};

/*
|--------------------------------------------------------------------------
| GET MST COA (untuk dropdown di form Ref Pembelian)
|--------------------------------------------------------------------------
*/
export const getMstCoaList = async () => {
  const response = await axiosInstance.get("/mst-coa");
  return response.data;
};

/*
|--------------------------------------------------------------------------
| GET REF KATEGORI BARANG
|--------------------------------------------------------------------------
*/
export const getRefKategoriBarang = async () => {
  const response = await axiosInstance.get("/ref-kategori-barang");
  return response.data;
};

/*
|--------------------------------------------------------------------------
| CREATE INVENTARIS DARI PEMBELIAN
|--------------------------------------------------------------------------
*/
export const createInventarisFromPembelian = async (payload) => {
  const response = await axiosInstance.post(
    "/mst-inventaris/create",
    payload,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );

  return response.data;
};