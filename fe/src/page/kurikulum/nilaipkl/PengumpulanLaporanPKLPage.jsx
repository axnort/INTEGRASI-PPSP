import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import {
  fetchLaporan,
  submitLaporan,
  updateLaporan,
  exportFormatPenilaianPKL
} from "../../../api/kurikulum/apiPengajuanPKL.js";

const initialForm = {
  JUDUL_LAPORAN_PKL: "",
  LINK_LAPORAN_PKL: "",
};

const ALLOWED_LAPORAN_STATUSES = [
  "Aktif",
  "Pengumpulan Laporan",
  "Laporan Menunggu Validasi",
  "Laporan Direvisi",
  "Laporan Menunggu Verifikasi",
  "Laporan Terverifikasi",
];

export default function PengumpulanLaporanPKLPage() {
  const alert = useAlert();

  const [submission, setSubmission] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Modals & Forms
  const [keyword, setKeyword] = useState("");
  const [filterInput, setFilterInput] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [showEdit, setShowEdit] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [confirmType, setConfirmType] = useState(""); // "create" | "update"

  const [formValues, setFormValues] = useState(initialForm);
  const [formErrors, setFormErrors] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetchLaporan();
      setSubmission(resp?.data || null);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memuat data laporan PKL.");
    } finally {
      setLoading(false);
    }
  }, [alert]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (!active) return;
      await loadData();
    };
    run();
    return () => {
      active = false;
    };
  }, [loadData]);

  const isVisibleLaporanStatus = useCallback((row) => {
    const status = String(row?.STATUS_PKL_SISWA || "").trim().toLowerCase();
    return ALLOWED_LAPORAN_STATUSES.some(
      (item) => item.trim().toLowerCase() === status
    );
  }, []);

  const visibleSubmission = useMemo(
    () => (submission && isVisibleLaporanStatus(submission) ? submission : null),
    [submission, isVisibleLaporanStatus],
  );

  const isCreateAllowed = useCallback((row) => {
    const status = String(row?.STATUS_PKL_SISWA || "").trim().toLowerCase();
    return status === "aktif" || status === "pengumpulan laporan";
  }, []);

  const isEditAllowed = useCallback((row) => {
    const status = String(row?.STATUS_PKL_SISWA || "").trim().toLowerCase();
    return status === "laporan menunggu validasi" || status === "laporan direvisi";
  }, []);

  const getStatusGuidance = useCallback((row) => {
    const status = String(row?.STATUS_PKL_SISWA || "").trim();

    if (!row?.ID_PKL_SISWA) {
      return "Data PKL siswa pada periode aktif belum tersedia.";
    }

    if (status === "Aktif" || status === "Pengumpulan Laporan") {
      return "Status PKL sudah Aktif, siswa dapat mengumpulkan link laporan PKL.";
    }

    if (status === "Laporan Menunggu Validasi") {
      return "Laporan PKL masih Menunggu Validasi, siswa masih dapat mengubah link laporan.";
    }

    if (status === "Laporan Direvisi") {
      return "Laporan PKL berstatus Direvisi, silakan perbaiki dan kumpulkan ulang link laporan.";
    }

    return `Laporan PKL tidak dapat diubah saat status ${status || "-"}.`;
  }, []);

  const handleDownload = async () => {
    setActionLoading(true);
    try {
      const resp = await exportFormatPenilaianPKL();
      const contentDisposition = resp.headers?.["content-disposition"] || "";
      const filenameMatch = contentDisposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
      const filename = filenameMatch?.[1]
        ? decodeURIComponent(filenameMatch[1].replace(/"/g, ""))
        : "nilai-pkl-saya.xlsx";

      const url = window.URL.createObjectURL(resp.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      alert.success("Nilai laporan PKL berhasil diunduh.");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh nilai laporan PKL.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setFormValues(initialForm);
    setFormErrors({});
    setShowCreate(true);
  };

  const handleOpenEdit = () => {
    if (!submission) return;
    if (!isEditAllowed(submission)) {
      alert.error("Laporan PKL hanya bisa diubah saat status masih Laporan Menunggu Validasi atau Laporan Direvisi.");
      return;
    }
    setFormValues({
      JUDUL_LAPORAN_PKL: submission.JUDUL_LAPORAN_PKL || "",
      LINK_LAPORAN_PKL: submission.LINK_LAPORAN_PKL || "",
    });
    setFormErrors({});
    setShowEdit(true);
  };

  const validateForm = () => {
    const errors = {};
    const linkVal = formValues.LINK_LAPORAN_PKL || "";
    const judulVal = formValues.JUDUL_LAPORAN_PKL || "";

    if (!judulVal.trim()) {
      errors.JUDUL_LAPORAN_PKL = "Judul Laporan PKL wajib diisi.";
    }

    if (!linkVal.trim()) {
      errors.LINK_LAPORAN_PKL = "Link Laporan PKL wajib diisi.";
    } else {
      const lowerVal = linkVal.trim().toLowerCase();
      if (!lowerVal.includes("drive.google.com") || !lowerVal.includes("view")) {
        errors.LINK_LAPORAN_PKL = "Link Laporan PKL wajib menggunakan link Google Drive yang mengandung drive.google.com dan view.";
      }
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleFormSubmit = (type) => {
    if (!validateForm()) return;
    setConfirmType(type);
    setShowConfirm(true);
  };

  const executeConfirmedAction = async () => {
    setActionLoading(true);
    try {
      const payload = {
        JUDUL_LAPORAN_PKL: formValues.JUDUL_LAPORAN_PKL.trim(),
        LINK_LAPORAN_PKL: formValues.LINK_LAPORAN_PKL.trim(),
      };

      if (confirmType === "create") {
        await submitLaporan(payload);
        alert.success("Laporan PKL berhasil dikirim.");
        setShowCreate(false);
      } else {
        await updateLaporan(submission.ID_PKL_SISWA, payload);
        alert.success("Laporan PKL berhasil diperbarui.");
        setShowEdit(false);
      }
      setShowConfirm(false);
      loadData();
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Terjadi kesalahan.");
    } finally {
      setActionLoading(false);
    }
  };

  const rows = useMemo(() => {
    if (!visibleSubmission?.ID_PKL_SISWA) return [];

    const statusLower = String(visibleSubmission.STATUS_PKL_SISWA || "").trim().toLowerCase();
    let displayNilai = visibleSubmission.NILAI_PKL || "-";
    if (statusLower === "laporan menunggu validasi" || statusLower === "laporan menunggu verifikasi" || statusLower === "laporan direvisi") {
      displayNilai = 0;
    }

    return [
      {
        no: 1,
        id: visibleSubmission.ID_PKL_SISWA,
        namaKaryawan: visibleSubmission.karyawan?.NAMA_KARYAWAN || "-",
        namaMitra: visibleSubmission.mitra_pkl?.NAMA_MITRA_PKL || "-",
        judulLaporan: visibleSubmission.JUDUL_LAPORAN_PKL || "-",
        linkLaporan: visibleSubmission.LINK_LAPORAN_PKL || "-",
        status: visibleSubmission.STATUS_PKL_SISWA || "-",
        nilai: displayNilai,
        raw: visibleSubmission,
      },
    ];
  }, [visibleSubmission]);

  const filteredRows = useMemo(() => {
    const term = keyword.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) =>
      [row.namaMitra, row.status, row.judulLaporan].some((field) =>
        String(field || "").toLowerCase().includes(term)
      )
    );
  }, [rows, keyword]);

  const tableColumns = [
    { key: "no", label: "No", align: "center" },
    { key: "namaKaryawan", label: "Guru Pembimbing", align: "left" },
    { key: "namaMitra", label: "Nama Perusahaan", align: "left" },
    { key: "judulLaporan", label: "Judul Laporan", align: "left" },
    {
      key: "linkLaporan",
      label: "Link Laporan PKL",
      align: "left",
      render: (val) =>
        val && val !== "-" ? (
          <a
            href={val}
            target="_blank"
            rel="noopener noreferrer"
            className="text-primary text-decoration-underline text-start truncate d-block"
            style={{ maxWidth: "200px" }}
          >
            {val}
          </a>
        ) : (
          "-"
        ),
    },
    {
      key: "status",
      label: "Status",
      align: "center",
      render: (val) => {
        let badgeClass = "bg-secondary text-white";
        const normalized = String(val).toLowerCase();
        if (normalized === "laporan terverifikasi" || normalized === "aktif") badgeClass = "bg-success text-white";
        else if (
          normalized === "pengumpulan laporan" ||
          normalized === "laporan menunggu validasi" ||
          normalized === "laporan menunggu verifikasi"
        ) {
          badgeClass = "bg-warning text-dark";
        } else if (normalized === "laporan direvisi" || normalized === "ditolak") {
          badgeClass = "bg-danger text-white";
        }

        return <span className={`badge ${badgeClass}`}>{val}</span>;
      },
    },
    {
      key: "aksi",
      label: "Aksi",
      align: "center",
      render: (_, row) => {
        const actions = [
          { label: "Detail", onClick: () => setShowDetail(true), color: "var(--brand-primary-500)" },
        ];
        if (isEditAllowed(row.raw)) {
          actions.push({ label: "Ubah", onClick: handleOpenEdit, color: "var(--brand-warning-500)" });
        }
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionMenu actions={actions} />
          </div>
        );
      },
    },
  ];

  const canShowCreateButton = useMemo(() => {
    return (
      visibleSubmission?.ID_PKL_SISWA &&
      isCreateAllowed(visibleSubmission) &&
      !visibleSubmission?.LINK_LAPORAN_PKL
    );
  }, [visibleSubmission, isCreateAllowed]);

  const showDownloadButton = useMemo(() => {
    return submission?.STATUS_PKL_SISWA === "Laporan Terverifikasi";
  }, [submission]);

  return (
    <div className="p-0">
      <DataTable
        title="Daftar Pengumpulan Laporan PKL"
        columns={tableColumns}
        data={filteredRows}
        loading={loading}
        emptyText="Data laporan PKL tidak tersedia."
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
            <SearchInput
              placeholder="Cari laporan..."
              value={filterInput}
              onChange={(val) => {
                setFilterInput(val);
                if (val === "") setKeyword("");
              }}
              onSearch={() => setKeyword(filterInput)}
              className="w-auto"
            />
          </div>
        }
        headerActions={
          <div className="d-flex flex-wrap align-items-center gap-2">
            {canShowCreateButton && (
              <Button
                variant="primary"
                onClick={handleOpenCreate}
                disabled={actionLoading}
              >
                Kumpulkan Laporan PKL
              </Button>
            )}

            {showDownloadButton && (
              <Button
                variant="outline"
                onClick={handleDownload}
                disabled={actionLoading}
              >
                Unduh Nilai PKL
              </Button>
            )}
          </div>
        }
      />

      {!loading && submission?.ID_PKL_SISWA && (
        <div className="alert alert-warning text-start mt-3 mb-0" role="alert">
          {getStatusGuidance(submission)}
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && submission && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail Laporan PKL" size="lg">
          <div className="table-responsive text-start">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }}>Nama Siswa</th>
                  <td>{submission.siswa?.NAMA_SISWA_TETAP || "-"}</td>
                </tr>
                <tr>
                  <th>NISN</th>
                  <td>{submission.siswa?.NISN_SISWA || "-"}</td>
                </tr>
                <tr>
                  <th>Nama Perusahaan</th>
                  <td>{submission.mitra_pkl?.NAMA_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th>Alamat Perusahaan</th>
                  <td>{submission.mitra_pkl?.ALAMAT_MITRA_PKL || "-"}</td>
                </tr>
                <tr>
                  <th>Guru Pembimbing</th>
                  <td>{submission.karyawan?.NAMA_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th>NIP Pembimbing</th>
                  <td>{submission.NIP_KARYAWAN || "-"}</td>
                </tr>
                <tr>
                  <th>Judul Laporan PKL</th>
                  <td>{submission.JUDUL_LAPORAN_PKL || "-"}</td>
                </tr>
                <tr>
                  <th>Link Laporan PKL</th>
                  <td>
                    {submission.LINK_LAPORAN_PKL && submission.LINK_LAPORAN_PKL !== "-" ? (
                      <a href={submission.LINK_LAPORAN_PKL} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-underline">
                        Buka Laporan
                      </a>
                    ) : "-"}
                  </td>
                </tr>
                <tr>
                  <th>Nilai PKL</th>
                  <td>
                    {(() => {
                      const status = String(submission.STATUS_PKL_SISWA || "").trim().toLowerCase();
                      return (status === "laporan menunggu validasi" || status === "laporan menunggu verifikasi" || status === "laporan direvisi")
                        ? 0
                        : (submission.NILAI_PKL || "-");
                    })()}
                  </td>
                </tr>
                <tr>
                  <th>Status</th>
                  <td>
                    <span className={`badge ${String(submission.STATUS_PKL_SISWA).toLowerCase() === "laporan terverifikasi" ? "bg-success" : "bg-warning text-dark"}`}>
                      {submission.STATUS_PKL_SISWA || "-"}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="d-flex justify-content-end mt-3">
            <Button variant="secondary" onClick={() => setShowDetail(false)}>
              Tutup
            </Button>
          </div>
        </Modal>
      )}

      {/* Create Modal */}
      {showCreate && (
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Kumpulkan Laporan PKL">
          <form onSubmit={(e) => { e.preventDefault(); handleFormSubmit("create"); }} className="text-start">
            <FormInput
              label="Judul Laporan PKL"
              type="text"
              placeholder="Masukkan judul laporan PKL"
              value={formValues.JUDUL_LAPORAN_PKL}
              onChange={(e) => setFormValues(prev => ({ ...prev, JUDUL_LAPORAN_PKL: e.target.value }))}
              error={formErrors.JUDUL_LAPORAN_PKL}
              required
            />
            <FormInput
              label="Link Laporan PKL"
              type="url"
              placeholder="https://drive.google.com/..."
              value={formValues.LINK_LAPORAN_PKL}
              onChange={(e) => setFormValues(prev => ({ ...prev, LINK_LAPORAN_PKL: e.target.value }))}
              error={formErrors.LINK_LAPORAN_PKL}
              helperText="Gunakan link Google Drive yang mengandung drive.google.com dan view"
              required
            />

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button variant="secondary" onClick={() => setShowCreate(false)}>
                Batal
              </Button>
              <Button variant="primary" type="submit">
                Kirim
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEdit && (
        <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Laporan PKL">
          <form onSubmit={(e) => { e.preventDefault(); handleFormSubmit("update"); }} className="text-start">
            <FormInput
              label="Judul Laporan PKL"
              type="text"
              placeholder="Masukkan judul laporan PKL"
              value={formValues.JUDUL_LAPORAN_PKL}
              onChange={(e) => setFormValues(prev => ({ ...prev, JUDUL_LAPORAN_PKL: e.target.value }))}
              error={formErrors.JUDUL_LAPORAN_PKL}
              required
            />
            <FormInput
              label="Link Laporan PKL"
              type="url"
              placeholder="https://drive.google.com/..."
              value={formValues.LINK_LAPORAN_PKL}
              onChange={(e) => setFormValues(prev => ({ ...prev, LINK_LAPORAN_PKL: e.target.value }))}
              error={formErrors.LINK_LAPORAN_PKL}
              helperText="Gunakan link Google Drive yang mengandung drive.google.com dan view"
              required
            />

            <div className="d-flex justify-content-end gap-2 mt-4">
              <Button variant="secondary" onClick={() => setShowEdit(false)}>
                Batal
              </Button>
              <Button variant="primary" type="submit">
                Simpan
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Confirm Modal */}
      {showConfirm && (
        <Modal isOpen={showConfirm} onClose={() => setShowConfirm(false)} title="Konfirmasi Laporan">
          <p className="text-start mb-4">
            Apakah Anda yakin ingin {confirmType === "create" ? "mengirimkan" : "menyimpan perubahan"} laporan PKL ini?
          </p>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setShowConfirm(false)} disabled={actionLoading}>
              Batal
            </Button>
            <Button variant="primary" onClick={executeConfirmedAction} disabled={actionLoading}>
              Yakin
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
