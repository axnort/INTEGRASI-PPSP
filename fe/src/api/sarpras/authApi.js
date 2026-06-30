import axiosInstance from "./axiosInstance";

const normalizeMeResponse = (payload) => {
  const data = payload?.data?.data || payload?.data || payload?.user || payload || {};
  return {
    ...payload,
    data: {
      ...data,
      NIP_KARYAWAN: data.NIP_KARYAWAN || data.nip_karyawan || data.nip || data.npp || "",
      NAMA_KARYAWAN: data.NAMA_KARYAWAN || data.nama_karyawan || data.nama || data.name || "",
      role: data.role || data.ROLE || data.jabatan_aktif?.deskripsi_jabatan || data.jabatan_aktif?.nama_jabatan || "",
    },
    user: {
      ...data,
      NIP_KARYAWAN: data.NIP_KARYAWAN || data.nip_karyawan || data.nip || data.npp || "",
      NAMA_KARYAWAN: data.NAMA_KARYAWAN || data.nama_karyawan || data.nama || data.name || "",
      role: data.role || data.ROLE || data.jabatan_aktif?.deskripsi_jabatan || data.jabatan_aktif?.nama_jabatan || "",
    },
  };
};

export const getCaptcha = async () => {
  const response = await axiosInstance.get("/auth/captcha");
  return response.data;
};

export const login = async (payload) => {
  const response = await axiosInstance.post("/auth/login", payload);
  return response.data;
};

export const requestPasswordChange = async (payload) => {
  const response = await axiosInstance.post("/auth/password/change/request", payload);
  return response.data;
};

export const logout = async () => {
  const response = await axiosInstance.post("/auth/logout");
  return response.data;
};

export const getMe = async () => {
  try {
    const response = await axiosInstance.get("/auth/me");
    return normalizeMeResponse(response.data);
  } catch (error) {
    const status = error?.response?.status;
    if ([404, 405, 500].includes(status) || !status) {
      const fallback = await axiosInstance.get("/karyawan/saya");
      return normalizeMeResponse(fallback.data);
    }
    throw error;
  }
};

export default axiosInstance;
