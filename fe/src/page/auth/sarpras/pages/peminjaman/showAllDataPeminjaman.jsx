import { useEffect, useMemo, useState } from "react";
import { useAuth } from "../../../../../hooks/sarpras/useAuth";
import { useNavigate } from "react-router";
import Swal from "sweetalert2";
import DataTable from "../../../../../components/ui/DataTable";
import SearchInput from "../../../../../components/ui/SearchInput";
import ActionMenu from "../../../../../components/ActionMenu";
import Badge from "../../../../../components/ui/Badge";

import {
  deletePeminjamanInventaris,
  getPeminjamanInventaris,
  updatePeminjamanInventaris,
  downloadSuratPeminjaman,
} from "../../../../../api/sarpras/peminjamanInventarisApi";

const normalizeData = (response) => {
  const data = Array.isArray(response) ? response : (response?.data || []);
  if (!Array.isArray(data)) return [];

  return data.map(item => {
    const detail = item.detailPeminjaman?.[0] || item.detail_peminjaman?.[0] || {};
    return {
      id: item.ID_TR_PEMINJAMAN_INV,
      nipValidator: item.NIP_VALIDATOR_PEMINJAMAN || '',
      nama: item.karyawan?.NAMA_KARYAWAN || '',
      tanggalPinjam: item.TGL_MULAI_PINJAM || '',
      tanggalKembali: item.TGL_SELESAI_PINJAM || '',
      keterangan: item.KETERANGAN_PEMINJAMAN_INV || '',
      surat: !!item.LINK_SURAT_PERMOHONAN,
      status: item.STATUS_PEMINJAMAN_INV || '',
      kondisiSebelum: detail.KONDISI_SEBELUM || '',
      kondisiSesudah: detail.KONDISI_SESUDAH || '',
      idDetail: detail.ID_DT_PINJAM_INV || '',
      tipe: detail.ID_INVENTARIS ? 'inventaris' : 'ruang',
      idInventaris: detail.ID_INVENTARIS || '',
      idRuang: detail.ID_RUANG || '',
      kodeBarang: detail.inventaris?.KODE_INVENTARIS || detail.ruang?.ID_RUANG || '',
      namaBarang: detail.inventaris?.NAMA_INVENTARIS || detail.ruang?.NAMA_RUANG || '',
    };
  });
};

