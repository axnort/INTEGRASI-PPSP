import { useEffect, useRef, useState } from "react";
import Swal from "sweetalert2";
import { useNavigate, useParams } from "react-router";
import {
  createInventarisFromPembelian,
  getPembelianById,
  getRefKategoriBarang,
} from "../../../../../api/sarpras/pembelianApi";

export default function CreateAsetPembelian() {
  const { id } = useParams();
  const navigate = useNavigate();

  const isSubmittingRef = useRef(false);

  const [pembelian, setPembelian] = useState(null);
  const [kategori, setKategori] = useState([]);
  const [fileInputKey, setFileInputKey] = useState(0);

  const [form, setForm] = useState({
    ID_KAT_BARANG: "",
    NAMA_INVENTARIS: "",
    NILAI_INVENTARIS: "",
    TGL_HABIS_GARANSI: "",
    FOTO_BARANG: null,
    MEREK_INV: "",
    NO_SERI_INV: "",
    DIMENSI_INV: "",
    KETERANGAN_INV: "",
    KONDISI_TERAKHIR_INV: "Baik",
  });

  const [loading, setLoading] = useState(false);
  const [loadingInitial, setLoadingInitial] = useState(true);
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

  const refreshPembelianData = async () => {
    const pembelianRes = await getPembelianById(id);
    const kategoriRes = await getRefKategoriBarang();

    setPembelian(pembelianRes?.data || pembelianRes);
    setKategori(Array.isArray(kategoriRes) ? kategoriRes : kategoriRes?.data || []);
  };

  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoadingInitial(true);

        const pembelianRes = await getPembelianById(id);
        const kategoriRes = await getRefKategoriBarang();

        const pembelianData = pembelianRes?.data || pembelianRes;
        const kategoriData = Array.isArray(kategoriRes)
          ? kategoriRes
          : kategoriRes?.data || [];

        if (pembelianData.STATUS_PEMBELIAN !== "Diterima") {
          await Swal.fire({
            icon: "warning",
            title: "Pembelian Belum Diterima",
            text: "Aset hanya bisa dibuat jika status pembelian sudah Diterima.",
          });

          navigate("/sarpras/pembelian-inventaris");
          return;
        }

        setPembelian(pembelianData);
        setKategori(kategoriData);
      } catch (err) {
        console.error(err);

        await Swal.fire({
          icon: "error",
          title: "Gagal Mengambil Data",
          text:
            err.response?.data?.message ||
            "Terjadi kesalahan saat mengambil data.",
        });

        navigate("/sarpras/pembelian-inventaris");
      } finally {
        setLoadingInitial(false);
      }
    };

    fetchInitialData();
  }, [id, navigate]);

  const getInventarisList = () => {
    return pembelian?.inventaris || pembelian?.mst_inventaris || [];
  };

  const resetForm = () => {
    setForm({
      ID_KAT_BARANG: "",
      NAMA_INVENTARIS: "",
      NILAI_INVENTARIS: "",
      TGL_HABIS_GARANSI: "",
      FOTO_BARANG: null,
      MEREK_INV: "",
      NO_SERI_INV: "",
      DIMENSI_INV: "",
      KETERANGAN_INV: "",
      KONDISI_TERAKHIR_INV: "Baik",
    });

    setFileInputKey((prev) => prev + 1);
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    setForm({
      ...form,
      [name]: files ? files[0] : value,
    });
    clearError(name);
  };

  const validateAsetForm = () => {
    const nextErrors = {};

    if (!form.ID_KAT_BARANG) {
      nextErrors.ID_KAT_BARANG = "Kategori wajib dipilih.";
    }

    if (!form.NAMA_INVENTARIS.trim()) {
      nextErrors.NAMA_INVENTARIS = "Nama inventaris wajib diisi.";
    }

    if (!form.NILAI_INVENTARIS) {
      nextErrors.NILAI_INVENTARIS = "Nilai inventaris wajib diisi.";
    } else if (Number(form.NILAI_INVENTARIS) <= 0) {
      nextErrors.NILAI_INVENTARIS = "Nilai inventaris harus lebih dari 0.";
    }

    if (!form.KONDISI_TERAKHIR_INV) {
      nextErrors.KONDISI_TERAKHIR_INV = "Kondisi barang wajib dipilih.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const checkDuplicateWarning = async () => {
    const inventarisList = getInventarisList();

    const sameName = inventarisList.find(
      (item) =>
        String(item.NAMA_INVENTARIS || "").trim().toLowerCase() ===
        String(form.NAMA_INVENTARIS || "").trim().toLowerCase()
    );

    const sameNoSeri =
      form.NO_SERI_INV &&
      inventarisList.find(
        (item) =>
          String(item.NO_SERI_INV || "").trim().toLowerCase() ===
          String(form.NO_SERI_INV || "").trim().toLowerCase()
      );

    if (!sameName && !sameNoSeri) return true;

    let warningText = "";

    if (sameName) {
      warningText += `Nama inventaris "${form.NAMA_INVENTARIS}" sudah pernah dibuat dari pembelian ini. `;
    }

    if (sameNoSeri) {
      warningText += `No seri "${form.NO_SERI_INV}" juga sudah pernah digunakan. `;
    }

    const result = await Swal.fire({
      icon: "warning",
      title: "Data Mirip Ditemukan",
      text: `${warningText}Tetap lanjut simpan aset?`,
      showCancelButton: true,
      confirmButtonText: "Tetap Simpan",
      cancelButtonText: "Batal",
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#64748b",
    });

    return result.isConfirmed;
  };

  const submitAset = async (mode = "back") => {
    if (loading || isSubmittingRef.current) return;
    if (!pembelian) return;

    if (!validateAsetForm()) return;

    const duplicateOk = await checkDuplicateWarning();
    if (!duplicateOk) return;

    isSubmittingRef.current = true;
    setLoading(true);

    const payload = new FormData();

    payload.append("ID_KAT_BARANG", form.ID_KAT_BARANG);
    payload.append("ID_PEMBELIAN", pembelian.ID_PEMBELIAN);
    payload.append("NAMA_INVENTARIS", form.NAMA_INVENTARIS);
    payload.append("NILAI_INVENTARIS", form.NILAI_INVENTARIS);
    payload.append("TGL_BELI_INV", pembelian.TGL_DATANG_INV);
    payload.append("KONDISI_TERAKHIR_INV", form.KONDISI_TERAKHIR_INV);
    payload.append("STATUS_INV", "Tersedia");

    if (form.TGL_HABIS_GARANSI) {
      payload.append("TGL_HABIS_GARANSI", form.TGL_HABIS_GARANSI);
    }

    if (form.FOTO_BARANG) {
      payload.append("FOTO_BARANG", form.FOTO_BARANG);
    }

    payload.append("MEREK_INV", form.MEREK_INV);
    payload.append("NO_SERI_INV", form.NO_SERI_INV);
    payload.append("DIMENSI_INV", form.DIMENSI_INV);
    payload.append("KETERANGAN_INV", form.KETERANGAN_INV);

    try {
      await createInventarisFromPembelian(payload);

      if (mode === "again") {
        await Swal.fire({
          icon: "success",
          title: "Berhasil",
          text: "Aset berhasil dibuat. Silakan tambah aset berikutnya.",
          timer: 1500,
          showConfirmButton: false,
        });

        resetForm();
        await refreshPembelianData();
      } else {
        await Swal.fire({
          icon: "success",
          title: "Berhasil",
          text: "Aset berhasil dibuat.",
          timer: 1500,
          showConfirmButton: false,
        });

        navigate("/sarpras/pembelian-inventaris");
      }
    } catch (err) {
      console.error(err);
      const validationErrors = err.response?.data?.errors;

      if (validationErrors) {
        setErrors(
          Object.fromEntries(
            Object.entries(validationErrors).map(([key, value]) => [key, getFirstError(value)])
          )
        );
      }

      Swal.fire({
        icon: "error",
        title: "Gagal Membuat Aset",
        text:
          err.response?.data?.message ||
          "Terjadi kesalahan saat menyimpan aset.",
      });
    } finally {
      isSubmittingRef.current = false;
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateAsetForm()) return;

    const result = await Swal.fire({
      icon: "question",
      title: "Simpan Aset?",
      text: "Pilih simpan selesai atau simpan lalu tambah aset lagi.",
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: "Simpan Aset",
      denyButtonText: "+ Tambah Aset Lagi",
      cancelButtonText: "Batal",
      confirmButtonColor: "#2563eb",
      denyButtonColor: "#16a34a",
      cancelButtonColor: "#64748b",
    });

    if (result.isConfirmed) {
      submitAset("back");
    }

    if (result.isDenied) {
      submitAset("again");
    }
  };

  if (loadingInitial) {
    return (
      <div className="d-grid gap-4">
        <div className="container-fluid px-0">
          <div className="card shadow-sm border-0 p-3 mb-3">Memuat data...</div>
        </div>
      </div>
    );
  }

  if (!pembelian) return null;

  return (
    <div className="d-grid gap-4">
      <div className="container-fluid px-0">
        <div className="d-grid gap-3">
          <div className="card shadow-sm border-0 p-3 mb-3">
            <div>
              <h3>Data Pembelian</h3>
              <p>
                ID Pembelian: <b>{pembelian.ID_PEMBELIAN}</b>
              </p>
              <p>
                ID Ref Pembelian: <b>{pembelian.ID_REF_PEMBELIAN}</b>
              </p>
              <p>
                Deskripsi:{" "}
                <b>{pembelian.ref_pembelian?.DESKRIPSI_PEMBELIAN || "-"}</b>
              </p>
              <p>
                Tanggal Pesan: <b>{pembelian.TGL_PESAN_INV || "-"}</b>
              </p>
              <p>
                Tanggal Datang / Tanggal Beli Aset:{" "}
                <b>{pembelian.TGL_DATANG_INV || "-"}</b>
              </p>
              <p>
                Status Pembelian: <b>{pembelian.STATUS_PEMBELIAN}</b>
              </p>
              <p>
                Total aset dari pembelian ini:{" "}
                <b>{getInventarisList().length} aset</b>
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="card shadow-sm border-0 p-3 mb-3">
            <div className="mb-4">
              <h5 className="fw-semibold mb-3">Form Data Aset</h5>

              <div className="row g-3">
                <div className="col-md-6">
                  <label>Kategori Barang <span className="text-danger">*</span></label>
                  <select
                    name="ID_KAT_BARANG"
                    value={form.ID_KAT_BARANG}
                    onChange={handleChange}
                    className={`form-select ${errors.ID_KAT_BARANG ? "is-invalid" : ""}`}
                  >
                    <option value="">-- Pilih Kategori --</option>
                    {kategori.map((item) => (
                      <option
                        key={item.ID_KAT_BARANG}
                        value={item.ID_KAT_BARANG}
                      >
                        {item.ID_KAT_BARANG} - {item.NAMA_KAT_BARANG}
                      </option>
                    ))}
                  </select>
                  {errors.ID_KAT_BARANG && <span className="text-danger small">{errors.ID_KAT_BARANG}</span>}
                </div>

                <div className="col-md-6">
                  <label>Nama Inventaris <span className="text-danger">*</span></label>
                  <input
                    type="text"
                    name="NAMA_INVENTARIS"
                    value={form.NAMA_INVENTARIS}
                    onChange={handleChange}
                    className={`form-control ${errors.NAMA_INVENTARIS ? "is-invalid" : ""}`}
                  />
                  {errors.NAMA_INVENTARIS && <span className="text-danger small">{errors.NAMA_INVENTARIS}</span>}
                </div>

                <div className="col-md-6">
                  <label>Nilai Inventaris <span className="text-danger">*</span></label>
                  <input
                    type="number"
                    name="NILAI_INVENTARIS"
                    value={form.NILAI_INVENTARIS}
                    onChange={handleChange}
                    className={`form-control ${errors.NILAI_INVENTARIS ? "is-invalid" : ""}`}
                  />
                  {errors.NILAI_INVENTARIS && <span className="text-danger small">{errors.NILAI_INVENTARIS}</span>}
                </div>

                <div className="col-md-6">
                  <label>Tanggal Beli</label>
                  <input
                    type="text"
                    value={pembelian.TGL_DATANG_INV || ""}
                    disabled
                    className="form-control"
                  />
                  <small className="text-muted">Otomatis dari tanggal datang pembelian.</small>
                </div>

                <div className="col-md-6">
                  <label>Tanggal Habis Garansi</label>
                  <input
                    type="date"
                    name="TGL_HABIS_GARANSI"
                    value={form.TGL_HABIS_GARANSI}
                    onChange={handleChange}
                    className="form-control"
                  />
                </div>

                <div className="col-md-6">
                  <label>Foto Barang</label>
                  <input
                    key={fileInputKey}
                    type="file"
                    name="FOTO_BARANG"
                    accept="image/png,image/jpg,image/jpeg"
                    onChange={handleChange}
                    className="form-control"
                  />
                </div>

                <div className="col-md-6">
                  <label>Merek</label>
                  <input
                    type="text"
                    name="MEREK_INV"
                    value={form.MEREK_INV}
                    onChange={handleChange}
                    className="form-control"
                  />
                </div>

                <div className="col-md-6">
                  <label>No Seri</label>
                  <input
                    type="text"
                    name="NO_SERI_INV"
                    value={form.NO_SERI_INV}
                    onChange={handleChange}
                    className="form-control"
                  />
                </div>

                <div className="col-md-6">
                  <label>Kondisi Barang <span className="text-danger">*</span></label>
                  <select
                    name="KONDISI_TERAKHIR_INV"
                    value={form.KONDISI_TERAKHIR_INV}
                    onChange={handleChange}
                    className={`form-select ${errors.KONDISI_TERAKHIR_INV ? "is-invalid" : ""}`}
                  >
                    <option value="Baik">Baik</option>
                    <option value="Rusak">Rusak</option>
                  </select>
                  {errors.KONDISI_TERAKHIR_INV && (
                    <span className="text-danger small">{errors.KONDISI_TERAKHIR_INV}</span>
                  )}
                </div>

                <div className="col-md-6">
                  <label>Dimensi</label>
                  <input
                    type="text"
                    name="DIMENSI_INV"
                    value={form.DIMENSI_INV}
                    onChange={handleChange}
                    className="form-control"
                  />
                </div>

                <div className="col-12">
                  <label>Keterangan</label>
                  <textarea
                    name="KETERANGAN_INV"
                    value={form.KETERANGAN_INV}
                    onChange={handleChange}
                    rows="4"
                    className="form-control"
                  />
                </div>
              </div>
            </div>

            <div className="card shadow-sm border-0 p-3 mb-3">
              <div>
                <h5 className="fw-semibold mb-3">Data Otomatis</h5>
                <p>Kondisi barang dipilih user saat create aset.</p>
                <p>
                  Status inventaris otomatis: <b>Tersedia</b>
                </p>
                <p>
                  ID Pembelian otomatis: <b>{pembelian.ID_PEMBELIAN}</b>
                </p>
              </div>
            </div>

            <div className="d-flex justify-content-end gap-2 mt-3">
              <button
                type="button"
                onClick={() => navigate("/sarpras/pembelian-inventaris")}
                className="btn btn-sm btn-secondary"
                disabled={loading}
              >
                Batal
              </button>

              <button
                type="button"
                disabled={loading}
                className="btn btn-sm btn-success"
                onClick={() => submitAset("again")}
              >
                {loading ? "Menyimpan..." : "+ Tambah Aset Lagi"}
              </button>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-sm btn-primary"
              >
                {loading ? "Menyimpan..." : "Simpan Aset"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
