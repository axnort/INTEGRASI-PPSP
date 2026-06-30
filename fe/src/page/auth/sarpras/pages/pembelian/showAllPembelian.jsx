import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import Swal from "sweetalert2";
import DataTable from "../../../../../components/ui/DataTable";
import SearchInput from "../../../../../components/ui/SearchInput";
import ActionMenu from "../../../../../components/ActionMenu";
import Badge from "../../../../../components/ui/Badge";
import { ButtonAdd } from "../../../../../components/ui/Buttons";
import { getAllPembelian, updatePembelian } from "../../../../../api/sarpras/pembelianApi";

export default function ShowAllPembelian() {
  const navigate = useNavigate();

  const [data, setData] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedRiwayat, setSelectedRiwayat] = useState(null);

  useEffect(() => {
    fetchPembelian();
  }, []);

  const fetchPembelian = async () => {
    try {
      setLoading(true);
      const res = await getAllPembelian();
      setData(Array.isArray(res) ? res : res?.data || []);
    } catch (err) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Gagal",
        text: "Gagal mengambil data pembelian.",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredData = useMemo(() => {
    const keyword = search.toLowerCase();

    return [...data]
      .filter((item) => {
        return (
          String(item.ID_PEMBELIAN || "").toLowerCase().includes(keyword) ||
          String(item.ID_REF_PEMBELIAN || "").toLowerCase().includes(keyword) ||
          String(item.ref_pembelian?.DESKRIPSI_PEMBELIAN || "")
            .toLowerCase()
            .includes(keyword) ||
          String(item.STATUS_PEMBELIAN || "")
            .toLowerCase()
            .includes(keyword)
        );
      })
      .sort((a, b) => b.ID_PEMBELIAN - a.ID_PEMBELIAN);
  }, [search, data]);

  const getStatusVariant = (status) => {
    if (status === "Diterima") return "success";
    return "warning";
  };

  const getInventarisList = (item) => {
    return item.inventaris || item.mst_inventaris || [];
  };

  const getJumlahAset = (item) => {
    return getInventarisList(item).length;
  };

  const hasInventaris = (item) => {
    return getJumlahAset(item) > 0;
  };

  const handleOpenNota = async (item) => {
    const url = item.URL_NOTA_BELI_INV;
    if (!url) {
      Swal.fire("Gagal", "Nota pembelian tidak tersedia.", "error");
      return;
    }

    try {
      const response = await fetch(url);
      const contentType = response.headers.get("content-type") || "";
      if (!response.ok || contentType.includes("application/json")) {
        let message = "File nota tidak ditemukan.";
        try {
          const errorData = await response.json();
          message = errorData.message || errorData.errors || message;
        } catch {}
        Swal.fire("Informasi", message, "info");
        return;
      }
      const blob = await response.blob();
      if (blob.size === 0) {
        Swal.fire("Informasi", "File nota kosong atau tidak tersedia.", "info");
        return;
      }
      const blobUrl = window.URL.createObjectURL(blob);
      window.open(blobUrl, "_blank", "noopener,noreferrer");
      setTimeout(() => window.URL.revokeObjectURL(blobUrl), 60000);
    } catch (error) {
      console.error("Gagal membuka nota:", error);
      Swal.fire("Informasi", "Gagal membuka nota pembelian.", "info");
    }
  };
  const handleUpdateDatang = async (item) => {
    const result = await Swal.fire({
      title: "Tanggal Datang Barang",
      text: "Masukkan tanggal barang diterima.",
      input: "date",
      showCancelButton: true,
      confirmButtonText: "Simpan & Buat Aset",
      cancelButtonText: "Batal",
      confirmButtonColor: "#16a34a",
      cancelButtonColor: "#64748b",
      inputValidator: (value) => {
        if (!value) {
          return "Tanggal datang wajib diisi.";
        }
        return null;
      },
    });

    if (!result.isConfirmed) return;

    try {
      const payload = new FormData();
      payload.append("TGL_DATANG_INV", result.value);

      await updatePembelian(item.ID_PEMBELIAN, payload);

      await Swal.fire({
        icon: "success",
        title: "Berhasil",
        text: "Barang diterima. Selanjutnya buat data aset inventaris.",
        timer: 1500,
        showConfirmButton: false,
      });

      navigate(`/sarpras/pembelian-inventaris/${item.ID_PEMBELIAN}/create-aset`);
    } catch (err) {
      console.error(err);

      Swal.fire({
        icon: "error",
        title: "Gagal",
        text: err.response?.data?.message || "Gagal update tanggal datang.",
      });
    }
  };

  const handleCreateAset = (item) => {
    navigate(`/sarpras/pembelian-inventaris/${item.ID_PEMBELIAN}/create-aset`);
  };

  const handleRiwayat = (item) => {
    setSelectedRiwayat(item);
  };

  const closeRiwayat = () => {
    setSelectedRiwayat(null);
  };

  const tableColumns = [
    { key: "ID_PEMBELIAN", label: "ID Pembelian", render: (value) => <span className="fw-semibold">{value}</span> },
    { key: "ID_REF_PEMBELIAN", label: "ID Ref" },
    { key: "ref", label: "Deskripsi Ref", render: (_, item) => item.ref_pembelian?.DESKRIPSI_PEMBELIAN || "-" },
    { key: "nota", label: "Nota", align: "center", render: (_, item) => item.URL_NOTA_BELI_INV ? <button type="button" className="btn btn-sm btn-warning text-white" onClick={() => handleOpenNota(item)}>Lihat Nota</button> : "-" },
    { key: "TGL_PESAN_INV", label: "Tanggal Pesan", render: (value) => value || "-" },
    { key: "TGL_DATANG_INV", label: "Tanggal Datang", render: (value) => value || "-" },
    { key: "STATUS_PEMBELIAN", label: "Status", align: "center", render: (value) => <Badge variant={getStatusVariant(value)}>{value || "Dalam Proses"}</Badge> },
    { key: "jumlah", label: "Jumlah Aset", align: "center", render: (_, item) => <span className="badge text-bg-secondary">{getJumlahAset(item)} aset</span> },
    {
      key: "actions", label: "Aksi", align: "center", sortable: false,
      render: (_, item) => {
        const actionItems = [];

        if (item.STATUS_PEMBELIAN !== "Diterima") {
          actionItems.push({ label: "Terima Barang", onClick: () => handleUpdateDatang(item), color: "#16a34a" });
        }
        if (item.STATUS_PEMBELIAN === "Diterima") {
          actionItems.push({ label: "+ Tambah Aset", onClick: () => handleCreateAset(item), color: "var(--brand-primary-500)" });
        }
        if (item.STATUS_PEMBELIAN === "Diterima" && hasInventaris(item)) {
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
          <DataTable
            title="Daftar Pembelian"
            columns={tableColumns}
            data={filteredData}
            loading={loading}
            emptyText="Data pembelian tidak ditemukan."
            searchActions={
              <div className="d-flex flex-wrap align-items-center gap-2">
                <SearchInput value={search} onChange={setSearch} placeholder="Cari pembelian..." />
                <ButtonAdd label="Tambah Pembelian" onClick={() => navigate("/sarpras/pembelian-inventaris/create")} />
              </div>
            }
          />

          {selectedRiwayat && (
            <div className="modal fade show d-block" style={{ zIndex: 2000, background: "rgba(0,0,0,.45)", overflowY: "auto" }} onClick={closeRiwayat}>
              <div className="modal-dialog modal-dialog-centered modal-xl" onClick={(e) => e.stopPropagation()}>
                <div className="modal-content border-0 shadow">
                  <div className="modal-header bg-primary text-white">
                  <div>
                    <h5 className="modal-title">Riwayat Pembelian & Aset</h5>
                    <div className="small opacity-75">
                      Detail pembelian dan inventaris yang dibuat dari pembelian
                      ini.
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn-close btn-close-white"
                    onClick={closeRiwayat}
                    aria-label="Tutup"
                  />
                </div>

                <div className="modal-body">
                <div className="mb-4">
                  <h5 className="fw-semibold mb-3">Detail Pembelian</h5>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <span>ID Pembelian : </span>
                      <strong>{selectedRiwayat.ID_PEMBELIAN}</strong>
                    </div>

                    <div className="col-md-6">
                      <span>ID Ref Pembelian : </span>
                      <strong>{selectedRiwayat.ID_REF_PEMBELIAN}</strong>
                    </div>

                    <div className="col-12">
                      <span>Deskripsi Ref : </span>
                      <strong>
                        {selectedRiwayat.ref_pembelian?.DESKRIPSI_PEMBELIAN ||
                          "-"}
                      </strong>
                    </div>

                    <div className="col-md-6">
                      <span>Tanggal Pesan : </span>
                      <strong>{selectedRiwayat.TGL_PESAN_INV || "-"}</strong>
                    </div>

                    <div className="col-md-6">
                      <span>Tanggal Datang : </span>
                      <strong>{selectedRiwayat.TGL_DATANG_INV || "-"}</strong>
                    </div>

                    <div className="col-md-6">
                      <span>Status Pembelian : </span>
                      <strong>{selectedRiwayat.STATUS_PEMBELIAN || "-"}</strong>
                    </div>

                    <div className="col-md-6">
                      <span>Total Aset Dibuat : </span>
                      <strong>{getJumlahAset(selectedRiwayat)} aset</strong>
                    </div>

                    <div className="col-md-6">
                      <span>Nota Pembelian : </span>
                      <strong>
                        {selectedRiwayat.URL_NOTA_BELI_INV ? (
                          <button
                            type="button"
                            className="btn btn-sm btn-link p-0"
                            onClick={() => handleOpenNota(selectedRiwayat)}
                          >
                            Lihat Nota
                          </button>
                        ) : (
                          "-"
                        )}
                      </strong>
                    </div>
                  </div>
                </div>

                <div className="mb-4">
                  <h5 className="fw-semibold mb-3">Inventaris dari Pembelian Ini</h5>

                  {getInventarisList(selectedRiwayat).length === 0 ? (
                    <p>Belum ada aset yang dibuat dari pembelian ini.</p>
                  ) : (
                    <div className="table-responsive rounded border bg-white">
                      <table className="table table-hover align-middle mb-0">
                        <thead>
                          <tr>
                            <th>ID</th>
                            <th>Kode</th>
                            <th>Nama</th>
                            <th>Merek</th>
                            <th>No Seri</th>
                            <th>Nilai</th>
                            <th>Tgl Beli</th>
                            <th>Kondisi</th>
                            <th>Status</th>
                          </tr>
                        </thead>

                        <tbody>
                          {getInventarisList(selectedRiwayat).map((aset) => (
                            <tr key={aset.ID_INVENTARIS}>
                              <td>{aset.ID_INVENTARIS}</td>
                              <td>{aset.KODE_INVENTARIS || "-"}</td>
                              <td>{aset.NAMA_INVENTARIS || "-"}</td>
                              <td>{aset.MEREK_INV || "-"}</td>
                              <td>{aset.NO_SERI_INV || "-"}</td>
                              <td>{aset.NILAI_INVENTARIS || "-"}</td>
                              <td>{aset.TGL_BELI_INV || "-"}</td>
                              <td>{aset.KONDISI_TERAKHIR_INV || "-"}</td>
                              <td>{aset.STATUS_INV || "-"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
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

                  <button
                    type="button"
                    className="btn btn-sm btn-primary"
                    onClick={() => handleCreateAset(selectedRiwayat)}
                  >
                    + Tambah Aset Lagi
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
