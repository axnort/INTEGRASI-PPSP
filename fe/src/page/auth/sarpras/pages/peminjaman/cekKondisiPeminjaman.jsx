import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import Swal from "sweetalert2";
import {
  getPeminjamanInventarisById,
  updateKondisiSebelum,
  updateKondisiSesudah,
} from "../../../../../api/sarpras/peminjamanInventarisApi";

export default function FormKondisiInventaris() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const id = searchParams.get("id");
  const mode = searchParams.get("mode") || "sebelum";

  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);

  const [kondisiSebelum, setKondisiSebelum] = useState("");
  const [kondisiSesudah, setKondisiSesudah] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [isReadOnly, setIsReadOnly] = useState(false);

  useEffect(() => {
    const loadDetail = async () => {
      if (!id) {
        Swal.fire("Error", "ID peminjaman tidak ditemukan.", "error");
        navigate("/sarpras/peminjaman/daftar");
        return;
      }

      try {
        setLoading(true);

        const response = await getPeminjamanInventarisById(id);
        const data = response?.data || response;
        setDetail(data);

        console.log("DETAIL RESPONSE:", data);
        console.log("DETAIL PEMINJAMAN:", data?.detail_peminjaman);
        console.log("DETAIL ITEM PERTAMA:", data?.detail_peminjaman?.[0]);
        console.log("INVENTARIS:", data?.detail_peminjaman?.[0]?.inventaris);
        console.log("RUANG:", data?.detail_peminjaman?.[0]?.ruang);

        const detail_peminjaman = data?.detail_peminjaman?.[0];

        setKondisiSebelum(detail_peminjaman?.KONDISI_SEBELUM || "");
        setKondisiSesudah(detail_peminjaman?.KONDISI_SESUDAH || "");

        if (mode === "sesudah") {
          const today = new Date();
          const tanggalKembali = new Date(data?.TGL_SELESAI_PINJAM);

          today.setHours(0, 0, 0, 0);
          tanggalKembali.setHours(0, 0, 0, 0);

          if (today < tanggalKembali) {
            Swal.fire("Belum bisa", "Belum mencapai tanggal kembali.", "warning");
            navigate("/sarpras/peminjaman/daftar");
            return;
          }

          if (!detail_peminjaman?.KONDISI_SEBELUM) {
            Swal.fire("Warning", "Kondisi sebelum belum diisi.", "warning");
            navigate("/sarpras/peminjaman/daftar");
            return;
          }

          if (detail_peminjaman?.KONDISI_SESUDAH) {
            setIsReadOnly(true);
          }
        }

        if (mode === "sebelum" && detail_peminjaman?.KONDISI_SEBELUM) {
          setIsReadOnly(true);
        }
      } catch (error) {
        console.error("Gagal mengambil detail kondisi:", error);
        Swal.fire("Gagal", "Gagal mengambil data peminjaman.", "error");
        navigate("/sarpras/peminjaman/daftar");
      } finally {
        setLoading(false);
      }
    };

    loadDetail();
  }, [id, mode, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!detail) return;

    try {
      setIsSubmitting(true);

      if (mode === "sebelum") {
        if (!kondisiSebelum) {
          Swal.fire("Warning", "Kondisi wajib diisi.", "warning");
          return;
        }

        const response = await updateKondisiSebelum(id, {
          KONDISI_SEBELUM: kondisiSebelum,
        });

        Swal.fire("Berhasil", "Kondisi berhasil disimpan.", "success");
        navigate("/sarpras/peminjaman/daftar");
      }

      if (mode === "sesudah") {
        const today = new Date();
        const tanggalKembali = new Date(detail?.TGL_SELESAI_PINJAM);

        today.setHours(0, 0, 0, 0);
        tanggalKembali.setHours(0, 0, 0, 0);

        if (today < tanggalKembali) {
          Swal.fire("Belum bisa", "Belum mencapai tanggal kembali.", "warning");
          return;
        }

        if (!kondisiSesudah) {
          Swal.fire("Warning", "Kondisi wajib diisi.", "warning");
          return;
        }

        const response = await updateKondisiSesudah(id, {
          KONDISI_SESUDAH: kondisiSesudah,
        });

        Swal.fire("Berhasil", "Kondisi berhasil disimpan.", "success");
        navigate("/sarpras/peminjaman/daftar");
      }
    } catch (error) {
      console.error("Gagal menyimpan kondisi:", error);
      console.error("Response error:", error?.response?.data);

      Swal.fire("Gagal", error?.response?.data?.message || "Gagal menyimpan kondisi inventaris", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="d-grid gap-4">
        <div className="container-fluid px-0">
          <div className="card shadow-sm border-0 p-3 mb-3">Memuat data kondisi inventaris...</div>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="d-grid gap-4">
        <div className="container-fluid px-0">
          <div className="card shadow-sm border-0 p-3 mb-3">Data peminjaman tidak ditemukan.</div>
        </div>
      </div>
    );
  }

  const detailItem = detail?.detail_peminjaman?.[0];
  const namaBarang =
    detailItem?.inventaris?.NAMA_INVENTARIS ||
    detailItem?.ruang?.NAMA_RUANG ||
    "-";

  const kodeBarang =
    detailItem?.inventaris?.KODE_INVENTARIS ||
    detailItem?.ruang?.ID_RUANG ||
    "-";

  const tipeLabel = detailItem?.inventaris
    ? "Inventaris"
    : detailItem?.ruang
    ? "Ruangan"
    : "-";

  return (
    <div className="d-grid gap-4">
      <div className="container-fluid px-0">
        <div className="alert alert-info d-flex align-items-center gap-3 py-3">
          <i className="bi bi-info-circle fs-4 flex-shrink-0"></i>
          <div>
            <div className="fw-semibold">Informasi Kondisi Inventaris</div>
            <div className="small">
              {mode === "sebelum"
                ? "Isi kondisi sebelum barang diserahkan ke peminjam."
                : "Isi kondisi setelah barang dikembalikan oleh peminjam."}
            </div>
          </div>
        </div>

        <form className="card shadow-sm border-0 p-3 mb-3" onSubmit={handleSubmit}>
          <div className="h5 fw-semibold mb-3">
            {mode === "sebelum"
              ? "Form Kondisi Sebelum"
              : "Form Kondisi Setelah"}
          </div>

          <div className="row g-3">              <div className="col-md-6">
                  <span>ID Peminjaman: </span>
                  <strong>{detail.ID_TR_PEMINJAMAN_INV}</strong>
                </div>
                <div className="col-md-6">
                  <span>Peminjam: </span>
                  <strong>{detail.karyawan?.NAMA_KARYAWAN || "-"}</strong>
                </div>
                <div className="col-md-6">
                  <span>Tipe: </span>
                  <strong>{tipeLabel}</strong>
                </div>
                <div className="col-md-6">
                  <span>Kode: </span>
                  <strong>{kodeBarang}</strong>
                </div>
                <div className="col-md-6">
                  <span>Nama Barang / Ruangan: </span>
                  <strong>{namaBarang}</strong>
                </div>
                <div className="col-md-6">
                  <span>Tanggal Kembali: </span>
                  <strong>{detail.TGL_SELESAI_PINJAM || "-"}</strong>
                </div>
          </div>

          <div className="row g-3">
            {mode === "sebelum" ? (
              <div className="col-md-6">
                <label>Kondisi Sebelum</label>                  <select
                    value={kondisiSebelum}
                    onChange={(e) => setKondisiSebelum(e.target.value)}
                    disabled={isReadOnly}
                    className="form-select"
                  >
                    <option value="">Pilih kondisi</option>
                    <option value="Baik">Baik</option>
                    <option value="Rusak">Rusak</option>
                  </select>
              </div>
            ) : (
              <>
                <div className="col-md-6">
                  <label>Kondisi Sebelum</label>
                  <input type="text" value={kondisiSebelum || "-"} readOnly className="form-control" />
                </div>

                <div className="col-md-6">
                  <label>Kondisi Setelah</label>
                  <select
                    value={kondisiSesudah}
                    onChange={(e) => setKondisiSesudah(e.target.value)}
                    disabled={isReadOnly}
                    className="form-select"
                  >
                    <option value="">Pilih kondisi</option>
                    <option value="Baik">Baik</option>
                    <option value="Rusak">Rusak</option>
                  </select>
                </div>
              </>
            )}
          </div>

          <div className="d-flex justify-content-end gap-2 mt-3">
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => navigate("/sarpras/peminjaman/daftar")}
              disabled={isSubmitting}
            >
              Kembali
            </button>

            {!isReadOnly && (
              <button type="submit" className="btn btn-sm btn-primary" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : "Simpan Kondisi"}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
