import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import Swal from "sweetalert2";
import { createPembelian, getRefPembelian } from "../../../../../api/sarpras/pembelianApi";

export default function CreatePembelian() {
  const navigate = useNavigate();

  const [refPembelian, setRefPembelian] = useState([]);
  const [form, setForm] = useState({
    ID_REF_PEMBELIAN: "",
    LINK_NOTA_BELI_INV: null,
    TGL_PESAN_INV: "",
  });

  const [loading, setLoading] = useState(false);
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

  useEffect(() => {
    const fetchRefPembelian = async () => {
      try {
        const res = await getRefPembelian();
        setRefPembelian(Array.isArray(res) ? res : res?.data || []);
      } catch (err) {
        console.error(err);
        Swal.fire({
          icon: "error",
          title: "Gagal",
          text: "Gagal mengambil data ref pembelian",
        });
      }
    };

    fetchRefPembelian();
  }, []);

  const handleChange = (e) => {
    const { name, value, files } = e.target;

    setForm({
      ...form,
      [name]: files ? files[0] : value,
    });
    clearError(name);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const nextErrors = {};

    if (!form.ID_REF_PEMBELIAN) {
      nextErrors.ID_REF_PEMBELIAN = "Ref pembelian wajib dipilih.";
    }

    if (!form.LINK_NOTA_BELI_INV) {
      nextErrors.LINK_NOTA_BELI_INV = "Nota pembelian wajib diunggah.";
    }

    if (!form.TGL_PESAN_INV) {
      nextErrors.TGL_PESAN_INV = "Tanggal pesan wajib diisi.";
    }

    setErrors(nextErrors);

    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    const result = await Swal.fire({
      icon: "question",
      title: "Simpan Pembelian?",
      text: "Data pembelian akan dibuat dengan status Dalam Proses.",
      showCancelButton: true,
      confirmButtonText: "Ya, Simpan",
      cancelButtonText: "Batal",
      confirmButtonColor: "#2563eb",
      cancelButtonColor: "#64748b",
    });

    if (!result.isConfirmed) return;

    const payload = new FormData();
    payload.append("ID_REF_PEMBELIAN", form.ID_REF_PEMBELIAN);
    payload.append("LINK_NOTA_BELI_INV", form.LINK_NOTA_BELI_INV);
    payload.append("TGL_PESAN_INV", form.TGL_PESAN_INV);

    try {
      setLoading(true);

      await createPembelian(payload);

      await Swal.fire({
        icon: "success",
        title: "Berhasil",
        text: "Pembelian berhasil dibuat. Status: Dalam Proses.",
        timer: 1800,
        showConfirmButton: false,
      });

      navigate("/sarpras/pembelian-inventaris");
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
        title: "Gagal",
        text: err.response?.data?.message || "Gagal membuat pembelian.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="d-grid gap-4">
      <div className="container-fluid px-0">
        <div className="d-grid gap-3">
          <form onSubmit={handleSubmit} className="card shadow-sm border-0 p-3 mb-3">
            <div className="mb-4">
              <h2>Form Pembelian</h2>

              <div className="row g-3">
                <div className="col-12">
                  <label>Ref Pembelian <span className="text-danger">*</span></label>
                  <select
                    name="ID_REF_PEMBELIAN"
                    value={form.ID_REF_PEMBELIAN}
                    onChange={handleChange}
                    className={`form-select ${errors.ID_REF_PEMBELIAN ? "is-invalid" : ""}`}
                  >
                    <option value="">-- Pilih Ref Pembelian --</option>
                    {refPembelian.map((item) => (
                      <option
                        key={item.ID_REF_PEMBELIAN}
                        value={item.ID_REF_PEMBELIAN}
                      >
                        {item.ID_REF_PEMBELIAN} - {item.DESKRIPSI_PEMBELIAN}
                      </option>
                    ))}
                  </select>
                  {errors.ID_REF_PEMBELIAN && <span className="text-danger small">{errors.ID_REF_PEMBELIAN}</span>}
                </div>

                <div className="col-md-6">
                  <label>Upload Nota Pembelian <span className="text-danger">*</span></label>
                  <input
                    type="file"
                    name="LINK_NOTA_BELI_INV"
                    accept="image/png,image/jpg,image/jpeg"
                    onChange={handleChange}
                    className={`form-control ${errors.LINK_NOTA_BELI_INV ? "is-invalid" : ""}`}
                  />
                  {errors.LINK_NOTA_BELI_INV && <span className="text-danger small">{errors.LINK_NOTA_BELI_INV}</span>}
                  <small>Format wajib JPG/PNG.</small>
                </div>

                <div className="col-md-6">
                  <label>Tanggal Pesan <span className="text-danger">*</span></label>
                  <input
                    type="date"
                    name="TGL_PESAN_INV"
                    value={form.TGL_PESAN_INV}
                    onChange={handleChange}
                    className={`form-control ${errors.TGL_PESAN_INV ? "is-invalid" : ""}`}
                  />
                  {errors.TGL_PESAN_INV && <span className="text-danger small">{errors.TGL_PESAN_INV}</span>}
                </div>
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

              <button type="submit" disabled={loading} className="btn btn-sm btn-primary">
                {loading ? "Menyimpan..." : "Simpan Pembelian"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
