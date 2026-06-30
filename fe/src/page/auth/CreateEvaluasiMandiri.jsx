import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import {
    getMasterEvaluasiMandiri,
    createEvaluasiMandiri,
    updateEvaluasiMandiri
} from "../../api/evaluasi-mandiri-api.js";
import { Navigate, useNavigate, useLocation } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";

// Premium UI components
import { Card, CardHeader, CardTitle, CardBody, CardFooter } from "../../components/ui/Card.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import Button from "../../components/ui/Button.jsx";

function CreateEvaluasiMandiri() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const { success: alertSuccess, error: alertError, confirm: alertConfirm } = useAlert();

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [masterKompetensi, setMasterKompetensi] = useState([]);
    const [editId, setEditId] = useState(null);
    const [isEditMode, setIsEditMode] = useState(false);
    const [isRepairMode, setIsRepairMode] = useState(false);

    const [formData, setFormData] = useState({
        detailEvaluasi: []
    });

    const [expandedIndices, setExpandedIndices] = useState([0]);

    const toggleExpand = (index) => {
        setExpandedIndices(prev =>
            prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
        );
    };

    const buildDetailByMaster = (masterList, existingDetails = []) => {
        return masterList.map((kompetensi) => {
            const existing = existingDetails.find(
                (detail) => String(detail.id_mst_evaluasi_mandiri) === String(kompetensi.id_mst_evaluasi_mandiri)
            );

            return {
                id_mst_evaluasi_mandiri: kompetensi.id_mst_evaluasi_mandiri,
                nilai_evaluasi_mandiri: existing?.nilai_evaluasi_mandiri ?? '',
                catatan_khusus_evaluasi: existing?.catatan_khusus_evaluasi ?? '',
                rekomendasi_evaluasi: existing?.rekomendasi_evaluasi ?? '',
                tindaklanjut_evaluasi: existing?.tindaklanjut_evaluasi ?? '',
                keterangan_evaluasi: existing?.keterangan_evaluasi ?? ''
            };
        });
    };

    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some(m => m.nama_menu === menuName);
    };

    const canCreate = hasAccess("evaluasi_mandiri_create");
    const canUpdate = hasAccess("evaluasi_mandiri_update");
    const hasAnyFilledField = formData.detailEvaluasi.some((detail) => (
        detail.nilai_evaluasi_mandiri !== ''
        && detail.nilai_evaluasi_mandiri !== null
        && detail.nilai_evaluasi_mandiri !== undefined
    ) || detail.catatan_khusus_evaluasi.trim()
        || detail.rekomendasi_evaluasi.trim()
        || detail.tindaklanjut_evaluasi.trim()
        || detail.keterangan_evaluasi.trim()
    );

    useEffect(() => {
        if (!user) return;
        fetchMasterKompetensi();
    }, [user]);

    // Set edit and repair flags immediately from location state
    useEffect(() => {
        if (location.state?.prefill) {
            const prefill = location.state.prefill;
            if (location.state.isEdit) {
                setEditId(prefill.id_tr_evaluasi_mandiri);
                setIsEditMode(true);
                setIsRepairMode(false);
            } else {
                setEditId(null);
                setIsEditMode(false);
                setIsRepairMode(true);
            }
        }
    }, [location.state]);

    // Prefill form values once master competence list is loaded
    useEffect(() => {
        if (location.state?.prefill && masterKompetensi.length > 0) {
            const prefill = location.state.prefill;
            const details = prefill.detail_evaluasi || prefill.detailEvaluasi || [];
            
            if (details.length > 0) {
                setFormData({
                    detailEvaluasi: buildDetailByMaster(masterKompetensi, details)
                });
            }
            
            window.history.replaceState({}, document.title);
        }
    }, [location.state, masterKompetensi]);

    const fetchMasterKompetensi = async () => {
        try {
            const response = await getMasterEvaluasiMandiri();
            const items = response?.data?.[0]?.data || [];
            setMasterKompetensi(items);
            setFormData((prev) => ({
                ...prev,
                detailEvaluasi: buildDetailByMaster(items, prev.detailEvaluasi)
            }));
        } catch (error) {
            alertError(error.message || "Gagal memuat master kompetensi evaluasi mandiri");
        }
    };

    const handleChange = (index, field, value) => {
        const newDetails = [...formData.detailEvaluasi];
        newDetails[index] = { ...newDetails[index], [field]: value };
        setFormData({ ...formData, detailEvaluasi: newDetails });
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();

        if (isEditMode && !canUpdate) {
            alertError("Anda tidak memiliki akses mengubah evaluasi.");
            return;
        }
        if (!isEditMode && !canCreate) {
            alertError("Anda tidak memiliki akses membuat evaluasi.");
            return;
        }

        if (masterKompetensi.length === 0) {
            alertError("Data kompetensi belum tersedia");
            return;
        }

        if (formData.detailEvaluasi.length !== masterKompetensi.length) {
            alertError("Semua kompetensi wajib diisi");
            return;
        }

        const invalid = formData.detailEvaluasi.some(d => !d.id_mst_evaluasi_mandiri || !d.nilai_evaluasi_mandiri);
        if (invalid) {
            alertError("Semua kompetensi dan nilainya wajib diisi");
            return;
        }

        const confirmText = isEditMode 
            ? "Apakah Anda yakin ingin memperbarui data evaluasi mandiri ini?" 
            : isRepairMode 
                ? "Apakah Anda yakin ingin mengirim perbaikan evaluasi mandiri ini? Data baru akan dibuat sebagai revisi." 
                : "Apakah Anda yakin ingin menyimpan data evaluasi mandiri ini?";

        const confirmed = await alertConfirm({
            title: isEditMode ? "Konfirmasi Perbarui" : isRepairMode ? "Konfirmasi Perbaikan" : "Konfirmasi Simpan",
            message: confirmText,
            confirmText: isEditMode ? "Ya, Perbarui" : isRepairMode ? "Ya, Perbaiki" : "Ya, Simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsSubmitting(true);

        try {
            const now = new Date();
            const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

            const detailEvaluasi = formData.detailEvaluasi.map((d) => ({
                ...d,
                id_mst_evaluasi_mandiri: d.id_mst_evaluasi_mandiri === '' || d.id_mst_evaluasi_mandiri === null || d.id_mst_evaluasi_mandiri === undefined
                    ? d.id_mst_evaluasi_mandiri
                    : Number(d.id_mst_evaluasi_mandiri),
                nilai_evaluasi_mandiri: d.nilai_evaluasi_mandiri === '' || d.nilai_evaluasi_mandiri === null || d.nilai_evaluasi_mandiri === undefined
                    ? d.nilai_evaluasi_mandiri
                    : Number(d.nilai_evaluasi_mandiri),
            }));
            const payload = {
                nip_karyawan: user?.nip_karyawan,
                tgl_evaluasi_mandiri: today,
                detailEvaluasi,
            };

            if (isEditMode) {
                await updateEvaluasiMandiri(editId, payload);
            } else {
                await createEvaluasiMandiri(payload);
            }

            alertSuccess(isEditMode ? "Evaluasi mandiri berhasil diperbarui!" : "Evaluasi mandiri berhasil disimpan!");
            navigate("/sdm/evaluasi-mandiri");
        } catch (error) {
            alertError(error.message || "Gagal menyimpan evaluasi mandiri");
            window.scrollTo(0, 0);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <div style={{ padding: 0 }}>
            <Card className="shadow-sm border-0 mb-4" style={{ borderRadius: '8px', overflow: 'hidden' }}>
                <CardHeader className="bg-white border-bottom py-3">
                    <CardTitle className="mb-0 text-dark" style={{ fontSize: '20px', fontWeight: 700 }}>
                        {isEditMode ? "Ubah Evaluasi Diri" : isRepairMode ? "Perbaiki Evaluasi Diri" : "Form Evaluasi Diri"}
                    </CardTitle>
                </CardHeader>

                <form onSubmit={handleFormSubmit}>
                    <CardBody className="p-4 bg-light-subtle">
                        <div className="mb-4">
                            <h4 className="fw-bold text-secondary mb-1" style={{ fontSize: '16px' }}>Penilaian Kompetensi</h4>
                            <p className="text-muted small mb-0">Isi penilaian mandiri dan catatan khusus untuk setiap kompetensi di bawah ini.</p>
                        </div>

                        <div className="d-flex flex-column gap-3">
                            {formData.detailEvaluasi.map((detail, index) => {
                                const isExpanded = expandedIndices.includes(index);
                                const competencyName = masterKompetensi.find(k => String(k.id_mst_evaluasi_mandiri) === String(detail.id_mst_evaluasi_mandiri))?.nama_kompetensi_evaluasi || "Kompetensi";

                                return (
                                    <div 
                                        key={index} 
                                        className="bg-white border rounded shadow-xs"
                                        style={{
                                            borderColor: isExpanded ? "var(--brand-primary-200)" : "#E2E8F0",
                                            overflow: "hidden",
                                            transition: "all 0.2s ease"
                                        }}
                                    >
                                        <div
                                            onClick={() => toggleExpand(index)}
                                            className="d-flex justify-content-between align-items-center p-3"
                                            style={{
                                                backgroundColor: isExpanded ? "var(--brand-primary-50)" : "#FAFAFA",
                                                cursor: "pointer",
                                                borderBottom: isExpanded ? "1px solid #E2E8F0" : "none",
                                                transition: "background-color 0.2s"
                                            }}
                                        >
                                            <div className="d-flex align-items-center gap-3">
                                                <div 
                                                    className="d-flex align-items-center justify-content-center fw-bold text-white"
                                                    style={{
                                                        width: "28px",
                                                        height: "28px",
                                                        borderRadius: "50%",
                                                        backgroundColor: detail.nilai_evaluasi_mandiri ? "var(--success)" : "var(--brand-primary-500)",
                                                        fontSize: "13px"
                                                    }}
                                                >
                                                    {index + 1}
                                                </div>
                                                <span className="fw-bold text-dark" style={{ fontSize: '15px' }}>
                                                    {competencyName}
                                                </span>
                                                {detail.nilai_evaluasi_mandiri && (
                                                    <span 
                                                        className="badge bg-success-subtle text-success border border-success-subtle fw-semibold px-2.5 py-1"
                                                        style={{ fontSize: "11px", borderRadius: "12px" }}
                                                    >
                                                        Terisi: {detail.nilai_evaluasi_mandiri}
                                                    </span>
                                                )}
                                            </div>
                                            <span 
                                                className="text-secondary"
                                                style={{
                                                    fontSize: "18px",
                                                    transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                                                    transition: "transform 0.2s"
                                                }}
                                            >
                                                ▼
                                            </span>
                                        </div>

                                        <div 
                                            style={{
                                                padding: isExpanded ? "20px" : "0",
                                                maxHeight: isExpanded ? "2000px" : "0",
                                                opacity: isExpanded ? 1 : 0,
                                                overflow: "hidden",
                                                transition: "all 0.3s ease-in-out",
                                                backgroundColor: "#FFFFFF"
                                            }}
                                        >
                                            <div className="mb-3">
                                                <label className="form-label fw-semibold text-secondary mb-2" style={{ fontSize: '13px' }}>
                                                    Nilai (0-100) <span className="text-danger">*</span>
                                                </label>
                                                <div 
                                                    className="d-flex align-items-center gap-3 flex-wrap p-3 rounded border"
                                                    style={{ backgroundColor: "#F8FAFC", borderColor: "#E2E8F0" }}
                                                >
                                                    {[
                                                        { label: "BS (Baik Sekali)", value: 100 },
                                                        { label: "B (Baik)", value: 75 },
                                                        { label: "C (Cukup)", value: 50 },
                                                        { label: "K (Kurang)", value: 25 }
                                                    ].map((opt, optIndex) => (
                                                        <label
                                                            key={opt.value}
                                                            className="d-flex align-items-center gap-2 px-3 py-2 border rounded cursor-pointer select-none mb-0"
                                                            style={{
                                                                cursor: "pointer",
                                                                backgroundColor: Number(detail.nilai_evaluasi_mandiri) === opt.value ? "var(--brand-primary-50)" : "#FFFFFF",
                                                                borderColor: Number(detail.nilai_evaluasi_mandiri) === opt.value ? "var(--brand-primary-400)" : "#CBD5E1",
                                                                borderRadius: "6px",
                                                                transition: "all 0.15s ease"
                                                            }}
                                                        >
                                                            <input
                                                                type="radio"
                                                                name={`nilai_${index}`}
                                                                value={opt.value}
                                                                checked={Number(detail.nilai_evaluasi_mandiri) === opt.value}
                                                                onChange={() => handleChange(index, 'nilai_evaluasi_mandiri', opt.value)}
                                                                required={optIndex === 0}
                                                                style={{ accentColor: "var(--brand-primary-500)", width: "16px", height: "16px", cursor: "pointer" }}
                                                            />
                                                            <span 
                                                                className="fw-semibold text-dark"
                                                                style={{ fontSize: "13.5px" }}
                                                            >
                                                                {opt.label}
                                                            </span>
                                                            <span className="text-muted small">({opt.value})</span>
                                                        </label>
                                                    ))}
                                                </div>
                                            </div>

                                            <FormTextarea
                                                label="Catatan Khusus"
                                                value={detail.catatan_khusus_evaluasi}
                                                onChange={(e) => handleChange(index, 'catatan_khusus_evaluasi', e.target.value)}
                                                placeholder="Catatan khusus untuk kompetensi ini..."
                                                rows={2}
                                            />

                                            <div className="flex flex-wrap gap-2">
                                                <div className="flex-1">
                                                    <FormTextarea
                                                        label="Rekomendasi"
                                                        value={detail.rekomendasi_evaluasi}
                                                        onChange={(e) => handleChange(index, 'rekomendasi_evaluasi', e.target.value)}
                                                        placeholder="Rekomendasi pengembangan..."
                                                        rows={2}
                                                    />
                                                </div>
                                                <div className="flex-1">
                                                    <FormTextarea
                                                        label="Tindak Lanjut"
                                                        value={detail.tindaklanjut_evaluasi}
                                                        onChange={(e) => handleChange(index, 'tindaklanjut_evaluasi', e.target.value)}
                                                        placeholder="Rencana tindak lanjut..."
                                                        rows={2}
                                                    />
                                                </div>
                                            </div>

                                            <FormInput
                                                label="Keterangan"
                                                value={detail.keterangan_evaluasi}
                                                onChange={(e) => handleChange(index, 'keterangan_evaluasi', e.target.value)}
                                                placeholder="Catatan opsional..."
                                            />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardBody>

                    <CardFooter className="d-flex justify-content-end gap-2 py-3 px-4 bg-light border-top">
                        <Button
                            type="button"
                            onClick={() => navigate("/sdm/evaluasi-mandiri")}
                            variant="outline"
                        >
                            Batal
                        </Button>
                        <Button
                            type="submit"
                            disabled={isSubmitting || !hasAnyFilledField}
                            variant="primary"
                            title={!hasAnyFilledField ? "Isi minimal satu field terlebih dahulu." : undefined}
                        >
                            {isSubmitting ? "Menyimpan..." : isEditMode ? "Update Evaluasi" : "Simpan Evaluasi"}
                        </Button>
                    </CardFooter>
                </form>
            </Card>
        </div>
    );
}

export default CreateEvaluasiMandiri;
