import { useState } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useNavigate, Navigate, useSearchParams } from "react-router";
import { useAlert } from "../../../hooks/useAlert.js";
import { useEffect } from "react";
import LoadingOverlay from "../../../components/LoadingOverlay.jsx";
import LoadingSpinner from "../../../components/LoadingSpinner.jsx";
import { Card, CardBody } from "../../../components/ui/Card.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import Button from "../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const REQUIRED_FIELDS = [
    "dt_waktu_mulai_guru",
    "dt_waktu_selesai_guru",
    "dt_kegiatan_guru",
];

const emptyDetailFromLP = (lp, tanggal = "") => ({
    id_lesson_plan: lp.id_lesson_plan,
    _lp_label: buildLabel(lp),
    dt_tgl_jurnal_guru: tanggal,
    dt_waktu_mulai_guru: "",
    dt_waktu_selesai_guru: "",
    dt_kegiatan_guru: "",
    dt_indikator_guru: "",
    dt_target_guru: "",
    dt_kendala_guru: "",
    dt_solusi_guru: "",
    dt_ket_guru: "",
});

function buildLabel(lp) {
    const parts = [];
    if (lp.materi_pelajaran) parts.push(lp.materi_pelajaran);
    if (lp.tgl_mulai_lesson_plan) parts.push(`(${lp.tgl_mulai_lesson_plan})`);
    return parts.join(" ") || `LP #${lp.id_lesson_plan}`;
}

