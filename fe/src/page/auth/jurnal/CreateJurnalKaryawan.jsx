import { useState } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useNavigate, Navigate, useSearchParams } from "react-router";
import { useAlert } from "../../../hooks/useAlert.js";
import { useEffect } from "react";
import LoadingOverlay from "../../../components/LoadingOverlay.jsx";
import LoadingSpinner from "../../../components/LoadingSpinner.jsx";
import { Card, CardBody } from "../../../components/ui/Card.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Button from "../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const EMPTY_DETAIL = {
    tgl_dt_karyawan: "",
    waktu_mulai_karyawan: "",
    waktu_selesai_karyawan: "",
    kegiatan_karyawan: "",
    indikator_karyawan: "",
    status_kegiatan_karyawan: "",
    saran_kegiatan_karyawan: "",
    solusi_kegiatan_karyawan: "",
    keterangan_kegiatan_karyawan: "",
};

const REQUIRED_FIELDS = [
    "tgl_dt_karyawan",
    "waktu_mulai_karyawan",
    "kegiatan_karyawan",
];

function CreateJurnalKaryawan() {
    const navigate = useNavigate();
    const { user, loading } = useAuth();
    const { success: alertSuccess, error: alertError, confirm } = useAlert();
    const [searchParams] = useSearchParams();

    const [formData, setFormData] = useState({ ketugasan_karyawan: "", minggu_karyawan: "" });
    const [detailRows, setDetailRows] = useState([{ ...EMPTY_DETAIL }]);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [expandedRows, setExpandedRows] = useState({ 0: true });

    // Revision tracking
    const [fromId, setFromId] = useState(null);
    const [isLoadingRevision, setIsLoadingRevision] = useState(false);

    // Helper to format date for HTML date input (YYYY-MM-DD)
    const formatDateForInput = (dateStr) => {
        if (!dateStr) return "";
        const date = new Date(dateStr);
        if (isNaN(date.getTime())) return dateStr; // Return as-is if not a valid date
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    // Helper to format time for HTML time input (HH:mm)
    const formatTimeForInput = (timeStr) => {
        if (!timeStr) return "";
        // If it's already HH:mm format, return as-is
        if (/^\d{2}:\d{2}(:\d{2})?$/.test(timeStr)) {
            return timeStr.substring(0, 5); // Take only HH:mm
        }
        // If it's an ISO timestamp, extract time
        const date = new Date(timeStr);
        if (!isNaN(date.getTime())) {
            const hours = String(date.getHours()).padStart(2, '0');
            const minutes = String(date.getMinutes()).padStart(2, '0');
            return `${hours}:${minutes}`;
        }
        return timeStr; // Return as-is if can't parse
    };

    const allEntriesFilled = () => {
        if (detailRows.length === 0) return false;
        return detailRows.every((row) =>
            REQUIRED_FIELDS.every((f) => row[f] && row[f].trim() !== "")
        );
    };

    // Load jurnal untuk perbaikan jika ada parameter from_id
    useEffect(() => {
        const from = searchParams.get("from_id");
        if (from) {
            loadJurnalForRevision(from);
        }
    }, [searchParams]);

    const loadJurnalForRevision = async (id) => {
        setIsLoadingRevision(true);
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/jurnal-karyawan/${id}`, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            });
            const result = await res.json();

            if (!res.ok || !result.status) {
                throw new Error(result.message || "Gagal mengambil data jurnal untuk perbaikan.");
            }

            const jurnal = result.data;
            console.log("Jurnal data from API:", jurnal);
            console.log("Detail jurnal:", jurnal.detail_jurnal);

            // Set form data
            setFromId(id);
            setFormData({
                ketugasan_karyawan: jurnal.ketugasan_karyawan || "",
                minggu_karyawan: jurnal.minggu_karyawan || "",
            });

            // Pre-fill detail rows dengan data dari jurnal original
            const submissionDate = jurnal.tgl_penyerahan_karyawan;
            const detailData = jurnal.detail_jurnal || [];

            console.log("Submission date:", submissionDate);
            console.log("Detail data count:", detailData.length);

            const mappedRows = detailData.length > 0 ? detailData.map(detail => {
                const row = {
                    tgl_dt_karyawan: formatDateForInput(detail.tgl_dt_karyawan || submissionDate),
                    waktu_mulai_karyawan: formatTimeForInput(detail.waktu_mulai_karyawan || ""),
                    waktu_selesai_karyawan: formatTimeForInput(detail.waktu_selesai_karyawan || ""),
                    kegiatan_karyawan: detail.kegiatan_karyawan || "",
                    indikator_karyawan: detail.indikator_karyawan || "",
                    status_kegiatan_karyawan: detail.status_kegiatan_karyawan || "",
                    saran_kegiatan_karyawan: detail.saran_kegiatan_karyawan || "",
                    solusi_kegiatan_karyawan: detail.solusi_kegiatan_karyawan || "",
                    keterangan_kegiatan_karyawan: detail.keterangan_kegiatan_karyawan || "",
                };
                console.log("Mapped detail row:", row);
                return row;
            }) : [{
                ...EMPTY_DETAIL,
                tgl_dt_karyawan: formatDateForInput(submissionDate)
            }];

            console.log("Setting detail rows:", mappedRows);
            setDetailRows(mappedRows);

            // setErrorMsg removed
        } catch (err) {
            alertError(err.message || "Terjadi kesalahan saat memuat data untuk perbaikan.");
        } finally {
            setIsLoadingRevision(false);
        }
    };

    /* ── Actions ─────────────────────────────────── */

    const handleHeaderChange = (e) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
    };

    const handleDetailChange = (index, e) => {
        const { name, value } = e.target;
        setDetailRows((prev) => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [name]: value };
            return updated;
        });
    };

    const addDetailRow = () => {
        const newIndex = detailRows.length;
        setDetailRows((prev) => [...prev, { ...EMPTY_DETAIL }]);
        setExpandedRows(prev => ({ ...prev, [newIndex]: true }));
    };

    const removeDetailRow = (index) => {
        if (detailRows.length <= 1) return;
        const newRows = detailRows.filter((_, i) => i !== index);
        setDetailRows(newRows);

        // Reset expanded states to all true for simplicity after removal
        const newExpanded = {};
        newRows.forEach((_, i) => {
            newExpanded[i] = true;
        });
        setExpandedRows(newExpanded);
    };

    const toggleRow = (index) => {
        setExpandedRows(prev => ({
            ...prev,
            [index]: !prev[index]
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!allEntriesFilled()) {
            alertError("Harap isi semua field wajib (tanggal, waktu mulai, kegiatan) pada setiap entri.");
            return;
        }

        const actionTitle = fromId ? "Simpan Perbaikan Jurnal" : "Simpan Jurnal Baru";
        const actionMsg = fromId 
            ? "Apakah Anda yakin ingin menyimpan perbaikan jurnal ini?" 
            : "Apakah Anda yakin ingin menyimpan jurnal baru ini?";

        const isConfirmed = await confirm({
            title: actionTitle,
            message: actionMsg,
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!isConfirmed) return;

        setValidationErrors({});
        setIsSubmitting(true);

        const payload = {
            ketugasan_karyawan: formData.ketugasan_karyawan,
            minggu_karyawan: formData.minggu_karyawan,
            detailJurnal: detailRows,
        };

        // Add from_id if this is a revision
        if (fromId) {
            payload.from_id_tr_jurnal_karyawan = fromId;
        }

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/jurnal-karyawan/create`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify(payload),
            });

            const data = await res.json();
            if (!res.ok || !data.status) {
                if (data.errors) setValidationErrors(data.errors);
                throw new Error(data.message || "Gagal menyimpan jurnal.");
            }

            alertSuccess(fromId ? "Jurnal perbaikan berhasil disimpan." : "Jurnal Karyawan berhasil disimpan.");
            navigate("/sdm/jurnal-karyawan");
        } catch (err) {
            alertError(err.message || "Terjadi kesalahan sistem.");
        } finally {
            setIsSubmitting(false);
        }
    };

    /* ── Guards ──────────────────────────────────── */
    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="w-10 h-10 border-4 border-brand-primary-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );
    if (!user) return <Navigate to="/login" replace />;

    /* ── Render ──────────────────────────────────── */
    return (
        <div style={{ padding: "0", maxWidth: "100%", margin: "0 auto" }}>
            {/* Header */}
            <div className="d-flex justify-content-between align-items-center mb-3">
                <Button
                    variant="outline"
                    onClick={() => navigate("/sdm/jurnal-karyawan")}
                    className="d-flex align-items-center gap-2"
                >
                    <i className="bi bi-arrow-left"></i>
                    Kembali
                </Button>
            </div>

            {/* {isLoadingRevision && (
                <div style={{ marginBottom: "var(--space-3)" }}>
                    <LoadingSpinner text="Memuat data jurnal untuk perbaikan..." fullHeight={false} size="30px" />
                </div>
            )} */}

            <Card className="shadow-sm border-0 mb-4" style={{ borderRadius: '8px' }}>
                <CardBody className="p-4 bg-white">
                    <form onSubmit={handleSubmit}>

                        {/* ── Header Info ── */}
                        <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light d-flex align-items-center gap-2" style={{ fontSize: '16px' }}>
                            <i className="bi bi-journal-text text-primary"></i>
                            Informasi Jurnal
                        </h5>

                        <div className="row g-3 mb-4" style={{ gap: 0 }}>
                            <div className="col-12 col-md-6">
                                <FormInput
                                    label="Ketugasan Karyawan"
                                    name="ketugasan_karyawan"
                                    value={formData.ketugasan_karyawan}
                                    onChange={handleHeaderChange}
                                    placeholder="Contoh: Staff Administrasi"
                                    required
                                    error={validationErrors.ketugasan_karyawan}
                                />
                            </div>
                            <div className="col-12 col-md-6">
                                <FormInput
                                    label="Minggu Ke"
                                    name="minggu_karyawan"
                                    value={formData.minggu_karyawan}
                                    onChange={handleHeaderChange}
                                    placeholder="Contoh: 1"
                                    required
                                    error={validationErrors.minggu_karyawan}
                                />
                            </div>
                        </div>

                        {/* ── Detail Entries ── */}
                        <div className="mb-4">
                            <div className="d-flex justify-content-between align-items-center mb-3">
                                <h5 className="text-dark fw-bold mb-0 d-flex align-items-center gap-2" style={{ fontSize: '15px' }}>
                                    <i className="bi bi-list-task text-primary"></i>
                                    Detail Jurnal Harian
                                    <span className="text-secondary fw-normal small">
                                        ({detailRows.length} entri)
                                    </span>
                                </h5>
                                <Button
                                    onClick={addDetailRow}
                                    size="sm"
                                    variant="primary"
                                    className="d-flex align-items-center gap-1"
                                    style={{ borderRadius: '6px' }}
                                >
                                    <i className="bi bi-plus-lg"></i>
                                    Tambah Baris
                                </Button>
                            </div>

                            {/* Progress indicator */}
                            <div className="mb-3 small fw-bold d-flex align-items-center gap-1" style={{ color: allEntriesFilled() ? "var(--success)" : "#D97706" }}>
                                <i className={allEntriesFilled() ? "bi bi-check-circle-fill" : "bi bi-exclamation-circle-fill"}></i>
                                {detailRows.filter(r => REQUIRED_FIELDS.every(f => r[f] && r[f].trim())).length} / {detailRows.length} selesai
                            </div>

                            {detailRows.map((row, idx) => {
                                const filled = REQUIRED_FIELDS.every((f) => row[f] && row[f].trim() !== "");
                                const isExpanded = expandedRows[idx];

                                return (
                                    <div
                                        key={idx}
                                        className="mb-3"
                                        style={{
                                            border: `1px solid ${filled ? "rgba(46, 125, 50, 0.3)" : "#e2e8f0"}`,
                                            borderRadius: "8px",
                                            backgroundColor: filled ? "#f8fafc" : "#ffffff",
                                            transition: "all 0.2s",
                                            overflow: "hidden",
                                            boxShadow: "0 1px 3px rgba(0,0,0,0.05)"
                                        }}
                                    >
                                        {/* Accordion Header */}
                                        <div
                                            onClick={() => toggleRow(idx)}
                                            className="p-3 d-flex justify-content-between align-items-center"
                                            style={{
                                                cursor: "pointer",
                                                backgroundColor: isExpanded ? "rgba(38, 95, 156, 0.04)" : "transparent",
                                                borderBottom: isExpanded ? "1px solid #e2e8f0" : "none",
                                                transition: "background-color 0.2s"
                                            }}
                                        >
                                            <div className="d-flex align-items-center gap-2 flex-1 min-w-0">
                                                <span style={{
                                                    width: "24px",
                                                    height: "24px",
                                                    borderRadius: "50%",
                                                    backgroundColor: filled ? "var(--color-success)" : "var(--brand-primary-500)",
                                                    color: "white",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    fontSize: "12px",
                                                    fontWeight: 600,
                                                    flexShrink: 0
                                                }}>
                                                    {idx + 1}
                                                </span>
                                                <span className="text-dark fw-semibold text-truncate small">
                                                    {row.kegiatan_karyawan || "Entri Baru..."}
                                                </span>
                                                {filled && (
                                                    <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0.5 text-xs flex-shrink-0">
                                                        Lengkap
                                                    </span>
                                                )}
                                            </div>
                                            <div className="d-flex align-items-center gap-2">
                                                {detailRows.length > 1 && (
                                                    <Button
                                                        size="sm"
                                                        variant="danger"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            removeDetailRow(idx);
                                                        }}
                                                        style={{
                                                            padding: "2px 8px",
                                                            fontSize: "12px"
                                                        }}
                                                    >
                                                        Hapus
                                                    </Button>
                                                )}
                                                <i className={`bi bi-chevron-down text-secondary transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} style={{ fontSize: '14px' }}></i>
                                            </div>
                                        </div>

                                        {/* Accordion Content */}
                                        {isExpanded && (
                                            <div className="p-3 bg-white">
                                                {/* Row 1: Tanggal, Waktu Mulai, Waktu Selesai */}
                                                <div className="row g-3" style={{ gap: 0 }}>
                                                    <div className="col-12 col-md-4">
                                                        <FormInput
                                                            label="Tanggal"
                                                            type="date"
                                                            name="tgl_dt_karyawan"
                                                            value={row.tgl_dt_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                            required
                                                            error={!row.tgl_dt_karyawan ? "Wajib diisi" : null}
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-4">
                                                        <FormInput
                                                            label="Waktu Mulai"
                                                            type="time"
                                                            name="waktu_mulai_karyawan"
                                                            value={row.waktu_mulai_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                            required
                                                            error={!row.waktu_mulai_karyawan ? "Wajib diisi" : null}
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-4">
                                                        <FormInput
                                                            label="Waktu Selesai"
                                                            type="time"
                                                            name="waktu_selesai_karyawan"
                                                            value={row.waktu_selesai_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                        />
                                                    </div>
                                                </div>

                                                {/* Row 2: Kegiatan, Indikator */}
                                                <div className="row g-3" style={{ gap: 0 }}>
                                                    <div className="col-12 col-md-6">
                                                        <FormInput
                                                            label="Kegiatan"
                                                            name="kegiatan_karyawan"
                                                            value={row.kegiatan_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                            placeholder="Deskripsi kegiatan"
                                                            required
                                                            error={!row.kegiatan_karyawan ? "Wajib diisi" : null}
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-6">
                                                        <FormInput
                                                            label="Indikator"
                                                            name="indikator_karyawan"
                                                            value={row.indikator_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                            placeholder="Target penyelesaian"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Row 3: Status Kegiatan, Saran, Solusi */}
                                                <div className="row g-3" style={{ gap: 0 }}>
                                                    <div className="col-12 col-md-4">
                                                        <FormSelect
                                                            label="Status Kegiatan"
                                                            name="status_kegiatan_karyawan"
                                                            value={row.status_kegiatan_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                            options={[
                                                                { value: "Tercapai", label: "Tercapai" },
                                                                { value: "Tertunda", label: "Tertunda" },
                                                                { value: "Tidak Tercapai", label: "Tidak Tercapai" }
                                                            ]}
                                                            placeholder="Pilih Status..."
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-4">
                                                        <FormInput
                                                            label="Saran"
                                                            name="saran_kegiatan_karyawan"
                                                            value={row.saran_kegiatan_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                            placeholder="Rekomendasi tindak lanjut"
                                                        />
                                                    </div>
                                                    <div className="col-12 col-md-4">
                                                        <FormInput
                                                            label="Solusi"
                                                            name="solusi_kegiatan_karyawan"
                                                            value={row.solusi_kegiatan_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                            placeholder="Pemecahan masalah"
                                                        />
                                                    </div>
                                                </div>

                                                {/* Row 4: Keterangan */}
                                                <div className="row g-3" style={{ gap: 0 }}>
                                                    <div className="col-12">
                                                        <FormInput
                                                            label="Keterangan"
                                                            name="keterangan_kegiatan_karyawan"
                                                            value={row.keterangan_kegiatan_karyawan}
                                                            onChange={(e) => handleDetailChange(idx, e)}
                                                            placeholder="Keterangan tambahan (opsional)"
                                                        />
                                                    </div>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>

                        {/* Actions */}
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-top border-light pt-3 mt-3">
                            {!allEntriesFilled() && detailRows.length > 0 && (
                                <span className="text-warning small fw-bold d-flex align-items-center gap-1 mt-2 mt-sm-0">
                                    <i className="bi bi-exclamation-triangle-fill"></i>
                                    Isi semua field wajib (*) untuk dapat menyimpan.
                                </span>
                            )}
                            <div className="d-flex flex-wrap align-items-center justify-content-end gap-2 ms-auto">
                                <Button
                                    variant="outline"
                                    onClick={() => navigate("/sdm/jurnal-karyawan")}
                                >
                                    Batal
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={isSubmitting || !allEntriesFilled()}
                                    className="d-flex align-items-center gap-2"
                                >
                                    {isSubmitting ? "Menyimpan..." : "Simpan Jurnal"}
                                </Button>
                            </div>
                        </div>
                    </form>
                </CardBody>
            </Card>

            {/* <LoadingOverlay
                isVisible={isSubmitting}
                text="Menyimpan Jurnal..."
            /> */}
            
        </div>
    );
}

export default CreateJurnalKaryawan;