export default function ShowDataPeminjaman() {
  const { roleCode, user, loading: authLoading } = useAuth();
  const isKoorSarpras = ["s", "a", "sys"].includes(roleCode);

  const [dataPeminjaman, setDataPeminjaman] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const [editId, setEditId] = useState(null);
  const [tanggalPinjam, setTanggalPinjam] = useState("");
  const [tanggalKembali, setTanggalKembali] = useState("");
  const [keterangan, setKeterangan] = useState("");
  const [suratPermohonan, setSuratPermohonan] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [currentUser, setCurrentUser] = useState(null);
  const [selectedRiwayat, setSelectedRiwayat] = useState(null);

  const navigate = useNavigate();

  const handleValidasi = (item) => {
    navigate(`/sarpras/peminjaman/validasi/${item.id}`);
  };

  const getStatusVariant = (status) => {
    switch ((status || "").toUpperCase()) {
      case "PENDING":
        return "warning";
      case "DISETUJUI":
        return "success";
      case "DITOLAK":
        return "danger";
      case "SELESAI":
        return "primary";
      default:
        return "secondary";
    }
  };

  const handleDownloadSurat = async (id) => {
    try {
      const response = await downloadSuratPeminjaman(id);
      const blob = response.data;
      const contentType = blob?.type || response.headers?.["content-type"] || "";

      if (contentType.includes("application/json")) {
        const text = await blob.text();
        const errorData = JSON.parse(text);
        Swal.fire("Gagal", errorData.message || "Surat permohonan tidak tersedia.", "error");
        return;
      }

      const fileURL = window.URL.createObjectURL(blob);
      window.open(fileURL, "_blank", "noopener,noreferrer");
      setTimeout(() => window.URL.revokeObjectURL(fileURL), 60000);
    } catch (error) {
      const blob = error?.response?.data;
      if (blob instanceof Blob) {
        try {
          const text = await blob.text();
          const errorData = JSON.parse(text);
          Swal.fire("Gagal", errorData.message || "Gagal membuka surat permohonan.", "error");
          return;
        } catch {}
      }
      console.error("Gagal download surat:", error);
      Swal.fire("Gagal", "Gagal membuka surat permohonan.", "error");
    }
  };
  const fetchData = async () => {
    if (authLoading) return;

    try {
      setLoading(true);
      setCurrentUser(user);

      const nipLogin = user?.NIP_KARYAWAN || user?.nip || user?.npp;

      const response = isKoorSarpras
        ? await getPeminjamanInventaris()
        : await getPeminjamanInventaris({ nip: nipLogin });

      setDataPeminjaman(normalizeData(response));
    } catch (error) {
      console.error("Gagal mengambil data:", error);
      console.error("Response error:", error?.response?.data);

      Swal.fire("Gagal", "Gagal mengambil data peminjaman.", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [authLoading, roleCode, user]);

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase();

    return dataPeminjaman.filter((item) => {
      return (
        String(item.id).toLowerCase().includes(keyword) ||
        String(item.nipValidator).toLowerCase().includes(keyword) ||
        String(item.nama).toLowerCase().includes(keyword) ||
        item.status.toLowerCase().includes(keyword)
      );
    });
  }, [search, dataPeminjaman]);

  const handleStartEdit = (item) => {
    if (item.status === "DISETUJUI") {
      Swal.fire(
        "Tidak bisa",
        "Data yang sudah disetujui tidak dapat diupdate.",
        "warning"
      );
      return;
    }

    setEditId(item.id);
    setTanggalPinjam(item.tanggalPinjam);
    setTanggalKembali(item.tanggalKembali);
    setKeterangan(item.keterangan);
    setSuratPermohonan(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCancelEdit = () => {
    setEditId(null);
    setTanggalPinjam("");
    setTanggalKembali("");
    setKeterangan("");
    setSuratPermohonan(null);
  };

  const handleUpdate = async (event) => {
    event.preventDefault();

    if (!tanggalPinjam || !tanggalKembali) {
      Swal.fire(
        "Validasi",
        "Tanggal pinjam dan tanggal kembali wajib diisi.",
        "warning"
      );
      return;
    }

    if (tanggalKembali < tanggalPinjam) {
      Swal.fire("Tanggal kembali tidak boleh kurang dari tanggal pinjam.");
      return;
    }

    if (!keterangan.trim()) {
      Swal.fire("Keterangan wajib diisi.");
      return;
    }

    try {
      setIsSubmitting(true);

      const formData = new FormData();

      formData.append(
        "NIP_KARYAWAN",
        currentUser?.NIP_KARYAWAN || currentUser?.nip || currentUser?.npp || ""
      );
      formData.append("ROLE_LOGIN", currentUser?.role || currentUser?.ROLE || "guru");
      formData.append("TGL_MULAI_PINJAM", tanggalPinjam);
      formData.append("TGL_SELESAI_PINJAM", tanggalKembali);
      formData.append("KETERANGAN_PEMINJAMAN_INV", keterangan);

      if (suratPermohonan) {
        formData.append("SURAT_PERMOHONAN", suratPermohonan);
      }

      await updatePeminjamanInventaris(editId, formData);
      Swal.fire("Berhasil", "Data peminjaman berhasil diupdate.", "success");

      handleCancelEdit();
      fetchData();
    } catch (error) {
      console.error("Gagal update data:", error);
      Swal.fire("Gagal", "Gagal update data peminjaman.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    const result = await Swal.fire({
      title: "Yakin?",
      text: "Data peminjaman akan dihapus!",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, hapus!",
      cancelButtonText: "Batal",
    });

    if (!result.isConfirmed) return;

    try {
      const payload = {
        NIP_KARYAWAN:
          currentUser?.NIP_KARYAWAN ||
          currentUser?.nip ||
          currentUser?.npp ||
          "",
        ROLE_LOGIN: currentUser?.role || currentUser?.ROLE || "guru",
      };

      await deletePeminjamanInventaris(id, payload);

      Swal.fire("Berhasil", "Data berhasil dihapus.", "success");
      fetchData();
    } catch (error) {
      Swal.fire(
        "Gagal",
        error?.response?.data?.message || "Gagal menghapus data.",
        "error"
      );
    }
  };

  const handleKondisiSebelum = (item) => {
    navigate(`/sarpras/peminjaman/kondisi?id=${item.id}&mode=sebelum`);
  };

  const handleKondisiSetelah = (item) => {
    if (item.kondisiSesudah) {
      navigate(`/sarpras/peminjaman/kondisi?id=${item.id}&mode=sesudah`);
      return;
    }

    const today = new Date();
    const tanggalKembali = new Date(item.tanggalKembali);

    today.setHours(0, 0, 0, 0);
    tanggalKembali.setHours(0, 0, 0, 0);

    if (today < tanggalKembali) {
      Swal.fire("Belum bisa", "Belum mencapai tanggal kembali.", "warning");
      return;
    }

    navigate(`/sarpras/peminjaman/kondisi?id=${item.id}&mode=sesudah`);
  };

  const handleRiwayat = (item) => {
    setSelectedRiwayat(item);
  };

  const closeRiwayat = () => {
    setSelectedRiwayat(null);
  };

  const tableColumns = [
    { key: "id", label: "ID Peminjaman", render: (value) => <span className="fw-semibold">{value}</span> },
    { key: "nipValidator", label: "NIP Validator", render: (value) => value || "-" },
    { key: "nama", label: "Nama Peminjam", render: (value) => value || "-" },
    { key: "tanggalPinjam", label: "Tanggal Pinjam", render: (value) => value || "-" },
    { key: "tanggalKembali", label: "Tanggal Kembali", render: (value) => value || "-" },
    { key: "keterangan", label: "Keterangan", render: (value) => value || "-" },
    { key: "surat", label: "Surat", align: "center", render: (value, item) => value ? <button type="button" className="btn btn-sm btn-warning text-white" onClick={() => handleDownloadSurat(item.id)}>Lihat</button> : "-" },
    { key: "status", label: "Status", align: "center", render: (value) => <Badge variant={getStatusVariant(value)}>{value || "-"}</Badge> },
    {
      key: "actions", label: "Aksi", align: "center", sortable: false,
      render: (_, item) => {
        const actionItems = [];

        // Non-KoorSarpras: edit/delete when status allows
        if (!isKoorSarpras && item.status !== "DISETUJUI" && item.status !== "SELESAI" && item.status !== "DITOLAK") {
          actionItems.push({ label: "Update", onClick: () => handleStartEdit(item), color: "var(--brand-secondary-500)" });
          actionItems.push({ label: "Hapus", onClick: () => handleDelete(item.id), color: "var(--text-alert)" });
        }

        // KoorSarpras actions
        if (isKoorSarpras && item.status === "PENDING") {
          actionItems.push({ label: "Validasi", onClick: () => handleValidasi(item), color: "var(--brand-primary-500)" });
        }
        if (isKoorSarpras && item.status === "DISETUJUI" && !item.kondisiSebelum) {
          actionItems.push({ label: "Kondisi Sebelum", onClick: () => handleKondisiSebelum(item), color: "#0891b2" });
        }
        if (isKoorSarpras && item.status === "DISETUJUI" && item.kondisiSebelum && !item.kondisiSesudah) {
          actionItems.push({ label: "Kondisi Setelah", onClick: () => handleKondisiSetelah(item), color: "#0891b2" });
        }

        // Riwayat for completed
        if (item.status === "SELESAI") {
          actionItems.push({ label: "Riwayat", onClick: () => handleRiwayat(item), color: "#64748b" });
        }

        if (actionItems.length === 0) return <span style={{ color: "#94a3b8", fontSize: 13 }}>-</span>;
        return <ActionMenu actions={actionItems} />;
      },
    },
  ];

  return (
    <div className="d-grid gap-4">
      <div className="container-fluid px-0">
        <div className="d-grid gap-3">
          {editId && (
            <form className="card shadow-sm border-0 p-3 mb-3" onSubmit={handleUpdate}>
              <div className="mb-4">
                <h2>Update Data Peminjaman</h2>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label>Tanggal Pinjam</label>
                    <input
                      type="datetime-local"
                      value={tanggalPinjam}
                      onChange={(e) => setTanggalPinjam(e.target.value)}
                      className="form-control"
                    />
                  </div>

                  <div className="col-md-6">
                    <label>Tanggal Kembali</label>
                    <input
                      type="datetime-local"
                      min={tanggalPinjam || ""}
                      value={tanggalKembali}
                      onChange={(e) => setTanggalKembali(e.target.value)}
                      className="form-control"
                    />
                  </div>

                  <div className="col-12">
                    <label>Keterangan</label>
                    <textarea
                      rows="4"
                      value={keterangan}
                      onChange={(e) => setKeterangan(e.target.value)}
                      placeholder="Perbarui keterangan peminjaman"
                      className="form-control"
                    />
                  </div>

                  <div className="col-12">
                    <label>Upload Surat Permohonan Baru (Opsional)</label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) =>
                        setSuratPermohonan(e.target.files?.[0] || null)
                      }
                      className="form-control"
                    />
                  </div>
                </div>
              </div>

              <div className="d-flex justify-content-end gap-2 mt-3">
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={handleCancelEdit}
                  disabled={isSubmitting}
                >
                  Batal
                </button>

                <button
                  type="submit"
                  className="btn btn-sm btn-primary"
                  disabled={isSubmitting}
                >
                  {isSubmitting ? "Menyimpan..." : "Update Peminjaman"}
                </button>
              </div>
            </form>
          )}

          <DataTable
            title="Daftar Data Peminjaman"
            columns={tableColumns}
            data={filteredData}
            loading={loading}
            emptyText="Data peminjaman tidak ditemukan"
            searchActions={
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Cari ID / NIP validator / nama / status..."
              />
            }
          />
          {selectedRiwayat && (
            <div className="modal fade show d-block" style={{ zIndex: 2000, background: "rgba(0,0,0,.45)", overflowY: "auto" }} onClick={closeRiwayat}>
              <div className="modal-dialog modal-dialog-centered modal-lg" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content border-0 shadow">
                  <div className="modal-header bg-primary text-white">
                  <div>
                    <h5 className="modal-title">Riwayat Kondisi Peminjaman</h5>
                    <div className="small opacity-75">Detail read-only peminjaman yang sudah selesai</div>
                  </div>

                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={closeRiwayat}
                    aria-label="Tutup"
                  />
                </div>

                <div className="modal-body">
                <div className="row g-3">
                  <div className="col-md-6">
                    <span>ID TR Peminjaman: </span>
                    <strong>{selectedRiwayat.id}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>ID Detail: </span>
                    <strong>{selectedRiwayat.idDetail}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>Tipe: </span>
                    <strong>{selectedRiwayat.tipe}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>ID Inventaris: </span>
                    <strong>{selectedRiwayat.idInventaris}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>ID Ruang: </span>
                    <strong>{selectedRiwayat.idRuang}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>Kode Barang / Ruang: </span>
                    <strong>{selectedRiwayat.kodeBarang}</strong>
                  </div>

                  <div className="col-12">
                    <span>Nama Barang / Ruangan: </span>
                    <strong>{selectedRiwayat.namaBarang}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>Peminjam: </span>
                    <strong>{selectedRiwayat.nama}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>NIP Validator: </span>
                    <strong>{selectedRiwayat.nipValidator}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>Tanggal Pinjam: </span>
                    <strong>{selectedRiwayat.tanggalPinjam}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>Tanggal Kembali: </span>
                    <strong>{selectedRiwayat.tanggalKembali}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>Kondisi Sebelum: </span>
                    <strong>{selectedRiwayat.kondisiSebelum || "-"}</strong>
                  </div>

                  <div className="col-md-6">
                    <span>Kondisi Setelah: </span>
                    <strong>{selectedRiwayat.kondisiSesudah || "-"}</strong>
                  </div>

                  <div className="col-12">
                    <span>Keterangan: </span>
                    <strong>{selectedRiwayat.keterangan || "-"}</strong>
                  </div>
                </div>
                </div>

                <div className="modal-footer">
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={closeRiwayat}
                  >
                    Tutup
                  </button>
                </div>
              </div>
            </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