function CreateJurnalGuru() {
    const navigate = useNavigate();
    const { user, loading } = useAuth();
    const { success: alertSuccess, error: alertError, confirm } = useAlert();
    const [searchParams] = useSearchParams();

    const [tanggal, setTanggal] = useState("");
    const [formData, setFormData] = useState({ ketugasan_guru: "", minggu_ke: "" });
    const [detailRows, setDetailRows] = useState([]);
    const [lpFetched, setLpFetched] = useState(false);
    const [isFetchingLP, setIsFetchingLP] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});
    const [expandedRows, setExpandedRows] = useState({});

    // Revision tracking
    const [fromId, setFromId] = useState(null);
    const [isLoadingRevision, setIsLoadingRevision] = useState(false);

    /* ── Helpers ─────────────────────────────────── */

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

    const toggleRow = (idx) => {
        setExpandedRows((prev) => ({
            ...prev,
            [idx]: !prev[idx],
        }));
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
            const res = await fetch(`${API_URL}/jurnal-guru/${id}`, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            });
            const result = await res.json();

            if (!res.ok || !result.status) {
                throw new Error(result.message || "Gagal mengambil data jurnal untuk perbaikan.");
            }

            const jurnal = result.data;

            // Set form data
            setFromId(id);
            setFormData({
                ketugasan_guru: jurnal.ketugasan_guru || "",
                minggu_ke: jurnal.minggu_ke || "",
            });

            // Get tanggal dari tgl_penyerahan
            const submissionDate = jurnal.tgl_penyerahan;
            setTanggal(formatDateForInput(submissionDate));

            // Pre-fill detail rows dengan data dari jurnal original
            const detailData = jurnal.detail_jurnal || [];
            setDetailRows(detailData.map(detail => ({
                id_lesson_plan: detail.id_lesson_plan,
                _lp_label: detail.lesson_plan
                    ? buildLabel(detail.lesson_plan)
                    : `LP #${detail.id_lesson_plan}`,
                dt_tgl_jurnal_guru: formatDateForInput(detail.dt_tgl_jurnal_guru || submissionDate),
                dt_waktu_mulai_guru: formatTimeForInput(detail.dt_waktu_mulai_guru || ""),
                dt_waktu_selesai_guru: formatTimeForInput(detail.dt_waktu_selesai_guru || ""),
                dt_kegiatan_guru: detail.dt_kegiatan_guru || "",
                dt_indikator_guru: detail.dt_indikator_guru || "",
                dt_target_guru: detail.dt_target_guru || "",
                dt_kendala_guru: detail.dt_kendala_guru || "",
                dt_solusi_guru: detail.dt_solusi_guru || "",
                dt_ket_guru: detail.dt_ket_guru || "",
            })));

            setLpFetched(true);
        } catch (err) {
            alertError(err.message || "Terjadi kesalahan saat memuat data untuk perbaikan.");
        } finally {
            setIsLoadingRevision(false);
        }
    };

    /* ── Actions ─────────────────────────────────── */

    const handleGetLessonPlan = async () => {
        if (!tanggal) {
            alertError("Silakan pilih tanggal terlebih dahulu.");
            return;
        }
        setIsFetchingLP(true);
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/lesson-plan?tanggal=${tanggal}`, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            });
            const result = await res.json();

            if (!res.ok || !result.status) {
                throw new Error(result.message || "Gagal mengambil lesson plan.");
            }

            const plans = result.data || [];
            if (plans.length === 0) {
                alertError("Tidak ada lesson plan yang berlaku pada tanggal tersebut.");
                setDetailRows([]);
                setLpFetched(false);
                return;
            }

            setDetailRows(plans.map((lp) => emptyDetailFromLP(lp, tanggal)));
            setLpFetched(true);
        } catch (err) {
            alertError(err.message || "Terjadi kesalahan.");
        } finally {
            setIsFetchingLP(false);
        }
    };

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
        const emptyRow = {
            id_lesson_plan: null,
            _lp_label: "(Manual)",
            dt_tgl_jurnal_guru: tanggal || "",
            dt_waktu_mulai_guru: "",
            dt_waktu_selesai_guru: "",
            dt_kegiatan_guru: "",
            dt_indikator_guru: "",
            dt_target_guru: "",
            dt_kendala_guru: "",
            dt_solusi_guru: "",
            dt_ket_guru: "",
        };
        setDetailRows((prev) => [...prev, emptyRow]);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!allEntriesFilled()) {
            alertError("Harap isi semua field wajib (waktu mulai, waktu selesai, kegiatan) pada setiap entri.");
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
            tanggal,
            ketugasan_guru: formData.ketugasan_guru,
            minggu_ke: formData.minggu_ke,
            detailJurnal: detailRows.map(({ _lp_label, ...row }) => ({
                ...row,
                id_lesson_plan: row.id_lesson_plan || null,
            })),
        };

        // Add from_id if this is a revision
        if (fromId) {
            payload.from_id_jurnal_mengajar = fromId;
        }

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/jurnal-guru/create`, {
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

            alertSuccess(fromId ? "Jurnal perbaikan berhasil disimpan." : "Jurnal Mengajar Guru berhasil disimpan.");
            navigate("/sdm/daftar-jurnal-guru");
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
                    onClick={() => navigate("/daftar-jurnal-guru")}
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

                        {/* ── Step 1: Header Info + Tanggal + Get LP Button ── */}
                        <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light d-flex align-items-center gap-2" style={{ fontSize: '16px' }}>
                            <i className="bi bi-journal-text text-primary"></i>
                            Informasi Jurnal
                        </h5>

                        <div className="row g-3 mb-3" style={{ gap: 0 }}>
                            <div className="col-12 col-md-6">
                                <FormInput
                                    label="Ketugasan Guru"
                                    name="ketugasan_guru"
                                    value={formData.ketugasan_guru}
                                    onChange={handleHeaderChange}
                                    placeholder="Contoh: Guru Mapel Matematika"
                                    required
                                    error={validationErrors.ketugasan_guru}
                                />
                            </div>
                            <div className="col-12 col-md-6">
                                <FormInput
                                    label="Minggu Ke"
                                    name="minggu_ke"
                                    value={formData.minggu_ke}
                                    onChange={handleHeaderChange}
                                    placeholder="Contoh: 1"
                                    required
                                    error={validationErrors.minggu_ke}
                                />
                            </div>
                        </div>

                        {/* ── Tanggal + Get LP ── */}
                        <div className="row align-items-end g-3 mb-4" style={{ gap: 0 }}>
                            <div className="col-12 col-md-8">
                                <FormInput
                                    label="Tanggal Jurnal"
                                    type="date"
                                    value={tanggal}
                                    onChange={(e) => {
                                        setTanggal(e.target.value);
                                        // Reset entries when date changes
                                        setDetailRows([]);
                                        setLpFetched(false);
                                    }}
                                    required
                                />
                            </div>
                            <div className="col-12 col-md-4 mb-3">
                                <Button
                                    onClick={handleGetLessonPlan}
                                    disabled={!tanggal || isFetchingLP}
                                    className="w-100 d-flex align-items-center justify-content-center gap-2"
                                >
                                    {isFetchingLP ? (
                                        <>
                                            <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                                            Mengambil...
                                        </>
                                    ) : (
                                        <>
                                            Dapatkan Lesson Plan
                                        </>
                                    )}
                                </Button>
                            </div>
                        </div>

                        {/* ── Step 2: Auto-generated Detail Entries ── */}
                        {lpFetched && detailRows.length > 0 && (
                            <div className="mb-4">
                                <div className="d-flex justify-content-between align-items-center mb-3">
                                    <h5 className="text-dark fw-bold mb-0 d-flex align-items-center gap-2" style={{ fontSize: '15px' }}>
                                        <i className="bi bi-list-task text-primary"></i>
                                        Detail Jurnal Harian
                                        <span className="text-secondary fw-normal small">
                                            ({detailRows.length} lesson plan ditemukan)
                                        </span>
                                    </h5>
                                    <Button
                                        onClick={addDetailRow}
                                        size="sm"
                                        variant="outline"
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
                                                        {row._lp_label}
                                                    </span>
                                                    {filled && (
                                                        <span className="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0.5 text-xs flex-shrink-0">
                                                            Lengkap
                                                        </span>
                                                    )}
                                                </div>
                                                <i className={`bi bi-chevron-down text-secondary transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} style={{ fontSize: '14px' }}></i>
                                            </div>

                                            {/* Accordion Content */}
                                            {isExpanded && (
                                                <div className="p-3 bg-white">
                                                    {/* Lesson Plan (read-only badge) */}
                                                    <div className="mb-3 px-3 py-2 bg-light border border-light-subtle rounded d-flex flex-wrap align-items-center gap-1.5" style={{ fontSize: '13px' }}>
                                                        <span className="text-primary fw-bold">Lesson Plan:</span>
                                                        <span className="text-dark">{row._lp_label}</span>
                                                        <span className="text-secondary small italic ms-auto">(diisi otomatis)</span>
                                                    </div>

                                                    {/* Row 1: Tanggal, Waktu */}
                                                    <div className="row g-3" style={{ gap: 0 }}>
                                                        <div className="col-12 col-md-4">
                                                            <FormInput
                                                                label="Tanggal"
                                                                type="date"
                                                                name="dt_tgl_jurnal_guru"
                                                                value={row.dt_tgl_jurnal_guru}
                                                                onChange={(e) => handleDetailChange(idx, e)}
                                                            />
                                                        </div>
                                                        <div className="col-12 col-md-4">
                                                            <FormInput
                                                                label="Waktu Mulai"
                                                                type="time"
                                                                name="dt_waktu_mulai_guru"
                                                                value={row.dt_waktu_mulai_guru}
                                                                onChange={(e) => handleDetailChange(idx, e)}
                                                                required
                                                                error={!row.dt_waktu_mulai_guru ? "Wajib diisi" : null}
                                                            />
                                                        </div>
                                                        <div className="col-12 col-md-4">
                                                            <FormInput
                                                                label="Waktu Selesai"
                                                                type="time"
                                                                name="dt_waktu_selesai_guru"
                                                                value={row.dt_waktu_selesai_guru}
                                                                onChange={(e) => handleDetailChange(idx, e)}
                                                                required
                                                                error={!row.dt_waktu_selesai_guru ? "Wajib diisi" : null}
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Row 2: Kegiatan, Indikator */}
                                                    <div className="row g-3" style={{ gap: 0 }}>
                                                        <div className="col-12 col-md-6">
                                                            <FormInput
                                                                label="Kegiatan"
                                                                name="dt_kegiatan_guru"
                                                                value={row.dt_kegiatan_guru}
                                                                onChange={(e) => handleDetailChange(idx, e)}
                                                                placeholder="Deskripsi kegiatan mengajar"
                                                                required
                                                                error={!row.dt_kegiatan_guru ? "Wajib diisi" : null}
                                                            />
                                                        </div>
                                                        <div className="col-12 col-md-6">
                                                            <FormInput
                                                                label="Indikator"
                                                                name="dt_indikator_guru"
                                                                value={row.dt_indikator_guru}
                                                                onChange={(e) => handleDetailChange(idx, e)}
                                                                placeholder="Indikator pencapaian siswa"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Row 3: Target, Kendala, Solusi */}
                                                    <div className="row g-3" style={{ gap: 0 }}>
                                                        <div className="col-12 col-md-4">
                                                            <FormInput
                                                                label="Target"
                                                                name="dt_target_guru"
                                                                value={row.dt_target_guru}
                                                                onChange={(e) => handleDetailChange(idx, e)}
                                                                placeholder="Target ketercapaian"
                                                            />
                                                        </div>
                                                        <div className="col-12 col-md-4">
                                                            <FormInput
                                                                label="Kendala"
                                                                name="dt_kendala_guru"
                                                                value={row.dt_kendala_guru}
                                                                onChange={(e) => handleDetailChange(idx, e)}
                                                                placeholder="Kendala / masalah di kelas"
                                                            />
                                                        </div>
                                                        <div className="col-12 col-md-4">
                                                            <FormInput
                                                                label="Solusi"
                                                                name="dt_solusi_guru"
                                                                value={row.dt_solusi_guru}
                                                                onChange={(e) => handleDetailChange(idx, e)}
                                                                placeholder="Solusi penanganan kendala"
                                                            />
                                                        </div>
                                                    </div>

                                                    {/* Row 4: Keterangan */}
                                                    <div className="row g-3" style={{ gap: 0 }}>
                                                        <div className="col-12">
                                                            <FormInput
                                                                label="Keterangan"
                                                                name="dt_ket_guru"
                                                                value={row.dt_ket_guru}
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
                        )}

                        {/* Info state: belum fetch */}
                        {!lpFetched && !isFetchingLP && (
                            <div className="p-4 bg-light border border-light-subtle rounded-3 text-center text-secondary small mb-4">
                                <i className="bi bi-info-circle text-primary fs-5 d-block mb-2"></i>
                                Pilih tanggal dan klik tombol <strong>Dapatkan Lesson Plan</strong> untuk memuat daftar entri jurnal secara otomatis.
                            </div>
                        )}

                        {/* Actions */}
                        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-top border-light pt-3 mt-3">
                            {lpFetched && !allEntriesFilled() && (
                                <span className="text-warning small fw-bold d-flex align-items-center gap-1 mt-2 mt-sm-0">
                                    <i className="bi bi-exclamation-triangle-fill"></i>
                                    Isi semua field wajib (*) untuk dapat menyimpan.
                                </span>
                            )}
                            <div className="d-flex flex-wrap align-items-center justify-content-end gap-2 ms-auto">
                                <Button
                                    variant="outline"
                                    onClick={() => navigate("/daftar-jurnal-guru")}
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
                isVisible={isSubmitting || isFetchingLP}
                text={isSubmitting ? "Menyimpan Jurnal..." : "Mencari Lesson Plan..."}
            /> */}
            
        </div>
    );
}

export default CreateJurnalGuru;
