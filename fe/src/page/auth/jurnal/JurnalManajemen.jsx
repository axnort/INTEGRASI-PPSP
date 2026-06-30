import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { getJurnalManajemen, createJurnalManajemen, updateJurnalManajemen, deleteJurnalManajemen, exportJurnalManajemenPdf, getJurnalManajemenById, validateJurnalManajemen, rejectJurnalManajemen, signJurnalManajemen } from "../../../api/jurnal-manajemen-api.js";
import { Navigate, useLocation, useNavigate } from "react-router";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { getStatusBadgeStyle } from "../../../helper/status-badge.js";
import { useAlert } from "../../../hooks/useAlert.js";
import { Card, CardBody } from "../../../components/ui/Card.jsx";
import Button from "../../../components/ui/Button.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";

function JurnalManajemen() {
    const { user, loading } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const { success: alertSuccess, error: alertError, confirm: alertConfirm } = useAlert();
    const [expandedRows, setExpandedRows] = useState({ 0: true });
    const [jurnals, setJurnals] = useState([]);

    // Modal & Detail state
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showValidationModal, setShowValidationModal] = useState(false);
    const [showRejectModal, setShowRejectModal] = useState(false);
    const [showSignModal, setShowSignModal] = useState(false);
    const [selectedJurnal, setSelectedJurnal] = useState(null);
    const [isLoadingDetail, setIsLoadingDetail] = useState(false);
    const [openMenuId, setOpenMenuId] = useState(null);
    const [validationNotes, setValidationNotes] = useState("");

    // Form State for detail jurnal
    const [formData, setFormData] = useState({
        ketugasan_manajemen: "",
        minggu_manajemen: "",
        detailJurnal: [
            {
                dt_tgl_jurnal_manajemen: "",
                dt_program_manajemen: "",
                dt_kegiatan_manajemen: "",
                dt_indikator_manajemen: "",
                dt_sasaran_manajemen: "",
                dt_target_manajemen: "",
                dt_kendala_manajemen: "",
                dt_saran_manajemen: "",
                dt_solusi_manajemen: "",
                dt_ket_manajemen: ""
            }
        ]
    });

    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some(m => m.nama_menu === menuName);
    };

    const canCreate = hasAccess("jurnal_manajemen_create");
    const canUpdate = hasAccess("jurnal_manajemen_update");
    const canDelete = hasAccess("jurnal_manajemen_delete");
    const canExport = hasAccess("export_jurnal_manajemen");
    const canValidate = hasAccess("jurnal_manajemen_validate");
    const canReject = hasAccess("jurnal_manajemen_reject");
    const canSign = hasAccess("jurnal_manajemen_sign");

    // Load jurnal data
    useEffect(() => {
        if (!user) return;
        fetchJurnals();
    }, [user]);

    // Prefill form from "Perbaiki" action
    useEffect(() => {
        if (location.state?.prefill) {
            const prefill = location.state.prefill;
            setFormData({
                ketugasan_manajemen: prefill.ketugasan_manajemen || "",
                minggu_manajemen: prefill.minggu_manajemen || "",
                detailJurnal: prefill.detail_jurnal && prefill.detail_jurnal.length > 0
                    ? prefill.detail_jurnal.map(d => ({
                        dt_tgl_jurnal_manajemen: d.dt_tgl_jurnal_manajemen || "",
                        dt_program_manajemen: d.dt_program_manajemen || "",
                        dt_kegiatan_manajemen: d.dt_kegiatan_manajemen || "",
                        dt_indikator_manajemen: d.dt_indikator_manajemen || "",
                        dt_sasaran_manajemen: d.dt_sasaran_manajemen || "",
                        dt_target_manajemen: d.dt_target_manajemen || "",
                        dt_kendala_manajemen: d.dt_kendala_manajemen || "",
                        dt_saran_manajemen: d.dt_saran_manajemen || "",
                        dt_solusi_manajemen: d.dt_solusi_manajemen || "",
                        dt_ket_manajemen: d.dt_ket_manajemen || ""
                    }))
                    : [{
                        dt_tgl_jurnal_manajemen: "",
                        dt_program_manajemen: "",
                        dt_kegiatan_manajemen: "",
                        dt_indikator_manajemen: "",
                        dt_sasaran_manajemen: "",
                        dt_target_manajemen: "",
                        dt_kendala_manajemen: "",
                        dt_saran_manajemen: "",
                        dt_solusi_manajemen: "",
                        dt_ket_manajemen: ""
                    }]
            });
            // Clear the state so refreshing won't re-prefill
            window.history.replaceState({}, document.title);
        }
    }, [location.state]);

    // Close menu when clicking outside
    useEffect(() => {
        const handleClickOutside = (e) => {
            if (!e.target.closest('[data-menu-button]')) {
                setOpenMenuId(null);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);

    const fetchJurnals = async () => {
        try {
            setIsLoading(true);
            const response = await getJurnalManajemen(1, 100);
            setJurnals(response.data.items || []);
        } catch (error) {
            alertError(error.message || "Gagal memuat data jurnal");
        } finally {
            setIsLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData({ ...formData, [name]: value });
    };

    const handleDetailChange = (index, field, value) => {
        const newDetails = [...formData.detailJurnal];
        newDetails[index] = { ...newDetails[index], [field]: value };
        setFormData({ ...formData, detailJurnal: newDetails });
    };

    const addDetailRow = () => {
        const newIndex = formData.detailJurnal.length;
        setFormData({
            ...formData,
            detailJurnal: [
                ...formData.detailJurnal,
                {
                    dt_tgl_jurnal_manajemen: "",
                    dt_program_manajemen: "",
                    dt_kegiatan_manajemen: "",
                    dt_indikator_manajemen: "",
                    dt_sasaran_manajemen: "",
                    dt_target_manajemen: "",
                    dt_kendala_manajemen: "",
                    dt_saran_manajemen: "",
                    dt_solusi_manajemen: "",
                    dt_ket_manajemen: ""
                }
            ]
        });
        setExpandedRows(prev => ({ ...prev, [newIndex]: true }));
    };

    const removeDetailRow = (index) => {
        const newDetails = formData.detailJurnal.filter((_, i) => i !== index);
        setFormData({ ...formData, detailJurnal: newDetails });
        
        // Adjust expanded states
        const newExpanded = {};
        newDetails.forEach((_, i) => {
            newExpanded[i] = true; // or keep previous state if possible, but resetting to true is safer
        });
        setExpandedRows(newExpanded);
    };

    const toggleRow = (index) => {
        setExpandedRows(prev => ({
            ...prev,
            [index]: !prev[index]
        }));
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();

        if (formData.detailJurnal.length === 0) {
            alertError("Minimal harus ada 1 detail jurnal");
            return;
        }

        const isConfirmed = await alertConfirm({
            title: "Simpan Jurnal Manajemen",
            message: "Apakah Anda yakin data jurnal manajemen yang diisi sudah benar dan ingin menyimpannya?",
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!isConfirmed) return;

        setIsSubmitting(true);

        try {
            const payload = {
                ketugasan_manajemen: formData.ketugasan_manajemen,
                minggu_manajemen: formData.minggu_manajemen,
                detailJurnal: formData.detailJurnal
            };

            await createJurnalManajemen(payload);

            alertSuccess("Jurnal Manajemen berhasil disimpan!");

            // Reset form
            setFormData({
                ketugasan_manajemen: "",
                minggu_manajemen: "",
                detailJurnal: [
                    {
                        dt_tgl_jurnal_manajemen: "",
                        dt_program_manajemen: "",
                        dt_kegiatan_manajemen: "",
                        dt_indikator_manajemen: "",
                        dt_sasaran_manajemen: "",
                        dt_target_manajemen: "",
                        dt_kendala_manajemen: "",
                        dt_saran_manajemen: "",
                        dt_solusi_manajemen: "",
                        dt_ket_manajemen: ""
                    }
                ]
            });

            // Refresh jurnal list
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal menyimpan jurnal manajemen");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleExportPdf = async (id) => {
        setIsExporting(true);
        try {
            await exportJurnalManajemenPdf(id);
            alertSuccess(`PDF Jurnal Manajemen (ID: ${id}) berhasil diunduh.`);
        } catch (error) {
            alertError(error.message || "Gagal mengunduh PDF.");
        } finally {
            setIsExporting(false);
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
            alertSuccess("Jurnal Manajemen berhasil dihapus");
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal menghapus jurnal");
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

    const handleEditJurnal = async (jurnal) => {
        setIsLoadingDetail(true);
        try {
            const response = await getJurnalManajemenById(jurnal.id_jurnal_manajemen);
            setSelectedJurnal(response.data);
            setFormData({
                ketugasan_manajemen: response.data.ketugasan_manajemen || "",
                minggu_manajemen: response.data.minggu_manajemen || "",
                detailJurnal: response.data.detailJurnal && response.data.detailJurnal.length > 0 ? response.data.detailJurnal.map(d => ({
                    id_dt_jurnal_manajemen: d.id_dt_jurnal_manajemen,
                    dt_tgl_jurnal_manajemen: d.dt_tgl_jurnal_manajemen ? d.dt_tgl_jurnal_manajemen.substring(0, 10) : "",
                    dt_program_manajemen: d.dt_program_manajemen || "",
                    dt_kegiatan_manajemen: d.dt_kegiatan_manajemen || "",
                    dt_indikator_manajemen: d.dt_indikator_manajemen || "",
                    dt_sasaran_manajemen: d.dt_sasaran_manajemen || "",
                    dt_target_manajemen: d.dt_target_manajemen || "",
                    dt_kendala_manajemen: d.dt_kendala_manajemen || "",
                    dt_saran_manajemen: d.dt_saran_manajemen || "",
                    dt_solusi_manajemen: d.dt_solusi_manajemen || "",
                    dt_ket_manajemen: d.dt_ket_manajemen || ""
                })) : [
                    {
                        dt_tgl_jurnal_manajemen: "",
                        dt_program_manajemen: "",
                        dt_kegiatan_manajemen: "",
                        dt_indikator_manajemen: "",
                        dt_sasaran_manajemen: "",
                        dt_target_manajemen: "",
                        dt_kendala_manajemen: "",
                        dt_saran_manajemen: "",
                        dt_solusi_manajemen: "",
                        dt_ket_manajemen: ""
                    }
                ]
            });
            setShowDetailModal(false);
            setShowEditModal(true);
        } catch (error) {
            alertError(error.message || "Gagal memuat jurnal untuk diedit");
        } finally {
            setIsLoadingDetail(false);
        }
    };

    const handleUpdateJurnal = async (e) => {
        e.preventDefault();

        if (formData.detailJurnal.length === 0) {
            alertError("Minimal harus ada 1 detail jurnal");
            return;
        }

        const isConfirmed = await alertConfirm({
            title: "Simpan Perubahan Jurnal",
            message: "Apakah Anda yakin ingin menyimpan perubahan jurnal manajemen ini?",
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!isConfirmed) return;

        setIsSubmitting(true);

        try {
            const payload = {
                ketugasan_manajemen: formData.ketugasan_manajemen,
                minggu_manajemen: formData.minggu_manajemen,
                detailJurnal: formData.detailJurnal
            };

            await updateJurnalManajemen(selectedJurnal.id_jurnal_manajemen, payload);

            alertSuccess("Jurnal Manajemen berhasil diperbarui!");

            setShowEditModal(false);
            setSelectedJurnal(null);
            // Reset form
            setFormData({
                ketugasan_manajemen: "",
                minggu_manajemen: "",
                detailJurnal: [
                    {
                        dt_tgl_jurnal_manajemen: "",
                        dt_program_manajemen: "",
                        dt_kegiatan_manajemen: "",
                        dt_indikator_manajemen: "",
                        dt_sasaran_manajemen: "",
                        dt_target_manajemen: "",
                        dt_kendala_manajemen: "",
                        dt_saran_manajemen: "",
                        dt_solusi_manajemen: "",
                        dt_ket_manajemen: ""
                    }
                ]
            });

            // Refresh jurnal list
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal memperbarui jurnal manajemen");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleValidateJurnal = async (e) => {
        e.preventDefault();

        setIsSubmitting(true);

        try {
            const payload = {
                catatan_validasi: validationNotes
            };

            await validateJurnalManajemen(selectedJurnal.id_jurnal_manajemen, payload);

            // Refresh data terbaru dari server
            const updatedJurnal = await getJurnalManajemenById(selectedJurnal.id_jurnal_manajemen);
            setSelectedJurnal(updatedJurnal.data);

            alertSuccess("Jurnal Manajemen berhasil divalidasi!");

            setShowValidationModal(false);
            setValidationNotes("");
            // Refresh jurnal list
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal memvalidasi jurnal");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleRejectJurnal = async (e) => {
        e.preventDefault();

        if (!validationNotes.trim()) {
            alertError("Alasan penolakan tidak boleh kosong");
            return;
        }

        setIsSubmitting(true);

        try {
            const payload = {
                catatan_validasi: validationNotes
            };

            await rejectJurnalManajemen(selectedJurnal.id_jurnal_manajemen, payload);

            // Refresh data terbaru dari server
            const updatedJurnal = await getJurnalManajemenById(selectedJurnal.id_jurnal_manajemen);
            setSelectedJurnal(updatedJurnal.data);

            alertSuccess("Jurnal Manajemen berhasil ditolak!");

            setShowRejectModal(false);
            setValidationNotes("");
            // Refresh jurnal list
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal menolak jurnal");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleSignJurnal = async () => {
        const confirmed = await alertConfirm({
            title: "Tanda Tangan Jurnal",
            message: "Apakah Anda yakin ingin menandatangani jurnal ini?",
            confirmText: "Ya, ttd",
            confirmClassName: "btn-primary"
        });
        if (!confirmed) return;

        setIsSubmitting(true);
        try {
            await signJurnalManajemen(selectedJurnal.id_jurnal_manajemen);

            // Refresh data terbaru dari server
            const updatedJurnal = await getJurnalManajemenById(selectedJurnal.id_jurnal_manajemen);
            setSelectedJurnal(updatedJurnal.data);

            alertSuccess("Jurnal Manajemen berhasil ditandatangani!");

            setShowSignModal(false);
            // Refresh jurnal list
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal menandatangani jurnal");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <div style={{ padding: "0" }}>
            {/* <div className="flexbar">
                <h2 style={{ margin: 0 }}>Jurnal Manajemen</h2>
            </div>

            <p className="text-body-regular text-low-em" style={{ marginBottom: "var(--space-4)" }}>
                Isi rincian aktivitas manajemen berdasarkan indikator dan sasaran.
            </p> */}

            <div className="flexbar" style={{ marginBottom: "var(--space-3)" }}>
                <button
                    type="button"
                    onClick={() => navigate("/sdm/daftar-jurnal-manajemen")}
                    className="btn-secondary"
                    style={{ padding: "8px 16px", backgroundColor: "transparent", color: "var(--text-high-emphasis)", border: "1px solid #ccc" }}
                >
                    &larr; Kembali
                </button>
            </div>

            {canCreate && (
                <Card className="shadow-sm border-0 mb-4" style={{ borderRadius: '8px' }}>
                    <CardBody className="p-4 bg-white">
                        <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light d-flex align-items-center gap-2" style={{ fontSize: '16px' }}>
                            <i className="bi bi-journal-text text-primary"></i>
                            Informasi Jurnal Manajemen
                        </h5>

                        <form onSubmit={handleFormSubmit}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px", marginBottom: "24px" }}>
                                <FormInput
                                    label="Ketugasan Manajemen"
                                    name="ketugasan_manajemen"
                                    value={formData.ketugasan_manajemen}
                                    onChange={handleChange}
                                    placeholder="Contoh: Koordinator Kurikulum"
                                    required
                                />
                                <FormInput
                                    label="Minggu Ke"
                                    name="minggu_manajemen"
                                    value={formData.minggu_manajemen}
                                    onChange={handleChange}
                                    placeholder="Contoh: 1"
                                    required
                                />
                            </div>

                        <div style={{ marginBottom: "var(--space-4)" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "var(--space-3)" }}>
                                <h4 style={{ margin: 0 }}>
                                    Detail Jurnal Harian{" "}
                                    <span style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        backgroundColor: "var(--brand-primary-50)",
                                        color: "var(--brand-primary-500)",
                                        borderRadius: "var(--radius-small)",
                                        fontSize: "12px",
                                        fontWeight: 600,
                                        padding: "2px 8px",
                                        marginLeft: "8px"
                                    }}>
                                        {formData.detailJurnal.length} entri
                                    </span>
                                </h4>
                                <button
                                    type="button"
                                    onClick={addDetailRow}
                                    style={{ backgroundColor: "var(--brand-primary-500)", color: "white", border: "none", padding: "6px 12px", borderRadius: "var(--radius-small)", cursor: "pointer", fontWeight: 500, fontSize: "13px" }}
                                >
                                    + Tambah Baris
                                </button>
                            </div>

                            {formData.detailJurnal.map((detail, index) => (
                                <div key={index} style={{
                                    backgroundColor: "#FAFAFA",
                                    border: "1px solid #E0E0E0",
                                    borderRadius: "var(--radius-medium)",
                                    marginBottom: "var(--space-3)",
                                    overflow: "hidden",
                                    boxShadow: "var(--elevation-1)"
                                }}>
                                    {/* Accordion Header */}
                                    <div 
                                        onClick={() => toggleRow(index)}
                                        style={{ 
                                            padding: "var(--space-3)", 
                                            display: "flex", 
                                            justifyContent: "space-between", 
                                            alignItems: "center", 
                                            cursor: "pointer",
                                            backgroundColor: expandedRows[index] ? "var(--brand-primary-50)" : "#FFFFFF",
                                            borderBottom: expandedRows[index] ? "1px solid #E0E0E0" : "none",
                                            transition: "background-color 0.2s"
                                        }}
                                    >
                                        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", flex: 1, overflow: "hidden" }}>
                                            <span style={{ 
                                                width: "24px", 
                                                height: "24px", 
                                                borderRadius: "50%", 
                                                backgroundColor: "var(--brand-primary-500)", 
                                                color: "white", 
                                                display: "flex", 
                                                alignItems: "center", 
                                                justifyContent: "center", 
                                                fontSize: "12px", 
                                                fontWeight: 600,
                                                flexShrink: 0
                                            }}>
                                                {index + 1}
                                            </span>
                                            <span className="text-body-regular" style={{ fontWeight: 600, color: "var(--text-high-emphasis)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                {detail.dt_kegiatan_manajemen || detail.dt_program_manajemen || "Entri Baru..."}
                                            </span>
                                        </div>
                                        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                                            {formData.detailJurnal.length > 1 && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        removeDetailRow(index);
                                                    }}
                                                    style={{
                                                        backgroundColor: "transparent",
                                                        color: "var(--error)",
                                                        border: "none",
                                                        padding: "4px 8px",
                                                        cursor: "pointer",
                                                        fontSize: "12px",
                                                        fontWeight: 500
                                                    }}
                                                >
                                                    Hapus
                                                </button>
                                            )}
                                            <span style={{ 
                                                transform: expandedRows[index] ? "rotate(0deg)" : "rotate(180deg)", 
                                                transition: "transform 0.2s",
                                                display: "inline-block",
                                                color: "var(--text-low-emphasis)",
                                                fontSize: "12px"
                                            }}>
                                                ▲
                                            </span>
                                        </div>
                                    </div>

                                    {/* Accordion Content */}
                                    {expandedRows[index] && (
                                        <div style={{ padding: "var(--space-3)" }}>
                                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                                <FormInput
                                                    label="Tanggal Jurnal"
                                                    type="date"
                                                    value={detail.dt_tgl_jurnal_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_tgl_jurnal_manajemen', e.target.value)}
                                                    required
                                                />
                                                <FormInput
                                                    label="Program"
                                                    value={detail.dt_program_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_program_manajemen', e.target.value)}
                                                    placeholder="Nama program"
                                                    required
                                                />
                                            </div>

                                            <div style={{ marginBottom: "16px" }}>
                                                <FormTextarea
                                                    label="Kegiatan"
                                                    value={detail.dt_kegiatan_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_kegiatan_manajemen', e.target.value)}
                                                    rows={2}
                                                    required
                                                    placeholder="Deskripsikan kegiatan..."
                                                />
                                            </div>

                                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                                <FormInput
                                                    label="Indikator"
                                                    value={detail.dt_indikator_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_indikator_manajemen', e.target.value)}
                                                    placeholder="Indikator pencapaian"
                                                />
                                                <FormInput
                                                    label="Sasaran"
                                                    value={detail.dt_sasaran_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_sasaran_manajemen', e.target.value)}
                                                    placeholder="Sasaran"
                                                />
                                                <FormInput
                                                    label="Target"
                                                    value={detail.dt_target_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_target_manajemen', e.target.value)}
                                                    placeholder="Target"
                                                />
                                            </div>

                                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                                <FormTextarea
                                                    label="Kendala"
                                                    value={detail.dt_kendala_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_kendala_manajemen', e.target.value)}
                                                    rows={2}
                                                    placeholder="Kendala lapangan..."
                                                />
                                                <FormTextarea
                                                    label="Solusi"
                                                    value={detail.dt_solusi_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_solusi_manajemen', e.target.value)}
                                                    rows={2}
                                                    placeholder="Solusi..."
                                                />
                                                <FormTextarea
                                                    label="Saran"
                                                    value={detail.dt_saran_manajemen}
                                                    onChange={(e) => handleDetailChange(index, 'dt_saran_manajemen', e.target.value)}
                                                    rows={2}
                                                    placeholder="Saran tindak lanjut..."
                                                />
                                            </div>

                                            <FormInput
                                                label="Keterangan"
                                                value={detail.dt_ket_manajemen}
                                                onChange={(e) => handleDetailChange(index, 'dt_ket_manajemen', e.target.value)}
                                                placeholder="Catatan opsional..."
                                            />
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>

                        <div style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "var(--space-3)", borderTop: "1px solid #E0E0E0", paddingTop: "var(--space-3)" }}>
                            <Button
                                type="button"
                                onClick={() => navigate("/sdm/daftar-jurnal-manajemen")}
                                variant="outline"
                            >
                                Batal
                            </Button>
                            <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ boxShadow: "none", minWidth: "150px" }}>
                                {isSubmitting ? "Menyimpan..." : "Simpan Jurnal"}
                            </button>
                            {isSubmitting && (
                                <span className="text-body-small" style={{ color: "var(--error)" }}>
                                    Isi semua field wajib (*) untuk dapat menyimpan
                                </span>
                            )}
                        </div>
                    </form>
                </CardBody>
            </Card>
            )}

            {/* DETAIL MODAL */}
            {showDetailModal && selectedJurnal && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
                    <div style={{ backgroundColor: "white", borderRadius: "12px", padding: "24px", maxWidth: "900px", width: "95%", maxHeight: "90vh", overflowY: "auto", boxShadow: "0 10px 25px rgba(0,0,0,0.2)" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px", borderBottom: "1px solid #EEE", paddingBottom: "10px" }}>
                            <h3 style={{ margin: 0, fontSize: "20px", fontWeight: 700 }}>Detail Jurnal Manajemen</h3>
                            <button onClick={() => setShowDetailModal(false)} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer", color: "#666" }}>&times;</button>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "20px", marginBottom: "20px" }}>
                            <div>
                                <p style={{ fontSize: "14px", color: "#666", margin: "0 0 4px 0" }}>Minggu</p>
                                <p style={{ fontWeight: 600, margin: 0 }}>{selectedJurnal.minggu_manajemen}</p>
                            </div>
                            <div>
                                <p style={{ fontSize: "14px", color: "#666", margin: "0 0 4px 0" }}>Status</p>
                                <p style={{ fontWeight: 600, margin: 0 }}>{selectedJurnal.status_jurnal_manajemen}</p>
                            </div>
                            <div style={{ gridColumn: "span 2" }}>
                                <p style={{ fontSize: "14px", color: "#666", margin: "0 0 4px 0" }}>Ketugasan</p>
                                <p style={{ fontWeight: 600, margin: 0 }}>{selectedJurnal.ketugasan_manajemen}</p>
                            </div>
                        </div>

                        <h4 style={{ borderTop: "1px solid #EEE", paddingTop: "15px", marginTop: "15px" }}>Rincian Aktivitas</h4>
                        <div className="table-responsive" style={{ border: "1px solid #E0E0E0", borderRadius: "8px" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                                <thead style={{ backgroundColor: "#F9FAFB" }}>
                                    <tr>
                                        <th style={{ padding: "10px", borderBottom: "1px solid #EEE" }}>Tanggal</th>
                                        <th style={{ padding: "10px", borderBottom: "1px solid #EEE" }}>Program/Kegiatan</th>
                                        <th style={{ padding: "10px", borderBottom: "1px solid #EEE" }}>Sasaran/Target</th>
                                        <th style={{ padding: "10px", borderBottom: "1px solid #EEE" }}>Kendala/Solusi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedJurnal.detailJurnal && selectedJurnal.detailJurnal.map((d, i) => (
                                        <tr key={i} style={{ borderBottom: "1px solid #EEE" }}>
                                            <td style={{ padding: "10px", verticalAlign: "top" }}>{d.dt_tgl_jurnal_manajemen}</td>
                                            <td style={{ padding: "10px", verticalAlign: "top" }}>
                                                <strong>{d.dt_program_manajemen}</strong><br />
                                                {d.dt_kegiatan_manajemen}
                                            </td>
                                            <td style={{ padding: "10px", verticalAlign: "top" }}>
                                                {d.dt_sasaran_manajemen} / {d.dt_target_manajemen}<br />
                                                <small>Indikator: {d.dt_indikator_manajemen}</small>
                                            </td>
                                            <td style={{ padding: "10px", verticalAlign: "top" }}>
                                                <span style={{ color: "var(--error)" }}>K: {d.dt_kendala_manajemen}</span><br />
                                                <span style={{ color: "var(--success)" }}>S: {d.dt_solusi_manajemen}</span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {/* EDIT MODAL - Using same form as Create but with Update handler */}
            {showEditModal && selectedJurnal && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
                    <div style={{ backgroundColor: "white", borderRadius: "12px", padding: "24px", maxWidth: "900px", width: "95%", maxHeight: "90vh", overflowY: "auto" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                            <h3 style={{ margin: 0 }}>Ubah Jurnal Manajemen</h3>
                            <button onClick={() => setShowEditModal(false)} style={{ background: "none", border: "none", fontSize: "24px", cursor: "pointer" }}>&times;</button>
                        </div>
                        <form onSubmit={handleUpdateJurnal}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
                                <div>
                                    <label className="text-body-regular" style={{ fontWeight: 500 }}>Ketugasan *</label>
                                    <input type="text" name="ketugasan_manajemen" value={formData.ketugasan_manajemen} onChange={handleChange} className="input-field" required style={{ width: "100%" }} />
                                </div>
                                <div>
                                    <label className="text-body-regular" style={{ fontWeight: 500 }}>Minggu *</label>
                                    <input type="text" name="minggu_manajemen" value={formData.minggu_manajemen} onChange={handleChange} className="input-field" required style={{ width: "100%" }} />
                                </div>
                            </div>
                            <div style={{ marginBottom: "20px" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "10px" }}>
                                    <h4 style={{ margin: 0 }}>Detail Aktivitas</h4>
                                    <button type="button" onClick={addDetailRow} className="btn-secondary" style={{ padding: "4px 8px", fontSize: "12px" }}>+ Baris</button>
                                </div>
                                {formData.detailJurnal.map((detail, index) => {
                                    const isExpanded = expandedRows[index];
                                    return (
                                        <div key={index} style={{ 
                                            border: "1px solid #EEE", 
                                            borderRadius: "8px", 
                                            marginBottom: "10px", 
                                            backgroundColor: "#F9FAFB",
                                            overflow: "hidden",
                                            boxShadow: "var(--elevation-1)"
                                        }}>
                                            {/* Accordion Header */}
                                            <div 
                                                onClick={() => toggleRow(index)}
                                                style={{ 
                                                    padding: "var(--space-3)", 
                                                    display: "flex", 
                                                    justifyContent: "space-between", 
                                                    alignItems: "center", 
                                                    cursor: "pointer",
                                                    backgroundColor: isExpanded ? "var(--brand-primary-50)" : "#FFFFFF",
                                                    borderBottom: isExpanded ? "1px solid #E0E0E0" : "none",
                                                    transition: "background-color 0.2s"
                                                }}
                                            >
                                                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", flex: 1, overflow: "hidden" }}>
                                                    <span style={{ 
                                                        width: "24px", 
                                                        height: "24px", 
                                                        borderRadius: "50%", 
                                                        backgroundColor: "var(--brand-primary-500)", 
                                                        color: "white", 
                                                        display: "flex", 
                                                        alignItems: "center", 
                                                        justifyContent: "center", 
                                                        fontSize: "12px", 
                                                        fontWeight: 600,
                                                        flexShrink: 0
                                                    }}>
                                                        {index + 1}
                                                    </span>
                                                    <span className="text-body-regular" style={{ fontWeight: 600, color: "var(--text-high-emphasis)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                        {detail.dt_kegiatan_manajemen || detail.dt_program_manajemen || "Entri Baru..."}
                                                    </span>
                                                </div>
                                                <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                                                    {formData.detailJurnal.length > 1 && (
                                                        <button
                                                            type="button"
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                removeDetailRow(index);
                                                            }}
                                                            style={{
                                                                backgroundColor: "transparent",
                                                                color: "var(--error)",
                                                                border: "none",
                                                                padding: "4px 8px",
                                                                cursor: "pointer",
                                                                fontSize: "12px",
                                                                fontWeight: 500
                                                            }}
                                                        >
                                                            Hapus
                                                        </button>
                                                    )}
                                                    <span style={{ 
                                                        transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)", 
                                                        transition: "transform 0.2s",
                                                        display: "inline-block",
                                                        color: "var(--text-low-emphasis)",
                                                        fontSize: "12px"
                                                    }}>
                                                        ▼
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Accordion Content */}
                                            {isExpanded && (
                                                <div style={{ padding: "12px" }}>
                                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                                                        <input
                                                            type="date"
                                                            value={detail.dt_tgl_jurnal_manajemen}
                                                            onChange={(e) => handleDetailChange(index, 'dt_tgl_jurnal_manajemen', e.target.value)}
                                                            className="input-field"
                                                            style={{ width: "100%" }}
                                                        />
                                                        <input type="text" placeholder="Program" value={detail.dt_program_manajemen} onChange={(e) => handleDetailChange(index, 'dt_program_manajemen', e.target.value)} className="input-field" style={{ width: "100%" }} />
                                                        <input type="text" placeholder="Target" value={detail.dt_target_manajemen} onChange={(e) => handleDetailChange(index, 'dt_target_manajemen', e.target.value)} className="input-field" style={{ width: "100%" }} />
                                                    </div>
                                                    <textarea placeholder="Kegiatan" value={detail.dt_kegiatan_manajemen} onChange={(e) => handleDetailChange(index, 'dt_kegiatan_manajemen', e.target.value)} className="input-field" style={{ width: "100%", marginBottom: "10px" }} />
                                                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "10px" }}>
                                                        <input type="text" placeholder="Sasaran" value={detail.dt_sasaran_manajemen} onChange={(e) => handleDetailChange(index, 'dt_sasaran_manajemen', e.target.value)} className="input-field" style={{ width: "100%" }} />
                                                        <input type="text" placeholder="Indikator" value={detail.dt_indikator_manajemen} onChange={(e) => handleDetailChange(index, 'dt_indikator_manajemen', e.target.value)} className="input-field" style={{ width: "100%" }} />
                                                        <input type="text" placeholder="Kendala" value={detail.dt_kendala_manajemen} onChange={(e) => handleDetailChange(index, 'dt_kendala_manajemen', e.target.value)} className="input-field" style={{ width: "100%" }} />
                                                    </div>
                                                    <input type="text" placeholder="Solusi" value={detail.dt_solusi_manajemen} onChange={(e) => handleDetailChange(index, 'dt_solusi_manajemen', e.target.value)} className="input-field" style={{ width: "100%" }} />
                                                </div>
                                            )}
                                        </div>
                                    )
                                })}
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px" }}>
                                <button type="button" onClick={() => setShowEditModal(false)} className="btn-secondary">Batal</button>
                                <button type="submit" disabled={isSubmitting} className="btn-primary">{isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* VALIDATION MODAL */}
            {showValidationModal && selectedJurnal && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
                    <div style={{ backgroundColor: "white", borderRadius: "12px", padding: "24px", maxWidth: "450px", width: "95%" }}>
                        <h3 style={{ margin: "0 0 20px 0", color: "var(--success)" }}>Validasi Jurnal</h3>
                        <p>Apakah Anda yakin ingin menyetujui jurnal minggu ke-<strong>{selectedJurnal.minggu_manajemen}</strong>?</p>
                        <textarea value={validationNotes} onChange={(e) => setValidationNotes(e.target.value)} className="input-field" placeholder="Catatan validasi (opsional)..." style={{ width: "100%", height: "100px", marginTop: "10px" }} />
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
                            <button onClick={() => setShowValidationModal(false)} className="btn-secondary">Batal</button>
                            <button onClick={handleValidateJurnal} disabled={isSubmitting} className="btn-primary" style={{ backgroundColor: "var(--success)" }}>{isSubmitting ? "Memproses..." : "Ya, Validasi"}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* REJECT MODAL */}
            {showRejectModal && selectedJurnal && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
                    <div style={{ backgroundColor: "white", borderRadius: "12px", padding: "24px", maxWidth: "450px", width: "95%" }}>
                        <h3 style={{ margin: "0 0 20px 0", color: "var(--error)" }}>Tolak Jurnal</h3>
                        <p>Berikan alasan mengapa jurnal ini ditolak:</p>
                        <textarea value={validationNotes} onChange={(e) => setValidationNotes(e.target.value)} className="input-field" placeholder="Alasan penolakan (wajib)..." required style={{ width: "100%", height: "100px", marginTop: "10px", borderColor: "var(--error)" }} />
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "10px", marginTop: "20px" }}>
                            <button onClick={() => setShowRejectModal(false)} className="btn-secondary">Batal</button>
                            <button onClick={handleRejectJurnal} disabled={isSubmitting} className="btn-primary" style={{ backgroundColor: "var(--error)" }}>{isSubmitting ? "Memproses..." : "Tolak Jurnal"}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* SIGN MODAL */}
            {showSignModal && selectedJurnal && (
                <div style={{ position: "fixed", top: 0, left: 0, right: 0, bottom: 0, backgroundColor: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000 }}>
                    <div style={{ backgroundColor: "white", borderRadius: "12px", padding: "24px", maxWidth: "400px", width: "95%", textAlign: "center" }}>
                        <div style={{ fontSize: "50px", marginBottom: "15px" }}></div>
                        <h3 style={{ margin: "0 0 10px 0" }}>Tanda Tangan</h3>
                        <p>Dengan menekan tombol di bawah, Anda menyatakan bahwa jurnal ini telah diperiksa dan disetujui secara resmi.</p>
                        <div style={{ display: "flex", justifyContent: "center", gap: "10px", marginTop: "25px" }}>
                            <button onClick={() => setShowSignModal(false)} className="btn-secondary">Batal</button>
                            <button onClick={handleSignJurnal} disabled={isSubmitting} className="btn-primary" style={{ backgroundColor: "#1B5E20" }}>{isSubmitting ? "Memproses..." : "Tanda Tangani Sekarang"}</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

export default JurnalManajemen;
