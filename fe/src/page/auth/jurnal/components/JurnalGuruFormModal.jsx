import { useState, useEffect } from "react";
import { useAlert } from "../../../../hooks/useAlert.js";
import Modal from "../../../../components/ui/Modal.jsx";
import FormInput from "../../../../components/ui/FormInput.jsx";
import FormSelect from "../../../../components/ui/FormSelect.jsx";
import Button from "../../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

const EMPTY_DETAIL = {
    id_lesson_plan: "",
    dt_tgl_jurnal_guru: "",
    dt_waktu_mulai_guru: "",
    dt_waktu_selesai_guru: "",
    dt_kegiatan_guru: "",
    dt_indikator_guru: "",
    dt_target_guru: "",
    dt_kendala_guru: "",
    dt_solusi_guru: "",
    dt_ket_guru: "",
};

function JurnalGuruFormModal({ editData, onClose, onSuccess }) {
    const isEditMode = Boolean(editData);

    const [formData, setFormData] = useState({
        ketugasan_guru: "",
        minggu_ke: "",
    });
    const [detailRows, setDetailRows] = useState([{ ...EMPTY_DETAIL }]);
    const [lessonPlans, setLessonPlans] = useState([]);
    const [isLoadingLP, setIsLoadingLP] = useState(true);
    const { success: alertSuccess, error: alertError, confirm } = useAlert();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [validationErrors, setValidationErrors] = useState({});

    // Fetch lesson plans on mount
    useEffect(() => {
        const fetchLessonPlans = async () => {
            try {
                const token = localStorage.getItem("token");
                const res = await fetch(`${API_URL}/lesson-plan`, {
                    headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
                });
                const result = await res.json();
                if (res.ok && result.status) {
                    setLessonPlans(result.data || []);
                }
            } catch (err) {
                console.error("Gagal memuat lesson plan:", err);
            } finally {
                setIsLoadingLP(false);
            }
        };
        fetchLessonPlans();
    }, []);

    // Populate when editing
    useEffect(() => {
        if (!isEditMode || !editData) return;

        setFormData({
            ketugasan_guru: editData.ketugasan_guru || "",
            minggu_ke: editData.minggu_ke || "",
        });

        const formatToYYYYMMDD = (dateString) => {
            if (!dateString) return "";
            const d = new Date(dateString);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        if (editData.detail_jurnal && editData.detail_jurnal.length > 0) {
            setDetailRows(editData.detail_jurnal.map(d => {
                const tgl = d.dt_tgl_jurnal_guru ? formatToYYYYMMDD(d.dt_tgl_jurnal_guru) : "";
                const mulai = d.dt_waktu_mulai_guru ? d.dt_waktu_mulai_guru.substring(0, 5) : "";
                const selesai = d.dt_waktu_selesai_guru ? d.dt_waktu_selesai_guru.substring(0, 5) : "";

                return {
                    id_lesson_plan: d.id_lesson_plan || "",
                    dt_tgl_jurnal_guru: tgl,
                    dt_waktu_mulai_guru: mulai,
                    dt_waktu_selesai_guru: selesai,
                    dt_kegiatan_guru: d.dt_kegiatan_guru || "",
                    dt_indikator_guru: d.dt_indikator_guru || "",
                    dt_target_guru: d.dt_target_guru || "",
                    dt_kendala_guru: d.dt_kendala_guru || "",
                    dt_solusi_guru: d.dt_solusi_guru || "",
                    dt_ket_guru: d.dt_ket_guru || "",
                };
            }));
        }
    }, [editData, isEditMode]);

    const handleHeaderChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleDetailChange = (index, e) => {
        const { name, value } = e.target;
        setDetailRows(prev => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [name]: value };
            return updated;
        });
    };

    const addDetailRow = () => {
        if (isEditMode) return;
        setDetailRows(prev => [...prev, { ...EMPTY_DETAIL }]);
    };

    const removeDetailRow = (index) => {
        if (detailRows.length <= 1) return;
        setDetailRows(prev => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const actionTitle = isEditMode ? "Simpan Perubahan" : "Simpan Jurnal";
        const actionMsg = isEditMode 
            ? "Apakah Anda yakin ingin menyimpan perubahan pada jurnal ini?"
            : "Apakah Anda yakin ingin menyimpan jurnal baru ini?";

        const confirmed = await confirm({
            title: actionTitle,
            message: actionMsg,
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setValidationErrors({});
        setIsSubmitting(true);

        const payload = {
            ketugasan_guru: formData.ketugasan_guru,
            minggu_ke: formData.minggu_ke,
            detailJurnal: detailRows.map(row => ({
                ...row,
                id_lesson_plan: row.id_lesson_plan || null,
            })),
        };

        try {
            const token = localStorage.getItem("token");
            let fetchUrl, method;

            if (isEditMode) {
                fetchUrl = `${API_URL}/jurnal-guru/update/${editData.id_jurnal_mengajar}`;
                method = "PUT";
            } else {
                fetchUrl = `${API_URL}/jurnal-guru/create`;
                method = "POST";
            }

            const res = await fetch(fetchUrl, {
                method,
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

            alertSuccess(isEditMode ? "Jurnal berhasil diperbarui!" : "Jurnal berhasil disimpan!");
            setTimeout(() => {
                if (onSuccess) onSuccess();
            }, 1000);
        } catch (err) {
            alertError(err.message || "Terjadi kesalahan sistem.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const getLessonPlanLabel = (lp) => {
        const parts = [];
        if (lp.materi_pelajaran) parts.push(lp.materi_pelajaran);
        if (lp.tgl_mulai_lesson_plan) {
            const dateObj = new Date(lp.tgl_mulai_lesson_plan);
            const dateStr = !isNaN(dateObj) 
                ? dateObj.toLocaleDateString("id-ID", { day: 'numeric', month: 'long', year: 'numeric' }) 
                : lp.tgl_mulai_lesson_plan;
            parts.push(`(${dateStr})`);
        }
        return parts.join(" ") || `LP #${lp.id_lesson_plan}`;
    };

    const lpOptions = lessonPlans.map(lp => ({
        value: lp.id_lesson_plan,
        label: getLessonPlanLabel(lp)
    }));

    const footerButtons = (
        <>
            <Button variant="outline" type="button" onClick={onClose}>
                Batal
            </Button>
            <Button type="submit" form="jurnalGuruForm" disabled={isSubmitting}>
                {isSubmitting ? "Menyimpan..." : (isEditMode ? "Simpan Perubahan" : "Simpan Jurnal")}
            </Button>
        </>
    );

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title={isEditMode ? "Ubah Jurnal Mengajar" : "Tambah Jurnal Mengajar"}
            size="lg"
            footer={footerButtons}
        >
            <form id="jurnalGuruForm" onSubmit={handleSubmit}>
                {/* Header fields */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "16px", marginBottom: "24px" }}>
                    <FormInput
                        label="Ketugasan Guru"
                        name="ketugasan_guru"
                        value={formData.ketugasan_guru}
                        onChange={handleHeaderChange}
                        placeholder="Contoh: Guru Mapel Matematika"
                        error={validationErrors.ketugasan_guru}
                        required
                        wrapperClassName="mb-0"
                    />
                    <FormInput
                        label="Minggu Ke"
                        name="minggu_ke"
                        value={formData.minggu_ke}
                        onChange={handleHeaderChange}
                        placeholder="Contoh: 1"
                        error={validationErrors.minggu_ke}
                        required
                        wrapperClassName="mb-0"
                    />
                </div>

                {/* Detail Jurnal Rows */}
                <div className="mb-3">
                    <div className="d-flex justify-content-between align-items-center mb-3">
                        <h5 className="text-primary mb-0">Detail Jurnal Harian</h5>
                        {!isEditMode && (
                            <Button 
                                type="button" 
                                onClick={addDetailRow} 
                                variant="outline-primary" 
                                className="btn-sm"
                            >
                                <i className="bi bi-plus-circle me-1"></i> Tambah Baris
                            </Button>
                        )}
                    </div>

                    {detailRows.map((row, idx) => (
                        <div 
                            key={idx} 
                            className="card border p-3 mb-3 bg-light position-relative rounded-3 shadow-sm"
                        >
                            {!isEditMode && detailRows.length > 1 && (
                                <button 
                                    type="button" 
                                    onClick={() => removeDetailRow(idx)} 
                                    className="no-outline position-absolute" 
                                    style={{ 
                                        top: "10px", 
                                        right: "15px", 
                                        background: "transparent", 
                                        border: "none", 
                                        color: "var(--error)", 
                                        cursor: "pointer", 
                                        fontSize: "1.5rem", 
                                        lineHeight: 1 
                                    }} 
                                    title="Hapus baris"
                                >
                                    &times;
                                </button>
                            )}

                            <div className="fw-bold text-secondary mb-3" style={{ fontSize: "14px" }}>
                                Entri #{idx + 1}
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "16px", marginBottom: "16px" }}>
                                <FormSelect
                                    label="Lesson Plan"
                                    name="id_lesson_plan"
                                    value={row.id_lesson_plan}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    options={lpOptions}
                                    placeholder={isLoadingLP ? "Memuat..." : "-- Pilih Lesson Plan --"}
                                    wrapperClassName="mb-0"
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                <FormInput
                                    label="Tanggal"
                                    type="date"
                                    name="dt_tgl_jurnal_guru"
                                    value={row.dt_tgl_jurnal_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    wrapperClassName="mb-0"
                                />
                                <FormInput
                                    label="Waktu Mulai"
                                    type="time"
                                    name="dt_waktu_mulai_guru"
                                    value={row.dt_waktu_mulai_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    wrapperClassName="mb-0"
                                />
                                <FormInput
                                    label="Waktu Selesai"
                                    type="time"
                                    name="dt_waktu_selesai_guru"
                                    value={row.dt_waktu_selesai_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    wrapperClassName="mb-0"
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                <FormInput
                                    label="Kegiatan"
                                    type="text"
                                    name="dt_kegiatan_guru"
                                    value={row.dt_kegiatan_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    placeholder="Deskripsi kegiatan"
                                    wrapperClassName="mb-0"
                                />
                                <FormInput
                                    label="Indikator"
                                    type="text"
                                    name="dt_indikator_guru"
                                    value={row.dt_indikator_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    placeholder="Indikator pencapaian"
                                    wrapperClassName="mb-0"
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "16px", marginBottom: "16px" }}>
                                <FormInput
                                    label="Target"
                                    type="text"
                                    name="dt_target_guru"
                                    value={row.dt_target_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    placeholder="Target pencapaian"
                                    wrapperClassName="mb-0"
                                />
                                <FormInput
                                    label="Kendala"
                                    type="text"
                                    name="dt_kendala_guru"
                                    value={row.dt_kendala_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    placeholder="Kendala yang dihadapi"
                                    wrapperClassName="mb-0"
                                />
                                <FormInput
                                    label="Solusi"
                                    type="text"
                                    name="dt_solusi_guru"
                                    value={row.dt_solusi_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    placeholder="Solusi kendala"
                                    wrapperClassName="mb-0"
                                />
                            </div>

                            <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: "16px" }}>
                                <FormInput
                                    label="Keterangan"
                                    type="text"
                                    name="dt_ket_guru"
                                    value={row.dt_ket_guru}
                                    onChange={(e) => handleDetailChange(idx, e)}
                                    placeholder="Keterangan tambahan (opsional)"
                                    wrapperClassName="mb-0"
                                />
                            </div>
                        </div>
                    ))}
                </div>
            </form>
        </Modal>
    );
}

export default JurnalGuruFormModal;
