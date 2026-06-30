import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { getJurnalWali, createJurnalWali, updateJurnalWali, deleteJurnalWali, exportJurnalWaliPdf, getJurnalWaliById, validateJurnalWali, rejectJurnalWali, signJurnalWali } from "../../../api/jurnal-wali-api.js";
import { Navigate, useLocation } from "react-router";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { getStatusBadgeStyle } from "../../../helper/status-badge.js";
import { useAlert } from "../../../hooks/useAlert.js";
import { Card, CardBody } from "../../../components/ui/Card.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import Button from "../../../components/ui/Button.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import Badge from "../../../components/ui/Badge.jsx";

function JurnalWali() {
    const { user, loading } = useAuth();
    const location = useLocation();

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
        ketugasan_wali: "",
        minggu_wali: "",
        detailJurnal: [
            {
                dt_tgl_jurnal_wali: "",
                dt_program_wali: "",
                dt_kegiatan_wali: "",
                dt_indikator_wali: "",
                dt_sasaran_wali: "",
                dt_target_wali: "",
                dt_kendala_wali: "",
                dt_solusi_wali: "",
                dt_saran_wali: "",
                dt_ket_wali: ""
            }
        ]
    });

    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some(m => m.nama_menu === menuName);
    };

    const canCreate = hasAccess("jurnal_wali_create");
    const canUpdate = hasAccess("jurnal_wali_update");
    const canDelete = hasAccess("jurnal_wali_delete");
    const canExport = hasAccess("export_jurnal_wali");
    const canValidate = hasAccess("jurnal_wali_validate");
    const canReject = hasAccess("jurnal_wali_reject");
    const canSign = hasAccess("jurnal_wali_sign");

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
                ketugasan_wali: prefill.ketugasan_wali || "",
                minggu_wali: prefill.minggu_wali || "",
                detailJurnal: prefill.detail_jurnal && prefill.detail_jurnal.length > 0
                    ? prefill.detail_jurnal.map(d => ({
                        dt_tgl_jurnal_wali: d.dt_tgl_jurnal_wali || "",
                        dt_program_wali: d.dt_program_wali || "",
                        dt_kegiatan_wali: d.dt_kegiatan_wali || "",
                        dt_indikator_wali: d.dt_indikator_wali || "",
                        dt_sasaran_wali: d.dt_sasaran_wali || "",
                        dt_target_wali: d.dt_target_wali || "",
                        dt_kendala_wali: d.dt_kendala_wali || "",
                        dt_saran_wali: d.dt_saran_wali || "",
                        dt_solusi_wali: d.dt_solusi_wali || "",
                        dt_ket_wali: d.dt_ket_wali || ""
                    }))
                    : [{
                        dt_tgl_jurnal_wali: "",
                        dt_program_wali: "",
                        dt_kegiatan_wali: "",
                        dt_indikator_wali: "",
                        dt_sasaran_wali: "",
                        dt_target_wali: "",
                        dt_kendala_wali: "",
                        dt_saran_wali: "",
                        dt_solusi_wali: "",
                        dt_ket_wali: ""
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
            const response = await getJurnalWali(1, 100);
            console.log('Full Response:', response);
            console.log('Response.data:', response.data);

            // Format: { status: true, data: { items: [...], pagination: {...} } }
            const items = response.data?.items || [];
            console.log('Items to set:', items);

            setJurnals(items);
        } catch (error) {
            console.error('Fetch Error:', error);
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
                    dt_tgl_jurnal_wali: "",
                    dt_program_wali: "",
                    dt_kegiatan_wali: "",
                    dt_indikator_wali: "",
                    dt_sasaran_wali: "",
                    dt_target_wali: "",
                    dt_kendala_wali: "",
                    dt_solusi_wali: "",
                    dt_saran_wali: "",
                    dt_ket_wali: ""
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

    const handleFormSubmit = async (e) => {
        e.preventDefault();

        if (formData.detailJurnal.length === 0) {
            alertError("Minimal harus ada 1 detail jurnal");
            return;
        }

        const isConfirmed = await alertConfirm({
            title: "Simpan Jurnal Wali",
            message: "Apakah Anda yakin data jurnal wali kelas yang diisi sudah benar dan ingin menyimpannya?",
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!isConfirmed) return;

        setIsSubmitting(true);

        try {
            const payload = {
                ketugasan_wali: formData.ketugasan_wali,
                minggu_wali: formData.minggu_wali,
                detailJurnal: formData.detailJurnal
            };

            await createJurnalWali(payload);

            alertSuccess("Jurnal Wali berhasil disimpan!");

            // Reset form
            setFormData({
                ketugasan_wali: "",
                minggu_wali: "",
                detailJurnal: [
                    {
                        dt_tgl_jurnal_wali: "",
                        dt_program_wali: "",
                        dt_kegiatan_wali: "",
                        dt_indikator_wali: "",
                        dt_sasaran_wali: "",
                        dt_target_wali: "",
                        dt_kendala_wali: "",
                        dt_solusi_wali: "",
                        dt_saran_wali: "",
                        dt_ket_wali: ""
                    }
                ]
            });

            // Refresh jurnal list
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal menyimpan jurnal wali");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleExportPdf = async (id) => {
        setIsExporting(true);
        try {
            await exportJurnalWaliPdf(id);
            alertSuccess(`PDF Jurnal Wali (ID: ${id}) berhasil diunduh.`);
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
            await deleteJurnalWali(id);
            alertSuccess("Jurnal Wali berhasil dihapus");
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal menghapus jurnal");
        }
    };

    const handleShowDetail = async (id) => {
        setIsLoadingDetail(true);
        try {
            const response = await getJurnalWaliById(id);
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
            const response = await getJurnalWaliById(jurnal.id_jurnal_wali);
            setSelectedJurnal(response.data);
            setFormData({
                ketugasan_wali: response.data.ketugasan_wali || "",
                minggu_wali: response.data.minggu_wali || "",
                detailJurnal: response.data.detailJurnal && response.data.detailJurnal.length > 0 ? response.data.detailJurnal.map(d => ({
                    id_dt_jurnal_wali: d.id_dt_jurnal_wali,
                    dt_tgl_jurnal_wali: d.dt_tgl_jurnal_wali ? d.dt_tgl_jurnal_wali.substring(0, 10) : "",
                    dt_program_wali: d.dt_program_wali || "",
                    dt_kegiatan_wali: d.dt_kegiatan_wali || "",
                    dt_indikator_wali: d.dt_indikator_wali || "",
                    dt_sasaran_wali: d.dt_sasaran_wali || "",
                    dt_target_wali: d.dt_target_wali || "",
                    dt_kendala_wali: d.dt_kendala_wali || "",
                    dt_saran_wali: d.dt_saran_wali || "",
                    dt_solusi_wali: d.dt_solusi_wali || "",
                    dt_ket_wali: d.dt_ket_wali || ""
                })) : [
                    {
                        dt_tgl_jurnal_wali: "",
                        dt_program_wali: "",
                        dt_kegiatan_wali: "",
                        dt_indikator_wali: "",
                        dt_sasaran_wali: "",
                        dt_target_wali: "",
                        dt_kendala_wali: "",
                        dt_saran_wali: "",
                        dt_solusi_wali: "",
                        dt_ket_wali: ""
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

        setIsSubmitting(true);

        try {
            const payload = {
                ketugasan_wali: formData.ketugasan_wali,
                minggu_wali: formData.minggu_wali,
                detailJurnal: formData.detailJurnal
            };

            await updateJurnalWali(selectedJurnal.id_jurnal_wali, payload);

            alertSuccess("Jurnal Wali berhasil diperbarui!");

            setShowEditModal(false);
            setSelectedJurnal(null);
            // Reset form
            setFormData({
                ketugasan_wali: "",
                minggu_wali: "",
                detailJurnal: [
                    {
                        dt_tgl_jurnal_wali: "",
                        dt_program_wali: "",
                        dt_kegiatan_wali: "",
                        dt_indikator_wali: "",
                        dt_sasaran_wali: "",
                        dt_target_wali: "",
                        dt_kendala_wali: "",
                        dt_solusi_wali: "",
                        dt_saran_wali: "",
                        dt_ket_wali: ""
                    }
                ]
            });

            // Refresh jurnal list
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal memperbarui jurnal wali");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleValidateJurnal = async (e) => {
        e.preventDefault();

        setIsSubmitting(true);
        try {
            const payload = { catatan_validasi: validationNotes };
            await validateJurnalWali(selectedJurnal.id_jurnal_wali, payload);
            // Fetch fresh data to display validation notes
            const updatedJurnal = await getJurnalWaliById(selectedJurnal.id_jurnal_wali);
            setSelectedJurnal(updatedJurnal.data);

            alertSuccess("Jurnal Wali berhasil divalidasi!");

            setShowValidationModal(false);
            setValidationNotes("");
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal memuat data jurnal");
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
            const payload = { catatan_validasi: validationNotes };
            await rejectJurnalWali(selectedJurnal.id_jurnal_wali, payload);
            // Fetch fresh data to display rejection reason
            const updatedJurnal = await getJurnalWaliById(selectedJurnal.id_jurnal_wali);
            setSelectedJurnal(updatedJurnal.data);

            alertSuccess("Jurnal Wali berhasil ditolak!");

            setShowRejectModal(false);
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
            await signJurnalWali(selectedJurnal.id_jurnal_wali);

            // Refresh data terbaru dari server
            const updatedJurnal = await getJurnalWaliById(selectedJurnal.id_jurnal_wali);
            setSelectedJurnal(updatedJurnal.data);

            alertSuccess("Jurnal Wali berhasil ditandatangani!");

            setShowSignModal(false);
            // Refresh jurnal list
            fetchJurnals();
        } catch (error) {
            alertError(error.message || "Gagal menandatangani jurnal");
        } finally {
            setIsSubmitting(false);
        }
    };

    const openValidationModal = async (jurnal) => {
        const response = await getJurnalWaliById(jurnal.id_jurnal_wali);
        setSelectedJurnal(response.data);
        setValidationNotes("");
        setShowValidationModal(true);
    };

    const openRejectModal = async (jurnal) => {
        const response = await getJurnalWaliById(jurnal.id_jurnal_wali);
        setSelectedJurnal(response.data);
        setValidationNotes("");
        setShowRejectModal(true);
    };

    const openSignModal = async (jurnal) => {
        const response = await getJurnalWaliById(jurnal.id_jurnal_wali);
        setSelectedJurnal(response.data);
        setShowSignModal(true);
    };

    if (!user) return <Navigate to="/login" replace />;

    return (
        <div style={{ padding: "0" }}>
            <div className="flexbar" style={{ marginBottom: "var(--space-3)" }}>
                <Button
                    type="button"
                    onClick={() => window.history.back()}
                    variant="outline"
                >
                    &larr; Kembali
                </Button>
            </div>

            {canCreate && (
                <Card className="shadow-sm border-0 mb-4" style={{ borderRadius: '8px' }}>
                    <CardBody className="p-4 bg-white">
                        <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light d-flex align-items-center gap-2" style={{ fontSize: '16px' }}>
                            <i className="bi bi-journal-text text-primary"></i>
                            Informasi Jurnal Wali
                        </h5>

                        <form onSubmit={handleFormSubmit}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px", marginBottom: "24px" }}>
                                <FormInput
                                    label="Ketugasan Wali Kelas"
                                    type="text"
                                    name="ketugasan_wali"
                                    value={formData.ketugasan_wali}
                                    onChange={handleChange}
                                    placeholder="Contoh: Wali Kelas X RPL 1"
                                    required
                                />
                                <FormInput
                                    label="Minggu Ke"
                                    type="text"
                                    name="minggu_wali"
                                    value={formData.minggu_wali}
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
                                                    {detail.dt_kegiatan_wali || detail.dt_program_wali || "Entri Baru..."}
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

                                        {expandedRows[index] && (
                                            <div style={{ padding: "var(--space-3)" }}>
                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                                    <FormInput
                                                        label="Tanggal Jurnal"
                                                        type="date"
                                                        value={detail.dt_tgl_jurnal_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_tgl_jurnal_wali', e.target.value)}
                                                        required
                                                    />
                                                    <FormInput
                                                        label="Program"
                                                        value={detail.dt_program_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_program_wali', e.target.value)}
                                                        placeholder="Nama program"
                                                        required
                                                    />
                                                </div>

                                                <div style={{ marginBottom: "16px" }}>
                                                    <FormTextarea
                                                        label="Kegiatan"
                                                        value={detail.dt_kegiatan_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_kegiatan_wali', e.target.value)}
                                                        rows={2}
                                                        required
                                                        placeholder="Deskripsikan kegiatan..."
                                                    />
                                                </div>

                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                                    <FormInput
                                                        label="Indikator"
                                                        value={detail.dt_indikator_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_indikator_wali', e.target.value)}
                                                        placeholder="Indikator pencapaian"
                                                    />
                                                    <FormInput
                                                        label="Sasaran"
                                                        value={detail.dt_sasaran_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_sasaran_wali', e.target.value)}
                                                        placeholder="Sasaran"
                                                    />
                                                    <FormInput
                                                        label="Target"
                                                        value={detail.dt_target_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_target_wali', e.target.value)}
                                                        placeholder="Target"
                                                    />
                                                </div>

                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                                    <FormTextarea
                                                        label="Kendala"
                                                        value={detail.dt_kendala_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_kendala_wali', e.target.value)}
                                                        rows={2}
                                                        placeholder="Kendala lapangan..."
                                                    />
                                                    <FormTextarea
                                                        label="Solusi"
                                                        value={detail.dt_solusi_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_solusi_wali', e.target.value)}
                                                        rows={2}
                                                        placeholder="Solusi..."
                                                    />
                                                    <FormTextarea
                                                        label="Saran"
                                                        value={detail.dt_saran_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_saran_wali', e.target.value)}
                                                        rows={2}
                                                        placeholder="Saran tindak lanjut..."
                                                    />
                                                </div>

                                                <FormInput
                                                    label="Keterangan"
                                                    value={detail.dt_ket_wali}
                                                    onChange={(e) => handleDetailChange(index, 'dt_ket_wali', e.target.value)}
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
                                    onClick={() => window.history.back()}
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

            {/* VALIDATION MODAL */}
            {showValidationModal && selectedJurnal && (
                <Modal
                    isOpen={showValidationModal}
                    onClose={() => setShowValidationModal(false)}
                    title="Validasi Jurnal Wali"
                    footer={
                        <>
                            <Button variant="outline" onClick={() => setShowValidationModal(false)}>
                                Batal
                            </Button>
                            <Button onClick={handleValidateJurnal} disabled={isSubmitting}>
                                {isSubmitting ? "Memvalidasi..." : "Validasi"}
                            </Button>
                        </>
                    }
                >
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div style={{ backgroundColor: "#F8FAFC", padding: "12px", borderRadius: "8px", fontSize: "14px" }}>
                            <p className="mb-1"><strong>Status saat ini:</strong> {selectedJurnal.status_jurnal_wali}</p>
                        </div>
                        <FormTextarea
                            label="Catatan Validasi (Opsional)"
                            value={validationNotes}
                            onChange={(e) => setValidationNotes(e.target.value)}
                            placeholder="Masukkan catatan validasi..."
                            rows={3}
                        />
                    </div>
                </Modal>
            )}

            {/* REJECT MODAL */}
            {showRejectModal && selectedJurnal && (
                <Modal
                    isOpen={showRejectModal}
                    onClose={() => setShowRejectModal(false)}
                    title="Tolak Jurnal Wali"
                    footer={
                        <>
                            <Button variant="outline" onClick={() => setShowRejectModal(false)}>
                                Batal
                            </Button>
                            <Button onClick={handleRejectJurnal} disabled={isSubmitting} variant="danger">
                                {isSubmitting ? "Menolak..." : "Tolak"}
                            </Button>
                        </>
                    }
                >
                    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                        <div style={{ backgroundColor: "#F8FAFC", padding: "12px", borderRadius: "8px", fontSize: "14px" }}>
                            <p className="mb-0"><strong>Status saat ini:</strong> {selectedJurnal.status_jurnal_wali}</p>
                        </div>
                        <FormTextarea
                            label="Alasan Penolakan *"
                            value={validationNotes}
                            onChange={(e) => setValidationNotes(e.target.value)}
                            placeholder="Jelaskan alasan penolakan..."
                            rows={3}
                            required
                        />
                    </div>
                </Modal>
            )}

            {/* SIGN MODAL */}
            {showSignModal && selectedJurnal && (
                <Modal
                    isOpen={showSignModal}
                    onClose={() => setShowSignModal(false)}
                    title="Tanda Tangan Jurnal Wali"
                    footer={
                        <>
                            <Button variant="outline" onClick={() => setShowSignModal(false)}>
                                Batal
                            </Button>
                            <Button onClick={handleSignJurnal} disabled={isSubmitting} variant="primary">
                                {isSubmitting ? "Menandatangani..." : "Tanda Tangan"}
                            </Button>
                        </>
                    }
                >
                    <div style={{ display: "flex", flexDirection: "column", gap: "12px", textAlign: "center", padding: "10px 0" }}>
                        <h5 style={{ fontWeight: 600 }}>Tanda Tangan Dokumen</h5>
                        <p className="text-secondary" style={{ fontSize: "14px" }}>
                            Apakah Anda yakin ingin menandatangani Jurnal Wali Kelas untuk minggu ke-{selectedJurnal.minggu_wali}? Action ini tidak dapat dibatalkan.
                        </p>
                    </div>
                </Modal>
            )}

            {/* DETAIL MODAL */}
            {showDetailModal && selectedJurnal && (
                <Modal
                    isOpen={showDetailModal}
                    onClose={() => setShowDetailModal(false)}
                    title="Detail Jurnal Wali Kelas"
                    subtitle={`Ketugasan: ${selectedJurnal.ketugasan_wali} • Minggu: ${selectedJurnal.minggu_wali}`}
                    maxWidth="850px"
                    footer={
                        <Button variant="outline" onClick={() => setShowDetailModal(false)}>
                            Tutup
                        </Button>
                    }
                >
                    <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
                        <div style={{ backgroundColor: "#F8FAFC", padding: "16px", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "14px" }}>
                                <tbody>
                                    <tr>
                                        <td style={{ padding: "6px 0", color: "#64748B", width: "150px" }}>Minggu</td>
                                        <td style={{ padding: "6px 0", fontWeight: 600, color: "#1E293B" }}>{selectedJurnal.minggu_wali}</td>
                                    </tr>
                                    <tr>
                                        <td style={{ padding: "6px 0", color: "#64748B" }}>Status</td>
                                        <td style={{ padding: "6px 0" }}>
                                            <Badge variant={selectedJurnal.status_jurnal_wali === "Sudah Divalidasi" ? "success" : selectedJurnal.status_jurnal_wali === "Ditolak" ? "danger" : "warning"}>
                                                {selectedJurnal.status_jurnal_wali}
                                            </Badge>
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={{ padding: "6px 0", color: "#64748B" }}>Ketugasan</td>
                                        <td style={{ padding: "6px 0", fontWeight: 600, color: "#1E293B" }}>{selectedJurnal.ketugasan_wali}</td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>

                        <h5 className="text-dark fw-bold mb-0" style={{ fontSize: "15px" }}>Rincian Aktivitas</h5>
                        <div className="table-responsive" style={{ border: "1px solid #E2E8F0", borderRadius: "8px" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                                <thead>
                                    <tr style={{ backgroundColor: "#F8FAFC", borderBottom: "2px solid #E2E8F0" }}>
                                        <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>Tanggal</th>
                                        <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>Program</th>
                                        <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>Kegiatan</th>
                                        <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>Sasaran/Target</th>
                                        <th style={{ padding: "10px", color: "#64748B", fontWeight: 600 }}>Kendala/Solusi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {selectedJurnal.detailJurnal && selectedJurnal.detailJurnal.map((d, i) => (
                                        <tr key={i} style={{ borderBottom: "1px solid #E2E8F0" }}>
                                            <td style={{ padding: "10px", verticalAlign: "top", whiteSpace: "nowrap" }}>{d.dt_tgl_jurnal_wali ? d.dt_tgl_jurnal_wali.substring(0,10) : "-"}</td>
                                            <td style={{ padding: "10px", verticalAlign: "top" }}>{d.dt_program_wali}</td>
                                            <td style={{ padding: "10px", verticalAlign: "top" }}>{d.dt_kegiatan_wali}</td>
                                            <td style={{ padding: "10px", verticalAlign: "top" }}>
                                                <div><strong>S:</strong> {d.dt_sasaran_wali || "-"}</div>
                                                <div><strong>T:</strong> {d.dt_target_wali || "-"}</div>
                                            </td>
                                            <td style={{ padding: "10px", verticalAlign: "top" }}>
                                                <div style={{ color: "var(--error)" }}><strong>K:</strong> {d.dt_kendala_wali || "-"}</div>
                                                <div style={{ color: "var(--success)" }}><strong>S:</strong> {d.dt_solusi_wali || "-"}</div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </Modal>
            )}

            {/* EDIT MODAL */}
            {showEditModal && selectedJurnal && (
                <Modal
                    isOpen={showEditModal}
                    onClose={() => setShowEditModal(false)}
                    title="Ubah Jurnal Wali Kelas"
                    maxWidth="950px"
                    footer={
                        <>
                            <Button variant="outline" onClick={() => setShowEditModal(false)}>
                                Batal
                            </Button>
                            <Button onClick={handleUpdateJurnal} disabled={isSubmitting}>
                                {isSubmitting ? "Menyimpan..." : "Simpan Perubahan"}
                            </Button>
                        </>
                    }
                >
                    <form onSubmit={handleUpdateJurnal} id="editWaliForm">
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "16px", marginBottom: "20px" }}>
                            <FormInput
                                label="Ketugasan *"
                                type="text"
                                name="ketugasan_wali"
                                value={formData.ketugasan_wali}
                                onChange={handleChange}
                                placeholder="Ketugasan"
                                required
                            />
                            <FormInput
                                label="Minggu *"
                                type="text"
                                name="minggu_wali"
                                value={formData.minggu_wali}
                                onChange={handleChange}
                                placeholder="Minggu"
                                required
                            />
                        </div>

                        <hr className="my-4" style={{ borderColor: "#E2E8F0" }} />

                        <div className="d-flex justify-content-between align-items-center mb-3">
                            <h5 className="text-dark fw-bold mb-0" style={{ fontSize: "15px" }}>Detail Aktivitas</h5>
                            <Button type="button" variant="secondary" size="sm" onClick={addDetailRow}>
                                + Tambah Baris
                            </Button>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                            {formData.detailJurnal.map((detail, index) => {
                                const isExpanded = expandedRows[index];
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
                                            <div style={{ display: "flex", alignItems: "center", gap: "8px", flex: 1, overflow: "hidden" }}>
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
                                                    {detail.dt_kegiatan_wali || detail.dt_program_wali || "Baris detail baru..."}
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
                                                        label="Tanggal *"
                                                        type="date"
                                                        value={detail.dt_tgl_jurnal_wali}
                                                        onChange={(e) => handleDetailChange(index, 'dt_tgl_jurnal_wali', e.target.value)}
                                                        required
                                                    />
                                                    <FormInput
                                                        label="Program *"
                                                        type="text"
                                                        value={detail.dt_program_wali}
                                                        placeholder="Program"
                                                        onChange={(e) => handleDetailChange(index, 'dt_program_wali', e.target.value)}
                                                        required
                                                    />
                                                    <FormInput
                                                        label="Sasaran"
                                                        type="text"
                                                        value={detail.dt_sasaran_wali}
                                                        placeholder="Sasaran"
                                                        onChange={(e) => handleDetailChange(index, 'dt_sasaran_wali', e.target.value)}
                                                    />
                                                </div>

                                                <div style={{ marginBottom: "14px" }}>
                                                    <FormTextarea
                                                        label="Kegiatan *"
                                                        value={detail.dt_kegiatan_wali}
                                                        placeholder="Kegiatan"
                                                        onChange={(e) => handleDetailChange(index, 'dt_kegiatan_wali', e.target.value)}
                                                        rows={2}
                                                        required
                                                    />
                                                </div>

                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px", marginBottom: "14px" }}>
                                                    <FormInput
                                                        label="Target"
                                                        type="text"
                                                        value={detail.dt_target_wali}
                                                        placeholder="Target"
                                                        onChange={(e) => handleDetailChange(index, 'dt_target_wali', e.target.value)}
                                                    />
                                                    <FormInput
                                                        label="Indikator"
                                                        type="text"
                                                        value={detail.dt_indikator_wali}
                                                        placeholder="Indikator"
                                                        onChange={(e) => handleDetailChange(index, 'dt_indikator_wali', e.target.value)}
                                                    />
                                                    <FormInput
                                                        label="Kendala"
                                                        type="text"
                                                        value={detail.dt_kendala_wali}
                                                        placeholder="Kendala"
                                                        onChange={(e) => handleDetailChange(index, 'dt_kendala_wali', e.target.value)}
                                                    />
                                                </div>

                                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "14px" }}>
                                                    <FormInput
                                                        label="Solusi"
                                                        type="text"
                                                        value={detail.dt_solusi_wali}
                                                        placeholder="Solusi"
                                                        onChange={(e) => handleDetailChange(index, 'dt_solusi_wali', e.target.value)}
                                                    />
                                                    <FormInput
                                                        label="Saran"
                                                        type="text"
                                                        value={detail.dt_saran_wali}
                                                        placeholder="Saran"
                                                        onChange={(e) => handleDetailChange(index, 'dt_saran_wali', e.target.value)}
                                                    />
                                                </div>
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

export default JurnalWali;
