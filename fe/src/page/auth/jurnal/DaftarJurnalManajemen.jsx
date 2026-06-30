import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { 
    getJurnalManajemen, 
    deleteJurnalManajemen, 
    exportJurnalManajemenPdf,
    getJurnalManajemenById,
    validateJurnalManajemen,
    rejectJurnalManajemen,
    signJurnalManajemen,
    updateJurnalManajemen
} from "../../../api/jurnal-manajemen-api.js";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import ActionMenu from "../../../components/ActionMenu.jsx";
import JurnalManajemenDetailModal from "./components/JurnalManajemenDetailModal.jsx";
import JurnalManajemenValidasiModal from "./components/JurnalManajemenValidasiModal.jsx";
import Swal from "sweetalert2";

// Reusable Premium UI Components
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Button from "../../../components/ui/Button.jsx";
import { ButtonAdd } from "../../../components/ui/Buttons.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function DaftarJurnalManajemen() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    
    const [isExporting, setIsExporting] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const alertSuccess = (message) => {
        Swal.fire({
            icon: "success",
            title: "Berhasil",
            text: message,
            timer: 2000,
            timerProgressBar: true,
            showConfirmButton: false,
        });
    };

    const alertError = (message) => {
        Swal.fire({
            icon: "error",
            title: "Gagal",
            text: message,
        });
    };

    const alertConfirm = async (options = {}) => {
        const result = await Swal.fire({
            title: options.title || "Konfirmasi",
            text: options.message || "Apakah Anda yakin?",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: options.confirmText || "Ya",
            cancelButtonText: options.cancelText || "Batal",
            customClass: {
                confirmButton: `btn ${options.confirmClassName || "btn-primary"}`,
                cancelButton: `btn ${options.cancelClassName || "btn-secondary"}`,
                popup: "swal2-sdm-popup",
            },
            buttonsStyling: false,
            reverseButtons: true,
        });
        return result.isConfirmed;
    };
    const [jurnals, setJurnals] = useState([]);
    
    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [filterStatus, setFilterStatus] = useState("Semua Status");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
    
    // Accordion state in Edit Modal
    const [expandedRows, setExpandedRows] = useState({});

    // Modal state
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showValidationModal, setShowValidationModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedJurnal, setSelectedJurnal] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        ketugasan_manajemen: '',
        minggu_manajemen: '',
        detailJurnal: []
    });

    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some(m => m.nama_menu === menuName);
    };

    const canRead = hasAccess("jurnal_manajemen_read");
    const canCreate = hasAccess("jurnal_manajemen_create");
    const canDelete = hasAccess("jurnal_manajemen_delete");
    const canExport = hasAccess("export_jurnal_manajemen");
    const canUpdate = hasAccess("jurnal_manajemen_update");
    const canValidate = hasAccess("jurnal_manajemen_validate");
    const canReject = hasAccess("jurnal_manajemen_reject");
    const canSign = hasAccess("jurnal_manajemen_sign");

    const formatToYYYYMMDD = (dateString) => {
        if (!dateString) return "";
        if (typeof dateString === "string" && dateString.length >= 10) {
            return dateString.substring(0, 10);
        }
        return "";
    };

    useEffect(() => {
        if (user) fetchJurnals(page, perPage, searchQuery);
    }, [user, page, perPage, filterStatus, searchQuery, searchParams]);

    const fetchJurnals = async (currentPage = page, currentPerPage = perPage, currentFilter = searchQuery) => {
        try {
            setIsLoading(true);
            const token = localStorage.getItem("token");
            const url = new URL(`${API_URL}/jurnal-manajemen`);
            const searchTerm = currentFilter.trim();
            const requestPerPage = searchTerm ? Math.max(currentPerPage, 1000) : currentPerPage;

            url.searchParams.append("page", currentPage);
            url.searchParams.append("per_page", requestPerPage);
            if (searchTerm) url.searchParams.append("filter", searchTerm);
            if (filterStatus && filterStatus !== "Semua Status") url.searchParams.append("status_jurnal_manajemen", filterStatus);

            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            });
            const result = await res.json();

            if (!res.ok || !result.status) throw new Error(result.message || "Gagal mengambil data.");

            const payload = result.data;
            const items = payload.items || [];

            if (searchTerm) {
                const normalizedTerm = searchTerm.toLowerCase();
                const filteredItems = items.filter((item) =>
                    [
                        item.ketugasan_manajemen,
                        item.minggu_manajemen,
                        item.status_jurnal_manajemen,
                        item.tgl_penyerahan_manajemen
                    ].some(value => String(value || "").toLowerCase().includes(normalizedTerm))
                );

                setJurnals(filteredItems);
                setMeta({
                    current_page: 1,
                    last_page: Math.ceil(filteredItems.length / currentPerPage) || 1,
                    per_page: currentPerPage,
                    total: filteredItems.length,
                });
            } else {
                setJurnals(items);
                
                const pagination = payload.pagination || {};
                setMeta({
                    current_page: pagination.currentPage || pagination.current_page || currentPage,
                    per_page: pagination.perPage || pagination.per_page || currentPerPage,
                    last_page: pagination.lastPage || pagination.last_page || 1,
                    total: pagination.total || 0
                });

                // Handle deep linking from search
                const searchId = searchParams.get("search");
                if (searchId && items.length > 0) {
                    const item = items.find(i => String(i.id_jurnal_manajemen) === String(searchId));
                    if (item) {
                        handleShowDetail(item.id_jurnal_manajemen);
                    }
                }
            }
        } catch (error) {
            alertError(error.message || "Gagal memuat data jurnal");
        } finally {
            setIsLoading(false);
        }
    };

    const handleShowDetail = async (id) => {
        setIsLoadingDetail(true);
        try {
            const response = await getJurnalManajemenById(id);
            setSelectedJurnal(response.data);
            setShowDetailModal(true);
        } catch (error) {
            alertError(error.message || "Gagal memuat detail jurnal");
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const handleDeleteJurnal = async (id) => {
        const confirmed = await alertConfirm({
            title: "Hapus Jurnal",
            message: "Apakah Anda yakin ingin menghapus jurnal ini?",
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger"
        });
        if (!confirmed) return;
        try {
            await deleteJurnalManajemen(id);
            alertSuccess("Jurnal berhasil dihapus");
            setShowDetailModal(false);
            setSelectedJurnal(null);
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal menghapus jurnal");
        }
    };

    const handleEditJurnal = async (jurnal) => {
        setIsLoadingDetail(true);
        try {
            const response = await getJurnalManajemenById(jurnal.id_jurnal_manajemen);
            setSelectedJurnal(response.data);
            const mappedDetails = (response.data.detailJurnal || []).map((detail) => ({
                ...detail,
                id_dt_jurnal_manajemen: detail.id_dt_jurnal_manajemen,
                dt_tgl_jurnal_manajemen: formatToYYYYMMDD(detail.dt_tgl_jurnal_manajemen),
            }));

            setFormData({
                ketugasan_manajemen: response.data.ketugasan_manajemen || "",
                minggu_manajemen: response.data.minggu_manajemen || "",
                detailJurnal: mappedDetails
            });

            // Expand all rows by default in edit modal
            const expands = {};
            mappedDetails.forEach((_, i) => { expands[i] = true; });
            setExpandedRows(expands);

            setShowEditModal(true);
        } catch (error) {
            alertError(error.message || "Gagal memuat data jurnal");
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const handlePerbaikiJurnal = async (jurnal) => {
        setIsLoadingDetail(true);
        try {
            const response = await getJurnalManajemenById(jurnal.id_jurnal_manajemen);
            const data = response.data;
            const mappedDetails = (data.detailJurnal || []).map((detail) => ({
                dt_tgl_jurnal_manajemen: formatToYYYYMMDD(detail.dt_tgl_jurnal_manajemen),
                dt_program_manajemen: detail.dt_program_manajemen || "",
                dt_kegiatan_manajemen: detail.dt_kegiatan_manajemen || "",
                dt_indikator_manajemen: detail.dt_indikator_manajemen || "",
                dt_sasaran_manajemen: detail.dt_sasaran_manajemen || "",
                dt_target_manajemen: detail.dt_target_manajemen || "",
                dt_kendala_manajemen: detail.dt_kendala_manajemen || "",
                dt_saran_manajemen: detail.dt_saran_manajemen || "",
                dt_solusi_manajemen: detail.dt_solusi_manajemen || "",
                dt_ket_manajemen: detail.dt_ket_manajemen || "",
            }));

            navigate("/sdm/jurnal-manajemen", {
                state: {
                    prefill: {
                        ketugasan_manajemen: data.ketugasan_manajemen || "",
                        minggu_manajemen: data.minggu_manajemen || "",
                        tgl_penyerahan_manajemen: formatToYYYYMMDD(data.tgl_penyerahan_manajemen),
                        detail_jurnal: mappedDetails,
                    },
                },
            });
        } catch (error) {
            alertError(error.message || "Gagal memuat jurnal untuk perbaikan");
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const handleDetailChange = (index, field, value) => {
        const updated = [...formData.detailJurnal];
        updated[index] = { ...updated[index], [field]: value };
        setFormData({ ...formData, detailJurnal: updated });
    };

    const addDetailRow = () => {
        const newIndex = formData.detailJurnal.length;
        setFormData({
            ...formData,
            detailJurnal: [
                ...formData.detailJurnal,
                {
                    dt_tgl_jurnal_manajemen: '',
                    dt_program_manajemen: '',
                    dt_kegiatan_manajemen: '',
                    dt_indikator_manajemen: '',
                    dt_sasaran_manajemen: '',
                    dt_target_manajemen: '',
                    dt_kendala_manajemen: '',
                    dt_solusi_manajemen: '',
                    dt_saran_manajemen: '',
                    dt_ket_manajemen: ''
                }
            ]
        });
        setExpandedRows(prev => ({ ...prev, [newIndex]: true }));
    };

    const removeDetailRow = (index) => {
        const updated = formData.detailJurnal.filter((_, i) => i !== index);
        setFormData({
            ...formData,
            detailJurnal: updated
        });
        const expands = {};
        updated.forEach((_, i) => { expands[i] = true; });
        setExpandedRows(expands);
    };

    const toggleRow = (index) => {
        setExpandedRows(prev => ({ ...prev, [index]: !prev[index] }));
    };

    const handleUpdateJurnalSubmit = async (e) => {
        e.preventDefault();

        const confirmed = await alertConfirm({
            title: "Simpan Perubahan Jurnal",
            message: "Apakah Anda yakin ingin menyimpan perubahan data jurnal manajemen ini?",
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setIsSubmitting(true);
        try {
            await updateJurnalManajemen(selectedJurnal.id_jurnal_manajemen, {
                ketugasan_manajemen: formData.ketugasan_manajemen,
                minggu_manajemen: formData.minggu_manajemen,
                detailJurnal: formData.detailJurnal
            });
            alertSuccess("Jurnal Manajemen berhasil diperbarui");
            setShowEditModal(false);
            setSelectedJurnal(null);
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal memperbarui jurnal");
        } finally {
            setIsSubmitting(false);
        }
    };

    const openValidasi = (item) => {
        setSelectedJurnal(item);
        setShowValidationModal(true);
    };

    const handleExportPdf = async (id) => {
        Swal.fire({
            title: "Menyiapkan PDF...",
            text: "Mohon tunggu, sedang memproses dokumen.",
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });
        setIsExporting(true);
        try {
            await exportJurnalManajemenPdf(id);
            Swal.fire({
                icon: "success",
                title: "Berhasil",
                text: "PDF Jurnal Manajemen berhasil diunduh.",
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (error) {
            Swal.fire({
                icon: "error",
                title: "Gagal",
                text: error.message || "Gagal mengunduh PDF.",
            });
        } finally {
            setIsExporting(false);
        }
    };

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-slate-50">
                <div className="w-10 h-10 border-4 border-brand-primary-500 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!canRead) {
        return <Navigate to="/dashboard" replace />;
    }

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    };

    const getStatusVariant = (status) => {
        switch (status) {
            case "Menunggu": return "warning";
            case "Sudah Divalidasi": return "success";
            case "Sudah Ditandatangani": return "info";
            case "Ditolak": return "danger";
            default: return "secondary";
        }
    };

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = (item, key) => {
        const valueMap = {
            tgl_penyerahan_manajemen: item.tgl_penyerahan_manajemen,
            minggu_manajemen: item.minggu_manajemen,
            ketugasan_manajemen: item.ketugasan_manajemen,
            status_jurnal_manajemen: item.status_jurnal_manajemen,
        };
        return valueMap[key] ?? "";
    };

    const sortedJurnals = useMemo(() => {
        if (!sortConfig.key) return jurnals;

        return [...jurnals].sort((a, b) => {
            let aValue = getSortValue(a, sortConfig.key);
            let bValue = getSortValue(b, sortConfig.key);

            if (aValue === null || aValue === undefined) aValue = "";
            if (bValue === null || bValue === undefined) bValue = "";

            if (typeof aValue === "string") aValue = aValue.toLowerCase();
            if (typeof bValue === "string") bValue = bValue.toLowerCase();

            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [jurnals, sortConfig]);

    const getDrawerActions = (item) => {
        if (!item) return [];
        const status = item.status_jurnal_manajemen || "Menunggu";
        const isRejected = status === "Ditolak" || status.startsWith("Ditolak#");
        const actions = [];

        if (canExport) actions.push({ label: "Cetak PDF", onClick: () => handleExportPdf(item.id_jurnal_manajemen), className: "btn-secondary" });
        if (canUpdate && status === "Menunggu") actions.push({ label: "Edit", onClick: () => handleEditJurnal(item), className: "btn-secondary" });
        if (canCreate && isRejected) actions.push({ label: "Perbaiki", onClick: () => handlePerbaikiJurnal(item), className: "btn-secondary" });
        if (canDelete && status === "Menunggu") actions.push({ label: "Hapus", onClick: () => handleDeleteJurnal(item.id_jurnal_manajemen), className: "btn-danger" });
        if ((canValidate || canReject) && status === "Menunggu") actions.push({ label: "Validasi / Tolak", onClick: () => openValidasi(item), className: "btn-primary" });
        if (canSign && status === "Sudah Divalidasi") actions.push({ label: "Tanda Tangan", onClick: () => openValidasi(item), className: "btn-primary" });

        return actions;
    };

    const columns = [
        {
            key: "row_number",
            label: "#",
            sortable: false,
            align: "center",
            render: (_, __, idx) => {
                const currentPage = meta?.current_page || page;
                const rowsPerPage = meta?.per_page || perPage;
                return ((currentPage - 1) * rowsPerPage) + idx + 1;
            }
        },
        {
            key: "tgl_penyerahan_manajemen",
            label: "Tgl Penyerahan",
            sortable: true,
            render: (val) => formatDate(val)
        },
        {
            key: "minggu_manajemen",
            label: "Minggu Ke",
            sortable: true,
            render: (val) => <span>{val || "-"}</span>
        },
        {
            key: "ketugasan_manajemen",
            label: "Ketugasan",
            sortable: true,
            render: (val) => <span style={{ fontWeight: 600 }}>{val || "-"}</span>
        },
        {
            key: "status_jurnal_manajemen",
            label: "Status",
            sortable: true,
            render: (val) => (
                <Badge variant={getStatusVariant(val)}>
                    {val}
                </Badge>
            )
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => {
                const status = item.status_jurnal_manajemen || "Menunggu";
                const isRejected = status === "Ditolak" || status.startsWith("Ditolak#");
                
                const actions = [
                    { label: "Detail", onClick: () => handleShowDetail(item.id_jurnal_manajemen), color: "var(--brand-primary-500)" },
                ];

                if (canExport) {
                    actions.push({ label: "Cetak PDF", onClick: () => handleExportPdf(item.id_jurnal_manajemen), color: "var(--brand-primary-500)" });
                }

                if (canUpdate && status === "Menunggu") {
                    actions.push({ label: "Ubah", onClick: () => handleEditJurnal(item), color: "var(--brand-secondary-500)" });
                }

                if (canCreate && isRejected) {
                    actions.push({ label: "Perbaiki", onClick: () => handlePerbaikiJurnal(item), color: "var(--brand-secondary-500)" });
                }

                if (canDelete && status === "Menunggu") {
                    actions.push({ label: "Hapus", onClick: () => handleDeleteJurnal(item.id_jurnal_manajemen), color: "var(--error)" });
                }

                if ((canValidate || canReject) && status === "Menunggu") {
                    actions.push({ label: "Validasi / Tolak", onClick: () => openValidasi(item), color: "var(--success)" });
                }

                if (canSign && status === "Sudah Divalidasi") {
                    actions.push({ label: "Tanda Tangan", onClick: () => openValidasi(item), color: "#1B5E20" });
                }

                return (
                    <div onClick={(e) => e.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            }
        }
    ];

    return (
        <div style={{ padding: "0" }}>
            <DataTable
                columns={columns}
                data={sortedJurnals}
                loading={isLoading}
                emptyText="Tidak ada jurnal manajemen ditemukan."
                title="Daftar Jurnal Manajemen"
                searchActions={
                    <SearchInput
                        placeholder="Cari ketugasan atau minggu..."
                        value={filterInput}
                        onChange={(val) => {
                            setFilterInput(val);
                            if (val === "") {
                                setPage(1);
                                setSearchQuery("");
                            }
                        }}
                        onSearch={() => {
                            setPage(1);
                            setSearchQuery(filterInput);
                        }}
                    />
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {canCreate && (
                            <ButtonAdd
                                label="Tambah Jurnal"
                                onClick={() => navigate("/sdm/jurnal-manajemen")}
                            />
                        )}
                        <FormSelect
                            value={filterStatus}
                            onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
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
                            style={{ width: "160px" }}
                        />
                    </div>
                }
                meta={meta}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => { setPerPage(newSize); setPage(1); }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
                onRowClick={(item) => handleShowDetail(item.id_jurnal_manajemen)}
            />

            {showDetailModal && selectedJurnal && (
                <JurnalManajemenDetailModal
                    data={selectedJurnal}
                    onClose={() => { setShowDetailModal(false); setSelectedJurnal(null); }}
                    actions={getDrawerActions(selectedJurnal)}
                />
            )}

            {showValidationModal && (
                <JurnalManajemenValidasiModal
                    data={selectedJurnal}
                    canValidate={canValidate}
                    canReject={canReject}
                    canSign={canSign}
                    onClose={() => setShowValidationModal(false)}
                    onSuccess={() => {
                        setShowValidationModal(false);
                        setShowDetailModal(false);
                        setSelectedJurnal(null);
                        fetchJurnals();
                    }}
                />
            )}

            {/* EDIT MODAL */}
            {showEditModal && selectedJurnal && (
                <Modal
                    isOpen={showEditModal}
                    onClose={() => { setShowEditModal(false); setSelectedJurnal(null); }}
                    title="Ubah Jurnal Manajemen"
                    subtitle="Perbarui ketugasan, minggu, dan rincian jurnal manajemen"
                    maxWidth="950px"
                    footer={
                        <>
                            <Button variant="outline" onClick={() => { setShowEditModal(false); setSelectedJurnal(null); }}>
                                Batal
                            </Button>
                            <Button type="submit" form="editJurnalForm" disabled={isSubmitting}>
                                {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                            </Button>
                        </>
                    }
                >
                    <form id="editJurnalForm" onSubmit={handleUpdateJurnalSubmit}>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px", marginBottom: "20px" }}>
                            <FormInput 
                                label="Ketugasan"
                                type="text" 
                                value={formData.ketugasan_manajemen} 
                                onChange={(e) => setFormData({ ...formData, ketugasan_manajemen: e.target.value })} 
                                placeholder="Tugas manajemen" 
                                required 
                            />
                            <FormInput 
                                label="Minggu Ke"
                                type="text" 
                                value={formData.minggu_manajemen} 
                                onChange={(e) => setFormData({ ...formData, minggu_manajemen: e.target.value })} 
                                placeholder="Minggu ke-X" 
                                required 
                            />
                        </div>

                        <hr className="my-4" style={{ borderColor: "#E2E8F0" }} />

                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="text-dark fw-bold mb-0" style={{ fontSize: "15px" }}>Detail Kegiatan</h5>
                            <Button type="button" variant="primary" size="sm" onClick={addDetailRow}>
                                + Tambah Baris
                            </Button>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            {formData.detailJurnal.map((detail, index) => {
                                const isExpanded = !!expandedRows[index];

                                return (
                                    <div key={index} style={{ 
                                        border: "1px solid #E2E8F0", 
                                        borderRadius: "8px", 
                                        backgroundColor: "#F8FAFC",
                                        overflow: "hidden"
                                    }}>
                                        {/* Accordion Header */}
                                        <div 
                                            onClick={() => toggleRow(index)}
                                            style={{ 
                                                padding: "12px 16px", 
                                                display: "flex", 
                                                justifyContent: "space-between", 
                                                alignItems: "center", 
                                                cursor: "pointer",
                                                backgroundColor: isExpanded ? "var(--brand-primary-50)" : "#FFFFFF",
                                                borderBottom: isExpanded ? "1px solid #E2E8F0" : "none",
                                                transition: "background-color 0.2s"
                                            }}
                                        >
                                            <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, minWidth: 0 }}>
                                                <span style={{ 
                                                    width: "22px", 
                                                    height: "22px", 
                                                    borderRadius: "50%", 
                                                    backgroundColor: "var(--brand-primary-500)", 
                                                    color: "white", 
                                                    display: "flex", 
                                                    alignItems: "center", 
                                                    justifyContent: "center", 
                                                    fontSize: "11px", 
                                                    fontWeight: 600,
                                                    flexShrink: 0
                                                }}>
                                                    {index + 1}
                                                </span>
                                                <span style={{ fontWeight: 600, color: "var(--text-high-emphasis)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontSize: "13px" }}>
                                                    {detail.dt_kegiatan_manajemen || detail.dt_program_manajemen || "Baris detail baru..."}
                                                </span>
                                            </div>
                                            <div className="d-flex align-items-center gap-2" onClick={e => e.stopPropagation()}>
                                                {formData.detailJurnal.length > 1 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeDetailRow(index)}
                                                        style={{
                                                            backgroundColor: "transparent",
                                                            color: "var(--error)",
                                                            border: "none",
                                                            fontSize: "12px",
                                                            fontWeight: 500,
                                                            cursor: "pointer"
                                                        }}
                                                    >
                                                        Hapus
                                                    </button>
                                                )}
                                                <span style={{ 
                                                    transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)", 
                                                    transition: "transform 0.2s",
                                                    display: "inline-block",
                                                    color: "#64748B",
                                                    fontSize: "12px",
                                                    cursor: "pointer"
                                                }} onClick={() => toggleRow(index)}>
                                                    ▼
                                                </span>
                                            </div>
                                        </div>

                                        {/* Accordion Content */}
                                        {isExpanded && (
                                            <div style={{ padding: "16px" }}>
                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginBottom: "14px" }}>
                                                    <FormInput
                                                        label="Tanggal"
                                                        type="date"
                                                        value={detail.dt_tgl_jurnal_manajemen}
                                                        onChange={(e) => handleDetailChange(index, 'dt_tgl_jurnal_manajemen', e.target.value)}
                                                        required
                                                    />
                                                    <FormInput 
                                                        label="Program"
                                                        type="text" 
                                                        value={detail.dt_program_manajemen} 
                                                        onChange={(e) => handleDetailChange(index, 'dt_program_manajemen', e.target.value)} 
                                                        placeholder="Program" 
                                                        required 
                                                    />
                                                    <FormInput 
                                                        label="Target"
                                                        type="text" 
                                                        value={detail.dt_target_manajemen} 
                                                        onChange={(e) => handleDetailChange(index, 'dt_target_manajemen', e.target.value)} 
                                                        placeholder="Target" 
                                                        required 
                                                    />
                                                </div>
                                                <div style={{ marginBottom: "14px" }}>
                                                    <FormTextarea 
                                                        label="Kegiatan"
                                                        value={detail.dt_kegiatan_manajemen} 
                                                        onChange={(e) => handleDetailChange(index, 'dt_kegiatan_manajemen', e.target.value)} 
                                                        placeholder="Kegiatan" 
                                                        required 
                                                        rows={2}
                                                    />
                                                </div>
                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginBottom: "14px" }}>
                                                    <FormInput 
                                                        label="Sasaran"
                                                        type="text" 
                                                        value={detail.dt_sasaran_manajemen} 
                                                        onChange={(e) => handleDetailChange(index, 'dt_sasaran_manajemen', e.target.value)} 
                                                        placeholder="Sasaran" 
                                                    />
                                                    <FormInput 
                                                        label="Indikator"
                                                        type="text" 
                                                        value={detail.dt_indikator_manajemen} 
                                                        onChange={(e) => handleDetailChange(index, 'dt_indikator_manajemen', e.target.value)} 
                                                        placeholder="Indikator" 
                                                    />
                                                    <FormInput 
                                                        label="Kendala"
                                                        type="text" 
                                                        value={detail.dt_kendala_manajemen} 
                                                        onChange={(e) => handleDetailChange(index, 'dt_kendala_manajemen', e.target.value)} 
                                                        placeholder="Kendala" 
                                                    />
                                                </div>

                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginBottom: "14px" }}>
                                                    <FormTextarea
                                                        label="Solusi"
                                                        value={detail.dt_solusi_manajemen}
                                                        onChange={(e) => handleDetailChange(index, 'dt_solusi_manajemen', e.target.value)}
                                                        placeholder="Solusi"
                                                        rows={2}
                                                    />
                                                    <FormTextarea
                                                        label="Saran"
                                                        value={detail.dt_saran_manajemen}
                                                        onChange={(e) => handleDetailChange(index, 'dt_saran_manajemen', e.target.value)}
                                                        placeholder="Saran tindak lanjut..."
                                                        rows={2}
                                                    />
                                                </div>

                                                <FormInput 
                                                    label="Keterangan"
                                                    type="text" 
                                                    value={detail.dt_ket_manajemen} 
                                                    onChange={(e) => handleDetailChange(index, 'dt_ket_manajemen', e.target.value)} 
                                                    placeholder="Catatan opsional..." 
                                                />
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </form>
                </Modal>
            )}
        </div>
    );
}

export default DaftarJurnalManajemen;
