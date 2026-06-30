import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { 
    exportEvaluasiMandiriPdf, 
    deleteEvaluasiMandiri, 
    getAllEvaluasiMandiri, 
    getEvaluasiMandiriById,
    validateEvaluasiMandiri,
    rejectEvaluasiMandiri,
    signEvaluasiMandiri
} from "../../../api/evaluasi-mandiri-api.js";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { Navigate, useNavigate } from "react-router";
import Swal from "sweetalert2";
import { useAlert } from "../../../hooks/useAlert.js";

// Premium UI Components
import DataTable from "../../../components/ui/DataTable.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import Button from "../../../components/ui/Button.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";

function EvaluasiMandiri() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const { success: alertSuccess, error: alertError, confirm: alertConfirm } = useAlert();

    const [evaluasis, setEvaluasis] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [filterStatus, setFilterStatus] = useState("Semua Status");
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    // Accordion state inside detail modal
    const [expandedEntries, setExpandedEntries] = useState({});

    // Modals & Drawers
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showValidationModal, setShowValidationModal] = useState(false);
    const [selectedEvaluasi, setSelectedEvaluasi] = useState(null);
    const [validationNotes, setValidationNotes] = useState("");

    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some(m => m.nama_menu === menuName);
    };

    const canCreate = hasAccess("evaluasi_mandiri_create");
    const canUpdate = hasAccess("evaluasi_mandiri_update");
    const canDelete = hasAccess("evaluasi_mandiri_delete");
    const canExport = hasAccess("export_evaluasi_mandiri");
    const canValidate = hasAccess("evaluasi_mandiri_validate");
    const canReject = hasAccess("evaluasi_mandiri_reject");
    const canSign = hasAccess("evaluasi_mandiri_sign");

    useEffect(() => {
        if (user) fetchData();
    }, [user]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const res = await getAllEvaluasiMandiri();
            let items = res?.data || [];

            // Format if nested
            if (!Array.isArray(items)) {
                if (Array.isArray(items?.items)) items = items.items;
                else if (Array.isArray(items?.data)) items = items.data;
                else if (Array.isArray(items?.results)) items = items.results;
                else items = [];
            }

            setEvaluasis(items);
            setPage(1);
        } catch (err) {
            console.error(err);
            alertError(err.message || "Gagal memuat data evaluasi.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (item) => {
        const confirmed = await alertConfirm({
            title: "Hapus Evaluasi",
            message: `Apakah Anda yakin ingin menghapus evaluasi tanggal ${formatDate(item.tgl_evaluasi_mandiri)}? Tindakan ini tidak dapat dibatalkan.`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;

        try {
            await deleteEvaluasiMandiri(item.id_tr_evaluasi_mandiri);
            alertSuccess("Evaluasi berhasil dihapus.");
            fetchData();
        } catch (err) {
            alertError(err.message || "Gagal menghapus evaluasi.");
        }
    };

    const handleExportPdf = async (id) => {
        try {
            await exportEvaluasiMandiriPdf(id);
            alertSuccess("PDF berhasil diunduh.");
        } catch (err) {
            alertError(err.message || "Gagal mengunduh PDF.");
        }
    };

    const handleValidateEvaluasi = async () => {
        setIsSubmitting(true);
        try {
            await validateEvaluasiMandiri(selectedEvaluasi.id_tr_evaluasi_mandiri, {
                catatan_validasi: validationNotes
            });
            alertSuccess("Evaluasi Mandiri berhasil divalidasi.");
            setShowValidationModal(false);
            setValidationNotes("");
            setSelectedEvaluasi(null);
            fetchData();
        } catch (error) {
            alertError(error.message || "Gagal memvalidasi evaluasi.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRejectEvaluasi = async () => {
        if (!validationNotes.trim()) {
            alertError("Catatan wajib diisi saat menolak evaluasi mandiri.");
            return;
        }
        setIsSubmitting(true);
        try {
            await rejectEvaluasiMandiri(selectedEvaluasi.id_tr_evaluasi_mandiri, {
                catatan_validasi: validationNotes
            });
            alertSuccess("Evaluasi Mandiri berhasil ditolak.");
            setShowValidationModal(false);
            setValidationNotes("");
            setSelectedEvaluasi(null);
            fetchData();
        } catch (error) {
            alertError(error.message || "Gagal menolak evaluasi.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSignEvaluasi = async (id) => {
        const confirmed = await alertConfirm({
            title: "Tanda Tangan Evaluasi",
            message: "Apakah Anda yakin ingin menandatangani evaluasi mandiri ini?",
            confirmText: "Ya, ttd",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setIsSubmitting(true);
        try {
            await signEvaluasiMandiri(id);
            alertSuccess("Evaluasi Mandiri berhasil ditandatangani.");
            fetchData();
        } catch (error) {
            alertError(error.message || "Gagal menandatangani evaluasi.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const openEdit = async (item) => {
        Swal.fire({
            title: "Memuat Data...",
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });
        try {
            const res = await getEvaluasiMandiriById(item.id_tr_evaluasi_mandiri);
            Swal.close();
            navigate("/sdm/evaluasi-mandiri/create", {
                state: { prefill: res.data, isEdit: true }
            });
        } catch (error) {
            Swal.close();
            alertError("Gagal memuat data evaluasi.");
        }
    };

    const openPerbaiki = async (item) => {
        Swal.fire({
            title: "Memuat Data...",
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });
        try {
            const res = await getEvaluasiMandiriById(item.id_tr_evaluasi_mandiri);
            Swal.close();
            navigate("/sdm/evaluasi-mandiri/create", {
                state: { prefill: res.data, isEdit: false }
            });
        } catch (error) {
            Swal.close();
            alertError("Gagal memuat data evaluasi.");
        }
    };


    const openDetail = async (item) => {
        Swal.fire({
            title: "Memuat Detail...",
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });
        try {
            const res = await getEvaluasiMandiriById(item.id_tr_evaluasi_mandiri);
            setSelectedEvaluasi(res.data);
            setExpandedEntries({});
            setShowDetailModal(true);
            Swal.close();
        } catch(error) {
            Swal.close();
            alertError("Gagal memuat rincian detail evaluasi.");
        }
    };

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    };

    const toggleExpanded = (key) => {
        setExpandedEntries((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const formatNilaiLabel = (nilai) => {
        const score = Number(nilai);
        if (!nilai && nilai !== 0) return "-";
        if (score >= 90) return "BS";
        if (score >= 70) return "B";
        if (score >= 50) return "C";
        return "K";
    };

    const getNilaiVariant = (nilai) => {
        const label = formatNilaiLabel(nilai);
        switch (label) {
            case "BS": return "success";
            case "B": return "info";
            case "C": return "warning";
            case "K": return "danger";
            default: return "secondary";
        }
    };

    const getAverageNilaiLabel = (details) => {
        const items = details || [];
        if (!items.length) return "-";
        const sum = items.reduce((acc, item) => {
            const value = Number(item.nilai_evaluasi_mandiri);
            return acc + (isNaN(value) ? 0 : value);
        }, 0);
        const avg = sum / items.length;
        return formatNilaiLabel(avg);
    };

    // Client-side filtering, sorting, and pagination
    const filteredEvaluasis = useMemo(() => {
        let items = evaluasis;
        if (filterStatus && filterStatus !== "Semua Status") {
            items = items.filter(e => {
                const status = e.status_evaluasi_mandiri || e.status_eval_mandiri || "Menunggu";
                return status === filterStatus;
            });
        }
        if (filterInput.trim()) {
            const term = filterInput.toLowerCase();
            items = items.filter(e => {
                const statusText = (e.status_evaluasi_mandiri || e.status_eval_mandiri || "").toLowerCase();
                const dateText = (e.tgl_evaluasi_mandiri || "").toLowerCase();
                const nipText = (e.nip_karyawan || "").toLowerCase();
                const nameText = (e.nama_karyawan || "").toLowerCase();
                return statusText.includes(term) || dateText.includes(term) || nipText.includes(term) || nameText.includes(term);
            });
        }
        return items;
    }, [evaluasis, filterInput, filterStatus]);

    const getSortValue = (item, key) => {
        if (key === "row_number") return filteredEvaluasis.indexOf(item);
        if (key === "nip_karyawan") return item.nama_karyawan || item.nip_karyawan || "";
        if (key === "tanggal") return new Date(item.tgl_evaluasi_mandiri || 0).getTime();
        if (key === "jumlah") return (item.detail_evaluasi || item.detailEvaluasi || []).length;
        if (key === "status") return item.status_evaluasi_mandiri || item.status_eval_mandiri || "";
        return "";
    };

    const sortedEvaluasis = useMemo(() => {
        if (!sortConfig.key) return filteredEvaluasis;

        return [...filteredEvaluasis].sort((a, b) => {
            let aValue = getSortValue(a, sortConfig.key);
            let bValue = getSortValue(b, sortConfig.key);

            if (typeof aValue === "string") {
                aValue = aValue.toLowerCase();
                bValue = String(bValue).toLowerCase();
            }

            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [filteredEvaluasis, sortConfig]);

    const paginatedEvaluasis = useMemo(() => {
        const startIndex = (page - 1) * perPage;
        return sortedEvaluasis.slice(startIndex, startIndex + perPage);
    }, [sortedEvaluasis, page, perPage]);

    const formattedMeta = useMemo(() => {
        return {
            current_page: page,
            last_page: Math.ceil(sortedEvaluasis.length / perPage) || 1,
            total: sortedEvaluasis.length,
            per_page: perPage
        };
    }, [sortedEvaluasis, page, perPage]);

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const columns = useMemo(() => {
        const cols = [
            {
                key: "row_number",
                label: "#",
                align: "center",
                headerClassName: "text-center",
                className: "text-center",
                sortable: false,
                render: (val, row, index) => {
                    return (page - 1) * perPage + index + 1;
                }
            }
        ];

        // Show Employee column if logged-in user can validate or sign (i.e. Admin/Validator roles)
        if (canValidate || canSign || canReject) {
            cols.push({
                key: "nip_karyawan",
                label: "Karyawan",
                sortable: true,
                render: (val, row) => (
                    <div onClick={() => openDetail(row)} style={{ cursor: "pointer" }}>
                        <small className="">{row.nip_karyawan || "-"}</small>
                    </div>
                )
            });
        }

        cols.push(
            {
                key: "tanggal",
                label: "Tanggal Evaluasi",
                sortable: true,
                render: (val, row) => (
                    <div onClick={() => openDetail(row)} style={{ cursor: "pointer" }} className="fw-semibold">
                        {formatDate(row.tgl_evaluasi_mandiri)}
                    </div>
                )
            },
            {
                key: "jumlah",
                label: "Jumlah Kompetensi",
                sortable: true,
                render: (val, row) => `${(row.detail_evaluasi || row.detailEvaluasi || []).length} kompetensi`
            },
            {
                key: "status",
                label: "Status",
                sortable: true,
                render: (val, row) => {
                    const status = row.status_evaluasi_mandiri || row.status_eval_mandiri || "Menunggu";
                    const variantMap = {
                        "Menunggu": "warning",
                        "Sudah Divalidasi": "success",
                        "Sudah Ditandatangani": "info",
                        "Ditolak": "danger"
                    };
                    const variant = variantMap[status] || "secondary";
                    return (
                        <Badge variant={variant}>
                            {status}
                        </Badge>
                    );
                }
            },
            {
                key: "actions",
                label: "Aksi",
                align: "right",
                headerClassName: "text-end",
                className: "text-end",
                sortable: false,
                render: (val, row) => {
                    const status = row.status_evaluasi_mandiri || row.status_eval_mandiri || "Menunggu";
                    let actions = [
                        { label: "Detail", onClick: () => openDetail(row), color: "var(--brand-primary-500)" },
                    ];

                    if (status === "Menunggu" && canUpdate) {
                        actions.push({ label: "Ubah", onClick: () => openEdit(row), color: "var(--brand-secondary-500)" });
                    }
                    if (status === "Ditolak" && canCreate) {
                        actions.push({ label: "Perbaiki", onClick: () => openPerbaiki(row), color: "var(--brand-secondary-500)" });
                    }
                    if (canDelete && ["Menunggu", "Ditolak"].includes(status)) {
                        actions.push({ label: "Hapus", onClick: () => handleDelete(row), color: "var(--error)" });
                    }
                    if ((canValidate || canReject) && status === "Menunggu") {
                        actions.push({ 
                            label: "Validasi / Tolak", 
                            onClick: () => { 
                                setSelectedEvaluasi(row); 
                                setValidationNotes(""); 
                                setShowValidationModal(true); 
                            }, 
                            color: "var(--success)" 
                        });
                    }
                    if (canSign && status === "Sudah Divalidasi") {
                        actions.push({ 
                            label: "Tandatangan", 
                            onClick: () => handleSignEvaluasi(row.id_tr_evaluasi_mandiri), 
                            color: "#1565C0" 
                        });
                    }
                    if (canExport) {
                        actions.push({ label: "Cetak PDF", onClick: () => handleExportPdf(row.id_tr_evaluasi_mandiri), color: "var(--brand-primary-500)" });
                    }

                    return (
                        <div onClick={(e) => e.stopPropagation()}>
                            <ActionMenu actions={actions} />
                        </div>
                    );
                }
            }
        );

        return cols;
    }, [page, perPage, canCreate, canUpdate, canDelete, canExport, canValidate, canSign, canReject]);

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <div style={{ padding: "0" }}>
            <DataTable
                columns={columns}
                data={paginatedEvaluasis}
                loading={isLoading}
                emptyText="Tidak ada data evaluasi mandiri."
                title="Evaluasi Mandiri Karyawan"
                searchActions={
                    <SearchInput
                        placeholder="Cari evaluasi..."
                        value={filterInput}
                        onChange={(val) => {
                            setFilterInput(val);
                            setPage(1);
                        }}
                    />
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {canCreate && (
                            <Button
                                onClick={() => navigate("/sdm/evaluasi-mandiri/create")}
                                variant="primary"
                                size="sm"
                            >
                                + Tambah Evaluasi
                            </Button>
                        )}
                        <FormSelect
                            value={filterStatus}
                            onChange={(e) => {
                                setFilterStatus(e.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: "Semua Status", label: "Semua Status" },
                                { value: "Menunggu", label: "Menunggu" },
                                { value: "Sudah Divalidasi", label: "Sudah Divalidasi" },
                                { value: "Sudah Ditandatangani", label: "Sudah Ditandatangani" },
                                { value: "Ditolak", label: "Ditolak" }
                            ]}
                            placeholder={null}
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                        />
                    </div>
                }
                meta={formattedMeta}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => {
                    setPerPage(newSize);
                    setPage(1);
                }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            {showDetailModal && selectedEvaluasi && (
                <Modal
                    isOpen={showDetailModal}
                    onClose={() => setShowDetailModal(false)}
                    title="Detail Evaluasi Mandiri Karyawan"
                    size="lg"
                    footer={
                        <div className="d-flex justify-content-end gap-2 w-100">
                            <Button 
                                variant="outline" 
                                onClick={() => setShowDetailModal(false)}
                            >
                                Tutup
                            </Button>
                        </div>
                    }
                >
                    <div className="card border-0 bg-light mb-3" style={{ borderRadius: '8px' }}>
                        <div className="card-body p-3">
                            <div className="row g-3">
                                <div className="col-sm-6 col-md-3">
                                    <span className="text-muted small d-block">Karyawan</span>
                                    <span className="fw-bold d-flex align-items-center gap-1 mt-1 text-dark">
                                        <i className="bi bi-person-fill text-primary"></i>
                                        {selectedEvaluasi.nama_karyawan || user?.nama_karyawan}
                                    </span>
                                </div>
                                <div className="col-sm-6 col-md-3">
                                    <span className="text-muted small d-block">Tanggal Evaluasi</span>
                                    <span className="fw-bold d-flex align-items-center gap-1 mt-1 text-dark">
                                        <i className="bi bi-calendar3 text-primary"></i>
                                        {formatDate(selectedEvaluasi.tgl_evaluasi_mandiri)}
                                    </span>
                                </div>
                                <div className="col-sm-6 col-md-3">
                                    <span className="text-muted small d-block">Status</span>
                                    <span className="d-block mt-1">
                                        <Badge variant={
                                            (selectedEvaluasi.status_evaluasi_mandiri || selectedEvaluasi.status_eval_mandiri) === 'Sudah Divalidasi' ? 'success' :
                                            (selectedEvaluasi.status_evaluasi_mandiri || selectedEvaluasi.status_eval_mandiri) === 'Sudah Ditandatangani' ? 'info' :
                                            (selectedEvaluasi.status_evaluasi_mandiri || selectedEvaluasi.status_eval_mandiri) === 'Ditolak' ? 'danger' : 'warning'
                                        }>
                                            {selectedEvaluasi.status_evaluasi_mandiri || selectedEvaluasi.status_eval_mandiri || "Menunggu"}
                                        </Badge>
                                    </span>
                                </div>
                                <div className="col-sm-6 col-md-3">
                                    <span className="text-muted small d-block">Jumlah Kompetensi</span>
                                    <span className="fw-bold d-flex align-items-center gap-1 mt-1 text-dark">
                                        <i className="bi bi-journal-check text-primary"></i>
                                        {(selectedEvaluasi.detail_evaluasi || selectedEvaluasi.detailEvaluasi || []).length} Kompetensi
                                    </span>
                                </div>
                                <div className="col-sm-6 col-md-3">
                                    <span className="text-muted small d-block">Rata-rata</span>
                                    <Badge variant={getNilaiVariant(getAverageNilaiLabel(selectedEvaluasi.detail_evaluasi || selectedEvaluasi.detailEvaluasi || []))} className="fw-semibold px-3 py-1 mt-1" style={{ fontSize: "11px", borderRadius: "12px" }}>
                                        {getAverageNilaiLabel(selectedEvaluasi.detail_evaluasi || selectedEvaluasi.detailEvaluasi || [])}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                    </div>

                    {selectedEvaluasi.catatan_validasi && (
                        <div className="mb-3 p-3 rounded border bg-warning-subtle text-warning-emphasis border-warning-subtle d-flex gap-2">
                            <i className="bi bi-exclamation-triangle-fill text-warning fs-5 align-self-start"></i>
                            <div>
                                <div className="fw-bold small text-uppercase" style={{ fontSize: "11px", letterSpacing: "0.03em" }}>
                                    {(selectedEvaluasi.status_evaluasi_mandiri || selectedEvaluasi.status_eval_mandiri) === "Ditolak" ? "Alasan Penolakan:" : "Catatan Validasi:"}
                                </div>
                                <div className="fst-italic mt-1">"{selectedEvaluasi.catatan_validasi}"</div>
                            </div>
                        </div>
                    )}

                    <div className="mb-2 fw-bold text-secondary d-flex align-items-center gap-1" style={{ fontSize: "14px" }}>
                        <i className="bi bi-list-check text-primary"></i>
                        Rincian Skor Kompetensi:
                    </div>
                    
                    <div style={{ maxHeight: "450px", overflowY: "auto", paddingRight: "4px" }}>
                        {(selectedEvaluasi.detail_evaluasi || selectedEvaluasi.detailEvaluasi || []).map((ent, idx) => {
                            const isExpanded = !!expandedEntries[idx];
                            const compName = ent.kompetensi?.nama_kompetensi || ent.nama_kompetensi_evaluasi || `Kompetensi ID: ${ent.id_mst_evaluasi_mandiri}`;
                            const compDesc = ent.kompetensi?.deskripsi_kompetensi || "";
                            const hasDetails = !!(
                                ent.catatan_khusus_evaluasi ||
                                ent.rekomendasi_evaluasi ||
                                ent.tindaklanjut_evaluasi ||
                                ent.keterangan_evaluasi
                            );

                            return (
                                <div key={idx} className="border rounded bg-white overflow-hidden mb-3" style={{ boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                                    <div
                                        onClick={() => toggleExpanded(idx)}
                                        className="d-flex justify-content-between align-items-center p-3"
                                        style={{
                                            backgroundColor: isExpanded ? "rgba(38, 95, 156, 0.04)" : "#FAFAFA",
                                            cursor: "pointer",
                                            borderBottom: isExpanded ? "1px solid #E2E8F0" : "none",
                                            transition: "background-color 0.2s"
                                        }}
                                    >
                                        <div className="d-flex align-items-center gap-2 flex-1 min-w-0 me-3">
                                            <span style={{
                                                width: "24px",
                                                height: "24px",
                                                borderRadius: "50%",
                                                backgroundColor: isExpanded ? "var(--brand-primary-500)" : "#E2E8F0",
                                                color: isExpanded ? "white" : "#475569",
                                                display: "flex",
                                                alignItems: "center",
                                                justifyContent: "center",
                                                fontSize: "12px",
                                                fontWeight: 600,
                                                flexShrink: 0
                                            }}>
                                                {idx + 1}
                                            </span>
                                            <span className="fw-semibold text-dark text-truncate" style={{ fontSize: "14px" }} title={compName}>
                                                {compName}
                                            </span>
                                        </div>
                                        <div className="d-flex align-items-center gap-3 flex-shrink-0">
                                            <Badge variant={getNilaiVariant(ent.nilai_evaluasi_mandiri)} className="fw-semibold px-2.5 py-1" style={{ fontSize: "11px", borderRadius: "12px" }}>
                                                {formatNilaiLabel(ent.nilai_evaluasi_mandiri)}
                                            </Badge>
                                            <i className="bi bi-chevron-down text-secondary" style={{
                                                fontSize: "14px",
                                                transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                                                transition: "transform 0.2s",
                                                display: "inline-block"
                                            }}></i>
                                        </div>
                                    </div>

                                    {isExpanded && (
                                        <div className="p-3 bg-white" style={{ fontSize: "13px", borderTop: "1px solid #F1F5F9" }}>
                                            {compDesc && (
                                                <div className="mb-3 p-2.5 bg-light rounded text-secondary border-start border-primary border-3" style={{ fontSize: "12.5px" }}>
                                                    <i className="bi bi-info-circle-fill me-1 text-primary"></i>
                                                    {compDesc}
                                                </div>
                                            )}

                                            {hasDetails ? (
                                                <div className="row g-3">
                                                    {ent.catatan_khusus_evaluasi && (
                                                        <div className="col-12 border-bottom pb-2">
                                                            <div className="text-muted small fw-bold mb-1">Catatan Khusus:</div>
                                                            <div className="text-dark">{ent.catatan_khusus_evaluasi}</div>
                                                        </div>
                                                    )}
                                                    {ent.rekomendasi_evaluasi && (
                                                        <div className="col-md-6 col-12">
                                                            <div className="text-muted small fw-bold mb-1">Rekomendasi:</div>
                                                            <div className="text-dark">{ent.rekomendasi_evaluasi}</div>
                                                        </div>
                                                    )}
                                                    {ent.tindaklanjut_evaluasi && (
                                                        <div className="col-md-6 col-12">
                                                            <div className="text-muted small fw-bold mb-1">Tindak Lanjut:</div>
                                                            <div className="text-dark">{ent.tindaklanjut_evaluasi}</div>
                                                        </div>
                                                    )}
                                                    {ent.keterangan_evaluasi && (
                                                        <div className="col-12 pt-2 border-top">
                                                            <span className="text-muted small fw-bold">Keterangan:</span> <span className="text-dark">{ent.keterangan_evaluasi}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            ) : (
                                                <div className="text-muted text-center py-3 fst-italic">
                                                    <i className="bi bi-journal-x me-1 fs-5 d-block mb-1"></i>
                                                    Tidak ada catatan atau rekomendasi tambahan untuk kompetensi ini.
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </Modal>
            )}

            {showValidationModal && selectedEvaluasi && (
                <Modal
                    isOpen={showValidationModal}
                    onClose={() => {
                        setShowValidationModal(false);
                        setSelectedEvaluasi(null);
                    }}
                    title="Validasi Evaluasi Mandiri Karyawan"
                    footer={
                        <div className="d-flex justify-content-end gap-2 w-100">
                            <Button 
                                variant="outline" 
                                onClick={() => {
                                    setShowValidationModal(false);
                                    setSelectedEvaluasi(null);
                                }}
                            >
                                Batal
                            </Button>
                            {canReject && (
                                <Button
                                    variant="danger"
                                    disabled={isSubmitting}
                                    onClick={handleRejectEvaluasi}
                                >
                                    Tolak
                                </Button>
                            )}
                            {canValidate && (
                                <Button
                                    variant="primary"
                                    disabled={isSubmitting}
                                    onClick={handleValidateEvaluasi}
                                >
                                    Validasi
                                </Button>
                            )}
                        </div>
                    }
                >
                    <div className="bg-light p-3 rounded border mb-3">
                        <table className="table table-sm table-borderless mb-0" style={{ fontSize: "14px" }}>
                            <tbody>
                                <tr>
                                    <td className="text-muted" style={{ width: "130px" }}>Karyawan</td>
                                    <td className="fw-semibold">: {selectedEvaluasi.nama_karyawan || "-"} ({selectedEvaluasi.nip_karyawan})</td>
                                </tr>
                                <tr>
                                    <td className="text-muted">Tgl Evaluasi</td>
                                    <td className="fw-semibold">: {formatDate(selectedEvaluasi.tgl_evaluasi_mandiri)}</td>
                                </tr>
                                <tr>
                                    <td className="text-muted">Jumlah Kompetensi</td>
                                    <td className="fw-semibold">: {(selectedEvaluasi.detail_evaluasi || selectedEvaluasi.detailEvaluasi || []).length} Kompetensi</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <FormTextarea
                        label="Catatan Validasi"
                        helperText="Wajib diisi apabila Anda menolak evaluasi mandiri ini."
                        value={validationNotes}
                        onChange={(e) => setValidationNotes(e.target.value)}
                        placeholder="Tuliskan catatan validasi/penolakan..."
                        rows={4}
                    />
                </Modal>
            )}
        </div>
    );
}

export default EvaluasiMandiri;
