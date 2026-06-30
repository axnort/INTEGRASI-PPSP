import { useEffect, useState } from "react";
import { useNavigate } from "react-router";

import { getMe } from "../../../../../api/sarpras/authApi";
import Swal from "sweetalert2";
import {
  createPeminjamanInventaris,
  getDropdownRuangan,
  getDropdownInventaris,
} from "../../../../../api/sarpras/peminjamanInventarisApi";

export default function CreatePeminjaman() {
  const [currentUser, setCurrentUser] = useState({
    nip: "",
    nama: "",
  });

  
  const [tipePilihan, setTipePilihan] = useState("");
  const [tanggalPinjam, setTanggalPinjam] = useState("");
  const [tanggalKembali, setTanggalKembali] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [suratPermohonan, setSuratPermohonan] = useState(null);

  const [ruanganOptions, setRuanganOptions] = useState([]);
  const [inventarisOptions, setInventarisOptions] = useState([]);

  const [selectedRuangan, setSelectedRuangan] = useState("");
  const [selectedInventaris, setSelectedInventaris] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [isLoadingUser, setIsLoadingUser] = useState(true);
  const today = new Date().toISOString().split("T")[0];
  const [errors, setErrors] = useState({});

  const clearError = (field) => {
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const getFirstError = (value) => {
    if (Array.isArray(value)) return value[0];
    return value;
  };

  const resetForm = () => {
    setTipePilihan("");
    setTanggalPinjam("");
    setTanggalKembali("");
    setKeterangan("");
    setSuratPermohonan(null);
    setSelectedRuangan("");
    setSelectedInventaris("");
    setRuanganOptions([]);
    setInventarisOptions([]);
    setErrors({});
  };

  useEffect(() => {
    const loadCurrentUser = async () => {
      try {
        setIsLoadingUser(true);

        const meResponse = await getMe();
        const me =
          meResponse?.data?.data ||
          meResponse?.data ||
          meResponse?.user ||
          meResponse;

        setCurrentUser({
          nip: me?.NIP_KARYAWAN || me?.nip || me?.npp || "",
          nama:
            me?.NAMA_KARYAWAN ||
            me?.nama ||
            me?.name ||
            "",
        });
      } catch (error) {
        console.error("Gagal mengambil user login:", error);
        alert("Gagal mengambil data user login.");
      } finally {
        setIsLoadingUser(false);
      }
    };

    loadCurrentUser();
  }, []);

  useEffect(() => {
    const loadOptions = async () => {
      if (!tipePilihan) return;

      try {
        setIsLoadingOptions(true);

        if (tipePilihan === "RUANGAN") {
          setSelectedInventaris("");
          const response = await getDropdownRuangan();
          setRuanganOptions(response?.data || []);
        }

        if (tipePilihan === "INVENTARIS") {
          setSelectedRuangan("");
          const response = await getDropdownInventaris();
          setInventarisOptions(response?.data || []);
        }
      } catch (error) {
        console.error("Gagal load data dropdown:", error);
        alert("Gagal mengambil data pilihan.");
      } finally {
        setIsLoadingOptions(false);
      }
    };

    loadOptions();
  }, [tipePilihan]);

  const validateForm = () => {
    const nextErrors = {};

    if (!currentUser.nip) {
      nextErrors.NIP_KARYAWAN = "Data user login belum tersedia.";
    }

    if (!tipePilihan) {
      nextErrors.tipePilihan = "Pilih jenis peminjaman terlebih dahulu.";
    }

    if (tipePilihan === "RUANGAN" && !selectedRuangan) {
      nextErrors.ID_RUANG = "Ruangan wajib dipilih.";
    }

    if (tipePilihan === "INVENTARIS" && !selectedInventaris) {
      nextErrors.ID_INVENTARIS = "Inventaris wajib dipilih.";
    }

    if (!tanggalPinjam) {
      nextErrors.TGL_MULAI_PINJAM = "Tanggal pinjam wajib diisi.";
    } else if (tanggalPinjam < today) {
      nextErrors.TGL_MULAI_PINJAM = "Tanggal pinjam tidak boleh kurang dari tanggal hari ini.";
    }

    if (!tanggalKembali) {
      nextErrors.TGL_SELESAI_PINJAM = "Tanggal kembali wajib diisi.";
    } else if (tanggalPinjam && tanggalKembali < tanggalPinjam) {
      nextErrors.TGL_SELESAI_PINJAM = "Tanggal kembali tidak boleh kurang dari tanggal pinjam.";
    }

    if (!keterangan.trim()) {
      nextErrors.KETERANGAN_PEMINJAMAN_INV = "Keterangan wajib diisi.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    try {
      setIsSubmitting(true);

      const formData = new FormData();
      formData.append("NIP_KARYAWAN", currentUser.nip);
      formData.append("TGL_MULAI_PINJAM", tanggalPinjam);
      formData.append("TGL_SELESAI_PINJAM", tanggalKembali);
      formData.append("KETERANGAN_PEMINJAMAN_INV", keterangan);
      formData.append("ROLE_LOGIN", "guru");

      if (selectedRuangan) formData.append("ID_RUANG", selectedRuangan);
      if (selectedInventaris) formData.append("ID_INVENTARIS", selectedInventaris);
      if (suratPermohonan) formData.append("SURAT_PERMOHONAN", suratPermohonan);

      const response = await createPeminjamanInventaris(formData);

      await Swal.fire({
        icon: "success",
        title: "Berhasil",
        text: response?.message || "Peminjaman berhasil diajukan.",
        confirmButtonText: "OK",
      });

      resetForm();
      navigate("/sarpras/peminjaman/daftar");
    } catch (error) {
      console.log("FULL ERROR:", error);
      console.log("RESPONSE ERROR:", error?.response?.data);

      const data = error?.response?.data;

      let msg = data?.message || "Gagal membuat peminjaman.";

      if (data?.errors) {
        const fieldErrors = Object.fromEntries(
          Object.entries(data.errors).map(([key, value]) => [key, getFirstError(value)])
        );
        setErrors(fieldErrors);
        const firstKey = Object.keys(fieldErrors)[0];
        msg = fieldErrors[firstKey];
      }

      Swal.fire({
        icon: "error",
        title: "Gagal",
        text: msg,
        confirmButtonText: "OK",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="d-grid gap-4">
      <div className="container-fluid px-0">
        <div className="d-grid gap-3">
          <form className="card shadow-sm border-0 p-3 mb-3" onSubmit={handleSubmit}>
            <div className="mb-4">
              <h2>Data User Login</h2>
              <div className="row g-3">
                <div className="col-md-6">
                  <label>NIP <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    value={isLoadingUser ? "Memuat..." : currentUser.nip}
                    readOnly
                    className={`form-control ${errors.NIP_KARYAWAN ? "is-invalid" : ""}`}
                  />
                  {errors.NIP_KARYAWAN && <span className="text-danger small">{errors.NIP_KARYAWAN}</span>}
                </div>

                <div className="col-md-6">
                  <label>Nama Peminjam <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    value={isLoadingUser ? "Memuat..." : currentUser.nama}
                    readOnly
                    className="form-control"
                  />
                </div>
              </div>
            </div>

            <div className="mb-4">
              <h2>Detail Peminjaman</h2>
              <div className="row g-3">
                <div className="col-12">
                  <label>Pilih Peminjaman <span className="text-danger">*</span></label>
                  <select
                    value={tipePilihan}
                    onChange={(e) => {
                      setTipePilihan(e.target.value);
                      clearError("tipePilihan");
                      clearError("ID_RUANG");
                      clearError("ID_INVENTARIS");
                    }}
                    disabled={isLoadingUser}
                    className={`form-select ${errors.tipePilihan ? "is-invalid" : ""}`}
                  >
                    <option value="">-- Pilih --</option>
                    <option value="RUANGAN">Ruangan</option>
                    <option value="INVENTARIS">Inventaris</option>
                  </select>
                  {errors.tipePilihan && <span className="text-danger small">{errors.tipePilihan}</span>}
                </div>

                {tipePilihan === "RUANGAN" && (
                  <div className="col-12">
                    <label>Ruangan <span className="text-danger">*</span></label>
                    <select
                      value={selectedRuangan}
                      onChange={(e) => {
                        setSelectedRuangan(e.target.value);
                        clearError("ID_RUANG");
                      }}
                      disabled={isLoadingOptions}
                      className={`form-select ${errors.ID_RUANG ? "is-invalid" : ""}`}
                    >
                      <option value="">-- Pilih Ruangan --</option>
                      {ruanganOptions.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                    {errors.ID_RUANG && <span className="text-danger small">{errors.ID_RUANG}</span>}
                  </div>
                )}

                {tipePilihan === "INVENTARIS" && (
                  <div className="col-12">
                    <label>Inventaris <span className="text-danger">*</span></label>
                    <select
                      value={selectedInventaris}
                      onChange={(e) => {
                        setSelectedInventaris(e.target.value);
                        clearError("ID_INVENTARIS");
                      }}
                      disabled={isLoadingOptions}
                      className={`form-select ${errors.ID_INVENTARIS ? "is-invalid" : ""}`}
                    >
                      <option value="">-- Pilih Inventaris --</option>
                      {inventarisOptions.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                    {errors.ID_INVENTARIS && <span className="text-danger small">{errors.ID_INVENTARIS}</span>}
                  </div>
                )}

                <div className="col-md-6">
                  <label>Tanggal Pinjam <span className="text-danger">*</span></label>
                  <input
                    type="datetime-local"
                    value={tanggalPinjam || ""}
                    min={today}
                    onChange={(e) => {
                      setTanggalPinjam(e.target.value);
                      clearError("TGL_MULAI_PINJAM");
                      clearError("TGL_SELESAI_PINJAM");
                    }}
                    className={`form-control ${errors.TGL_MULAI_PINJAM ? "is-invalid" : ""}`}
                  />
                  {errors.TGL_MULAI_PINJAM && <span className="text-danger small">{errors.TGL_MULAI_PINJAM}</span>}
                  <small>
                    Tanggal pinjam tidak boleh kurang dari tanggal hari ini
                  </small>
                </div>

                <div className="col-md-6">
                  <label>Tanggal Kembali <span className="text-danger">*</span></label>
                  <input
                    type="datetime-local"
                    min={tanggalPinjam || ""}
                    value={tanggalKembali}
                    onChange={(e) => {
                      setTanggalKembali(e.target.value);
                      clearError("TGL_SELESAI_PINJAM");
                    }}
                    className={`form-control ${errors.TGL_SELESAI_PINJAM ? "is-invalid" : ""}`}
                  />
                  {errors.TGL_SELESAI_PINJAM && <span className="text-danger small">{errors.TGL_SELESAI_PINJAM}</span>}
                  <small>
                    Tanggal kembali tidak boleh kurang dari tanggal pinjam
                  </small>
                </div>

                <div className="col-12">
                  <label>Keterangan <span className="text-danger">*</span></label>
                  <textarea
                    rows="4"
                    placeholder="Tuliskan keterangan peminjaman"
                    value={keterangan}
                    onChange={(e) => {
                      setKeterangan(e.target.value);
                      clearError("KETERANGAN_PEMINJAMAN_INV");
                    }}
                    className={`form-control ${errors.KETERANGAN_PEMINJAMAN_INV ? "is-invalid" : ""}`}
                  />
                  {errors.KETERANGAN_PEMINJAMAN_INV && (
                    <span className="text-danger small">{errors.KETERANGAN_PEMINJAMAN_INV}</span>
                  )}
                </div>

                <div className="col-12">
                  <label>Upload Surat Permohonan</label>
                  <input
                    type="file"
                    accept=".pdf"
                    onChange={(e) => {
                      setSuratPermohonan(e.target.files?.[0] || null);
                      clearError("SURAT_PERMOHONAN");
                    }}
                    className={`form-control ${errors.SURAT_PERMOHONAN ? "is-invalid" : ""}`}
                  />
                  {errors.SURAT_PERMOHONAN && <span className="text-danger small">{errors.SURAT_PERMOHONAN}</span>}
                  <small>Format file harus PDF</small>
                </div>
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-3">
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={resetForm}
                disabled={isSubmitting}
              >
                Reset
              </button>
              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={isSubmitting || isLoadingUser}
              >
                {isSubmitting ? "Menyimpan..." : "Ajukan Peminjaman"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
