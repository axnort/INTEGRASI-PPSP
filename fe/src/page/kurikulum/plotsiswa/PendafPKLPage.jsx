import { useEffect, useMemo, useState, useCallback } from "react";
import { useAlert } from "../../../hooks/useAlert.js";
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import ActionMenu from "../../../components/ActionMenu.jsx";
import {
  fetchPendaftaran,
  createPendaftaran,
  updatePendaftaran,
  deletePendaftaran,
  exportFormatPenilaianPKL
} from "../../../api/kurikulum/apiPengajuanPKL.js";
import { fetchMitra } from "../../../api/kurikulum/apiMitraPKL.js";

const initialForm = {
  ID_MITRA_PKL: "",
  LINK_GAMBAR_MAP: "",
  TGL_MULAI_PKL_SISWA: "",
  TGL_SELESAI_PKL_SISWA: "",
  JARAK_KE_MITRA: "",
};

const formatDateDisplay = (value) => {
  if (!value) return "-";
  const stringValue = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(stringValue)) {
    return stringValue.slice(0, 10);
  }
  return stringValue;
};

export default function PendafPKLPage() {
  const alert = useAlert();
  
  const [submission, setSubmission] = useState(null);
  const [mitras, setMitras] = useState([]);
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
      const [subResp, mitrasResp] = await Promise.all([
        fetchPendaftaran(),
        fetchMitra({ per_page: 9999, STATUS_MITRA_PKL: "Aktif" }),
      ]);
      setSubmission(subResp?.data || null);
      setMitras(Array.isArray(mitrasResp?.data) ? mitrasResp.data : []);
    } catch (err) {
      alert.error(err?.response?.data?.message || err?.message || "Gagal memuat data pendaftaran PKL.");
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

  const getMitraName = useCallback((mitraId) => {
    const selectedMitra = mitras.find(
      (item) => String(item.ID_MITRA_PKL) === String(mitraId || "")
    );
    if (selectedMitra) return selectedMitra.NAMA_MITRA_PKL || "-";
    return "-";
  }, [mitras]);

  const isSubmissionLocked = (sub) => {
    const status = String(sub?.STATUS_PKL_SISWA || "").trim().toLowerCase();
    return status !== "pengajuan";
  };

  const mitraOptions = useMemo(() => {
    return mitras.map((item) => ({
      value: String(item.ID_MITRA_PKL),
      label: item.NAMA_MITRA_PKL || `Mitra #${item.ID_MITRA_PKL}`,
    }));
  }, [mitras]);

  const handleDownloadFormat = async () => {
    setActionLoading(true);
    try {
      const resp = await exportFormatPenilaianPKL();
      const contentDisposition = resp.headers?.["content-disposition"] || "";
      const filenameMatch = contentDisposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
      const filename = filenameMatch?.[1]
        ? decodeURIComponent(filenameMatch[1].replace(/"/g, ""))
        : "format-penilaian-pkl-siswa.xlsx";

      const url = window.URL.createObjectURL(resp.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      alert.success("Format penilaian PKL berhasil diunduh.");
    } catch (err) {
      alert.error(err?.message || "Gagal mengunduh format penilaian PKL.");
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
    if (isSubmissionLocked(submission)) {
      alert.error("Pendaftaran PKL hanya bisa diubah saat status masih Pengajuan.");
      return;
    }
    setFormValues({
      ID_MITRA_PKL: submission.ID_MITRA_PKL ? String(submission.ID_MITRA_PKL) : "",
      LINK_GAMBAR_MAP: submission.LINK_GAMBAR_MAP || "",
      TGL_MULAI_PKL_SISWA: submission.TGL_MULAI_PKL_SISWA || "",
      TGL_SELESAI_PKL_SISWA: submission.TGL_SELESAI_PKL_SISWA || "",
      JARAK_KE_MITRA: submission.JARAK_KE_MITRA ? String(submission.JARAK_KE_MITRA) : "",
    });
    setFormErrors({});
    setShowEdit(true);
  };

  const validateForm = () => {
    const errors = {};
    if (!formValues.ID_MITRA_PKL) {
      errors.ID_MITRA_PKL = "Nama Perusahaan wajib dipilih.";
    } else {
      const selectedMitra = mitras.find(
        (item) => String(item.ID_MITRA_PKL) === String(formValues.ID_MITRA_PKL)
      );
      if (selectedMitra && (selectedMitra.KUOTA_PKL === undefined || selectedMitra.KUOTA_PKL === null || Number(selectedMitra.KUOTA_PKL) <= 0)) {
        const isUnchangedPartner = submission && String(submission.ID_MITRA_PKL) === String(formValues.ID_MITRA_PKL);
        if (!isUnchangedPartner) {
          errors.ID_MITRA_PKL = "Kuota pendaftaran untuk mitra ini sudah habis (0).";
        }
      }
    }
    if (!formValues.LINK_GAMBAR_MAP) errors.LINK_GAMBAR_MAP = "Link Gambar Map wajib diisi.";
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    if (!formValues.TGL_MULAI_PKL_SISWA) {
      errors.TGL_MULAI_PKL_SISWA = "Tanggal Mulai PKL wajib diisi.";
    } else if (formValues.TGL_MULAI_PKL_SISWA < todayStr) {
      errors.TGL_MULAI_PKL_SISWA = "Tanggal mulai tidak boleh kurang dari tanggal sekarang.";
    }
    
    if (!formValues.TGL_SELESAI_PKL_SISWA) {
      errors.TGL_SELESAI_PKL_SISWA = "Tanggal Selesai PKL wajib diisi.";
    } else if (formValues.TGL_MULAI_PKL_SISWA && formValues.TGL_SELESAI_PKL_SISWA < formValues.TGL_MULAI_PKL_SISWA) {
      errors.TGL_MULAI_PKL_SISWA = "Tanggal mulai tidak boleh melebihi tanggal selesai.";
      errors.TGL_SELESAI_PKL_SISWA = "Tanggal selesai harus lebih dari atau sama dengan tanggal mulai.";
    }

    if (!formValues.JARAK_KE_MITRA) {
      errors.JARAK_KE_MITRA = "Jarak ke Mitra wajib diisi.";
    } else if (isNaN(formValues.JARAK_KE_MITRA) || Number(formValues.JARAK_KE_MITRA) <= 0) {
      errors.JARAK_KE_MITRA = "Jarak harus berupa angka positif.";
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
      if (confirmType === "delete") {
        await deletePendaftaran(submission.ID_PKL_SISWA);
        alert.success("Pendaftaran PKL berhasil dibatalkan.");
        setFormValues(initialForm);
      } else {
        const payload = {
          ID_MITRA_PKL: Number(formValues.ID_MITRA_PKL),
          TGL_MULAI_PKL_SISWA: formValues.TGL_MULAI_PKL_SISWA,
          TGL_SELESAI_PKL_SISWA: formValues.TGL_SELESAI_PKL_SISWA,
          JARAK_KE_MITRA: Number(formValues.JARAK_KE_MITRA),
          LINK_GAMBAR_MAP: formValues.LINK_GAMBAR_MAP.trim(),
        };

        if (confirmType === "create") {
          await createPendaftaran(payload);
          alert.success("Pendaftaran PKL berhasil dikirim.");
          setShowCreate(false);
        } else {
          await updatePendaftaran(submission.ID_PKL_SISWA, payload);
          alert.success("Pendaftaran PKL berhasil diperbarui.");
          setShowEdit(false);
        }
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
    if (!submission?.ID_PKL_SISWA) return [];
    return [{
      no: 1,
      id: submission.ID_PKL_SISWA,
      namaMitra: submission.mitra_pkl?.NAMA_MITRA_PKL || getMitraName(submission.ID_MITRA_PKL),
      tglMulai: formatDateDisplay(submission.TGL_MULAI_PKL_SISWA),
      tglSelesai: formatDateDisplay(submission.TGL_SELESAI_PKL_SISWA),
      linkMap: submission.LINK_GAMBAR_MAP || "-",
      jarak: submission.JARAK_KE_MITRA != null ? `${submission.JARAK_KE_MITRA} km` : "-",
      status: submission.STATUS_PKL_SISWA || "-",
      raw: submission,
    }];
  }, [submission, getMitraName]);

  const filteredRows = useMemo(() => {
    const term = keyword.trim().toLowerCase();
    if (!term) return rows;
    return rows.filter((row) =>
      [row.namaMitra, row.status, row.linkMap].some((field) =>
        String(field || "").toLowerCase().includes(term)
      )
    );
  }, [rows, keyword]);

  const tableColumns = [
    { key: "no", label: "No", align: "center" },
    { key: "namaMitra", label: "Nama Perusahaan", align: "left" },
    { key: "tglMulai", label: "Tanggal Mulai", align: "center" },
    { key: "tglSelesai", label: "Tanggal Selesai", align: "center" },
    {
      key: "linkMap",
      label: "Link Gambar Map",
      align: "left",
      render: (val) =>
        val && val !== "-" ? (
          <a href={val} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-underline text-start truncate d-block" style={{ maxWidth: "200px" }}>
            {val}
          </a>
        ) : (
          "-"
        ),
    },
    { key: "jarak", label: "Jarak", align: "center" },
    {
      key: "status",
      label: "Status",
      align: "center",
      render: (val) => {
        let badgeClass = "bg-secondary text-white";
        const normalized = String(val).toLowerCase();
        if (normalized === "aktif") badgeClass = "bg-success text-white";
        else if (normalized === "pengajuan") badgeClass = "bg-warning text-dark";
        else if (normalized === "ditolak" || normalized === "dibatalkan") badgeClass = "bg-danger text-white";
        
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
        if (!isSubmissionLocked(row.raw)) {
          actions.push({ label: "Ubah", onClick: handleOpenEdit, color: "var(--brand-warning-500)" });
          actions.push({
            label: "Hapus",
            onClick: () => {
              setConfirmType("delete");
              setShowConfirm(true);
            },
            color: "var(--brand-danger-500)",
          });
        }
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <ActionMenu actions={actions} />
          </div>
        );
      },
    },
  ];

  const showRegisterButton =
    !submission?.ID_PKL_SISWA ||
    String(submission?.STATUS_PKL_SISWA).toLowerCase() === "ditolak" ||
    String(submission?.STATUS_PKL_SISWA).toLowerCase() === "dibatalkan";

  return (
    <div className="p-0">
      <DataTable
        title="Daftar Pendaftaran PKL"
        columns={tableColumns}
        data={filteredRows}
        loading={loading}
        emptyText="Data pendaftaran PKL tidak tersedia."
        searchActions={
          <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
            <SearchInput
              placeholder="Cari pendaftaran..."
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
            {showRegisterButton && (
              <Button
                variant="primary"
                onClick={handleOpenCreate}
                disabled={actionLoading}
              >
                Pendaftaran PKL
              </Button>
            )}

            <Button
              variant="outline"
              onClick={handleDownloadFormat}
              disabled={actionLoading}
            >
              Unduh Format Nilai
            </Button>
          </div>
        }
      />

      {submission && isSubmissionLocked(submission) && (
        <div className="alert alert-warning text-start mt-3 mb-0" role="alert">
          {String(submission.STATUS_PKL_SISWA).toLowerCase() === "ditolak" ? (
            <span>Pendaftaran PKL Anda ditolak. Silakan ajukan kembali pendaftaran baru.</span>
          ) : String(submission.STATUS_PKL_SISWA).toLowerCase() === "dibatalkan" ? (
            <span>Pendaftaran PKL Anda telah dibatalkan. Silakan ajukan kembali pendaftaran baru.</span>
          ) : (
            <span>Pendaftaran PKL sudah aktif atau diproses. Perubahan tidak dapat dilakukan.</span>
          )}
        </div>
      )}

      {/* Detail Modal */}
      {showDetail && submission && (
        <Modal isOpen={showDetail} onClose={() => setShowDetail(false)} title="Detail Pendaftaran PKL">
          <div className="table-responsive text-start">
            <table className="table table-striped table-sm">
              <tbody>
                <tr>
                  <th style={{ width: "35%" }}>Nama Perusahaan</th>
                  <td>{submission.mitra_pkl?.NAMA_MITRA_PKL || getMitraName(submission.ID_MITRA_PKL)}</td>
                </tr>
                <tr>
                  <th>Tanggal Mulai PKL</th>
                  <td>{formatDateDisplay(submission.TGL_MULAI_PKL_SISWA)}</td>
                </tr>
                <tr>
                  <th>Tanggal Selesai PKL</th>
                  <td>{formatDateDisplay(submission.TGL_SELESAI_PKL_SISWA)}</td>
                </tr>
                <tr>
                  <th>Jarak ke Mitra</th>
                  <td>{submission.JARAK_KE_MITRA != null ? `${submission.JARAK_KE_MITRA} km` : "-"}</td>
                </tr>
                <tr>
                  <th>Link Gambar Map</th>
                  <td>
                    {submission.LINK_GAMBAR_MAP ? (
                      <a href={submission.LINK_GAMBAR_MAP} target="_blank" rel="noopener noreferrer" className="text-primary text-decoration-underline">
                        Buka Google Maps
                      </a>
                    ) : "-"}
                  </td>
                </tr>
                <tr>
                  <th>Status</th>
                  <td>
                    <span className={`badge ${String(submission.STATUS_PKL_SISWA).toLowerCase() === "aktif" ? "bg-success" : "bg-warning text-dark"}`}>
                      {submission.STATUS_PKL_SISWA}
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
        <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Formulir Pendaftaran PKL">
          <form onSubmit={(e) => { e.preventDefault(); handleFormSubmit("create"); }} className="text-start">
            <FormSelect
              label="Nama Perusahaan"
              value={formValues.ID_MITRA_PKL}
              onChange={(e) => setFormValues(prev => ({ ...prev, ID_MITRA_PKL: e.target.value }))}
              options={mitraOptions}
              error={formErrors.ID_MITRA_PKL}
              required
            />
            <FormInput
              label="Link Gambar Map"
              type="url"
              placeholder="https://maps.app.goo.gl/..."
              value={formValues.LINK_GAMBAR_MAP}
              onChange={(e) => setFormValues(prev => ({ ...prev, LINK_GAMBAR_MAP: e.target.value }))}
              error={formErrors.LINK_GAMBAR_MAP}
              helperText="Gunakan link rute Google Maps sharing"
              required
            />
            <div className="row">
              <div className="col-md-6">
                <FormInput
                  label="Tanggal Mulai PKL"
                  type="date"
                  value={formValues.TGL_MULAI_PKL_SISWA}
                  onChange={(e) => setFormValues(prev => ({ ...prev, TGL_MULAI_PKL_SISWA: e.target.value }))}
                  error={formErrors.TGL_MULAI_PKL_SISWA}
                  required
                />
              </div>
              <div className="col-md-6">
                <FormInput
                  label="Tanggal Selesai PKL"
                  type="date"
                  value={formValues.TGL_SELESAI_PKL_SISWA}
                  onChange={(e) => setFormValues(prev => ({ ...prev, TGL_SELESAI_PKL_SISWA: e.target.value }))}
                  error={formErrors.TGL_SELESAI_PKL_SISWA}
                  required
                />
              </div>
            </div>
            <FormInput
              label="Jarak ke Mitra (km)"
              type="number"
              step="0.1"
              placeholder="Contoh: 4.5"
              value={formValues.JARAK_KE_MITRA}
              onChange={(e) => setFormValues(prev => ({ ...prev, JARAK_KE_MITRA: e.target.value }))}
              error={formErrors.JARAK_KE_MITRA}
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
        <Modal isOpen={showEdit} onClose={() => setShowEdit(false)} title="Edit Pendaftaran PKL">
          <form onSubmit={(e) => { e.preventDefault(); handleFormSubmit("update"); }} className="text-start">
            <FormSelect
              label="Nama Perusahaan"
              value={formValues.ID_MITRA_PKL}
              onChange={(e) => setFormValues(prev => ({ ...prev, ID_MITRA_PKL: e.target.value }))}
              options={mitraOptions}
              error={formErrors.ID_MITRA_PKL}
              required
            />
            <FormInput
              label="Link Gambar Map"
              type="url"
              placeholder="https://maps.app.goo.gl/..."
              value={formValues.LINK_GAMBAR_MAP}
              onChange={(e) => setFormValues(prev => ({ ...prev, LINK_GAMBAR_MAP: e.target.value }))}
              error={formErrors.LINK_GAMBAR_MAP}
              helperText="Gunakan link rute Google Maps sharing"
              required
            />
            <div className="row">
              <div className="col-md-6">
                <FormInput
                  label="Tanggal Mulai PKL"
                  type="date"
                  value={formValues.TGL_MULAI_PKL_SISWA}
                  onChange={(e) => setFormValues(prev => ({ ...prev, TGL_MULAI_PKL_SISWA: e.target.value }))}
                  error={formErrors.TGL_MULAI_PKL_SISWA}
                  required
                />
              </div>
              <div className="col-md-6">
                <FormInput
                  label="Tanggal Selesai PKL"
                  type="date"
                  value={formValues.TGL_SELESAI_PKL_SISWA}
                  onChange={(e) => setFormValues(prev => ({ ...prev, TGL_SELESAI_PKL_SISWA: e.target.value }))}
                  error={formErrors.TGL_SELESAI_PKL_SISWA}
                  required
                />
              </div>
            </div>
            <FormInput
              label="Jarak ke Mitra (km)"
              type="number"
              step="0.1"
              placeholder="Contoh: 4.5"
              value={formValues.JARAK_KE_MITRA}
              onChange={(e) => setFormValues(prev => ({ ...prev, JARAK_KE_MITRA: e.target.value }))}
              error={formErrors.JARAK_KE_MITRA}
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
        <Modal isOpen={showConfirm} onClose={() => setShowConfirm(false)} title={confirmType === "delete" ? "Konfirmasi Hapus" : "Konfirmasi Pendaftaran"}>
          <p className="text-start mb-4">
            {confirmType === "delete"
              ? "Apakah Anda yakin ingin menghapus pendaftaran PKL ini?"
              : `Apakah Anda yakin ingin ${confirmType === "create" ? "mengirimkan" : "menyimpan perubahan"} pendaftaran PKL ini?`}
          </p>
          <div className="d-flex justify-content-end gap-2">
            <Button variant="secondary" onClick={() => setShowConfirm(false)} disabled={actionLoading}>
              Batal
            </Button>
            <Button variant={confirmType === "delete" ? "danger" : "primary"} onClick={executeConfirmedAction} disabled={actionLoading}>
              {confirmType === "delete" ? "Hapus" : "Yakin"}
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
