import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { getMe } from "../../../../../api/sarpras/authApi";
import Swal from "sweetalert2";
import {
  getPeminjamanInventarisById,
  konfirmasiPeminjamanInventaris,
  downloadSuratPeminjaman,
} from "../../../../../api/sarpras/peminjamanInventarisApi";

export default function ValidasiPeminjaman() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [statusValidasi, setStatusValidasi] = useState("");
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nipValidatorLogin =
    currentUser?.NIP_KARYAWAN ||
    currentUser?.nip ||
    currentUser?.npp ||
    "";

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        const meResponse = await getMe();
        const me =
          meResponse?.data?.data ||
          meResponse?.data ||
          meResponse?.user ||
          meResponse;

        setCurrentUser(me);

        const detailResponse = await getPeminjamanInventarisById(id);
        const detailData = detailResponse?.data || detailResponse;
        setDetail(detailData);
      } catch {
        Swal.fire("Gagal", "Gagal mengambil detail peminjaman.", "error");
      } finally {
        setLoading(false);
      }
    };

    if (id) loadData();
  }, [id]);

  const handleDownloadSurat = async () => {
    try {
      const response = await downloadSuratPeminjaman(detail.ID_TR_PEMINJAMAN_INV);

      const headers = response.headers;
      const contentType =
        (typeof headers.get === "function" ? headers.get("content-type") : headers["content-type"]) ||
        "";

      // Jika backend return JSON error (misal file tidak ditemukan)
      if (contentType.includes("application/json")) {
        const text = await response.data.text();
        const errorData = JSON.parse(text);
        Swal.fire("Gagal", errorData.message || "Surat permohonan tidak tersedia.", "error");
        return;
      }

      const blob = new Blob([response.data], {
        type: contentType || "application/pdf",
      });

      const fileURL = window.URL.createObjectURL(blob);
      window.open(fileURL, "_blank");
    } catch {
      Swal.fire("Gagal", "Gagal membuka surat.", "error");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!statusValidasi) {
      Swal.fire("Warning", "Pilih status validasi.", "warning");
      return;
    }

    if (!nipValidatorLogin) {
      Swal.fire("Error", "NIP validator tidak ditemukan.", "error");
      return;
    }

    try {
      setIsSubmitting(true);

      const payload = {
        NIP_VALIDATOR_PEMINJAMAN: nipValidatorLogin,
        STATUS_PEMINJAMAN_INV: statusValidasi,
      };

      const res = await konfirmasiPeminjamanInventaris(id, payload);

      Swal.fire("Berhasil", res?.message || "Validasi berhasil.", "success");

      if (statusValidasi === "DISETUJUI") {
        navigate(`/sarpras/peminjaman/kondisi?id=${id}&mode=sebelum`);
      } else {
        navigate("/sarpras/peminjaman/daftar");
      }
    } catch (err) {
      Swal.fire("Gagal", err?.response?.data?.message || "Gagal memvalidasi.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="d-grid gap-4">
        <div className="container-fluid px-0">
          <div className="card shadow-sm border-0 p-3 mb-3">Memuat detail validasi...</div>
        </div>
      </div>
    );
  }

  if (!detail) {
    return (
      <div className="d-grid gap-4">
        <div className="container-fluid px-0">
          <div className="card shadow-sm border-0 p-3 mb-3">
            Detail peminjaman tidak ditemukan.
          </div>
        </div>
      </div>
    );
  }

  // ?? TAMBAHAN (AMBIL DETAIL BARANG / RUANG)
  const detailItem =
    detail.detailPeminjaman?.[0] ||
    detail.detail_peminjaman?.[0] ||
    null;

  const tipe =
    detailItem?.ID_INVENTARIS
      ? "Inventaris"
      : detailItem?.ID_RUANG
      ? "Ruangan"
      : "-";

  const idInventaris = detailItem?.ID_INVENTARIS || "-";
  const idRuang = detailItem?.ID_RUANG || "-";

  const kodeBarang =
    detailItem?.inventaris?.KODE_INVENTARIS ||
    detailItem?.ruang?.ID_RUANG ||
    "-";

  const namaBarang =
    detailItem?.inventaris?.NAMA_INVENTARIS ||
    detailItem?.ruang?.NAMA_RUANG ||
    "-";

  return (
    <div className="d-grid gap-4">
      <div className="container-fluid px-0">
        <div className="d-grid gap-3">
          <form className="card shadow-sm border-0 p-3 mb-3" onSubmit={handleSubmit}>
            <div className="mb-4">
              <h2>Detail Pengajuan</h2>

              <div className="row g-3">
                <div className="col-md-6">
                  <span>ID Peminjaman: </span>
                  <strong>{detail.ID_TR_PEMINJAMAN_INV}</strong>
                </div>

                <div className="col-md-6">
                  <span>Status Saat Ini: </span>
                  <strong>{detail.STATUS_PEMINJAMAN_INV}</strong>
                </div>

                <div className="col-md-6">
                  <span>NIP Peminjam: </span>
                  <strong>
                    {detail.karyawan?.NIP_KARYAWAN ||
                      detail.NIP_KARYAWAN ||
                      "-"}
                  </strong>
                </div>

                <div className="col-md-6">
                  <span>Nama Peminjam: </span>
                  <strong>{detail.karyawan?.NAMA_KARYAWAN || "-"}</strong>
                </div>

                <div className="col-md-6">
                  <span>Tanggal Pinjam: </span>
                  <strong>{detail.TGL_MULAI_PINJAM || "-"}</strong>
                </div>

                <div className="col-md-6">
                  <span>Tanggal Kembali: </span>
                  <strong>{detail.TGL_SELESAI_PINJAM || "-"}</strong>
                </div>

                <div className="col-md-6">
                  <span>Tipe: </span>
                  <strong>{tipe}</strong>
                </div>

                <div className="col-md-6">
                  <span>ID Inventaris: </span>
                  <strong>{idInventaris}</strong>
                </div>

                <div className="col-md-6">
                  <span>ID Ruang: </span>
                  <strong>{idRuang}</strong>
                </div>

                <div className="col-md-6">
                  <span>Kode Barang / Ruang: </span>
                  <strong>{kodeBarang}</strong>
                </div>

                <div className="col-12">
                  <span>Nama Barang / Ruangan: </span>
                  <strong>{namaBarang}</strong>
                </div>

                <div className="col-12">
                  <span>Keterangan Peminjaman: </span>
                  <strong>
                    {detail.KETERANGAN_PEMINJAMAN_INV || "-"}
                  </strong>
                </div>

                <div className="col-12">
                  <span>Surat Permohonan: </span>
                  {detail.LINK_SURAT_PERMOHONAN ? (
                    <button
                      type="button"
                      className="btn btn-sm btn-warning text-white"
                      onClick={handleDownloadSurat}
                    >
                      Download Surat Permohonan
                    </button>
                  ) : (
                    <strong>Tidak ada surat permohonan</strong>
                  )}
                </div>
              </div>
            </div>

            <div className="mb-4">
              <h2>Form Validasi</h2>

              <div className="row g-3">
                <div className="col-md-6">
                  <label>NIP Validator</label>
                  <div className="form-control bg-light">{nipValidatorLogin}</div>
                </div>

                <div className="col-md-6">
                  <label>Status Validasi</label>
                  <select
                    value={statusValidasi}
                    onChange={(e) => setStatusValidasi(e.target.value)}
                    className="form-select"
                  >
                    <option value="">-- Pilih Status --</option>
                    <option value="DISETUJUI">Setujui</option>
                    <option value="DITOLAK">Tolak</option>
                  </select>
                </div>
              </div>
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

              <button
                type="submit"
                className="btn btn-sm btn-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Menyimpan..." : "Simpan Validasi"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
