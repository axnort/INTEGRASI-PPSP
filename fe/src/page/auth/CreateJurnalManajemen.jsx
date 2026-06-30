import { useEffect, useState } from "react";
import { createJurnalManajemen } from "../../api/jurnal-manajemen-api.js";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";

// Reusable Premium UI Components
import { Card, CardBody } from "../../components/ui/Card.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";

function CreateJurnalManajemen() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, loading } = useAuth();
    
    const [formData, setFormData] = useState({
        nip_karyawan: user?.nip_karyawan || "",
        ketugasan_manajemen: "",
        minggu_manajemen: "",
        tgl_penyerahan_manajemen: "",
        nip_validator_manajemen: "",
        detail_jurnal: []
    });

    const [detailForm, setDetailForm] = useState({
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
    });
    
    const [validationErrors, setValidationErrors] = useState({});
    const { success: alertSuccess, error: alertError, confirm } = useAlert();
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const prefill = location.state?.prefill;
        if (!prefill) return;

        setFormData(prev => ({
            ...prev,
            ketugasan_manajemen: prefill.ketugasan_manajemen || "",
            minggu_manajemen: prefill.minggu_manajemen || "",
            tgl_penyerahan_manajemen: prefill.tgl_penyerahan_manajemen || "",
            detail_jurnal: Array.isArray(prefill.detail_jurnal) ? prefill.detail_jurnal : [],
        }));
    }, [location.state]);

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <div className="w-10 h-10 border-4 border-brand-primary-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );
    if (!user) return <Navigate to="/login" replace />;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (validationErrors[name]) {
            const errors = { ...validationErrors };
            delete errors[name];
            setValidationErrors(errors);
        }
    };

    const handleDetailChange = (e) => {
        const { name, value } = e.target;
        setDetailForm(prev => ({ ...prev, [name]: value }));
    };

    const handleAddDetail = (e) => {
        e.preventDefault();
        if (!detailForm.dt_tgl_jurnal_manajemen || !detailForm.dt_program_manajemen ||
            !detailForm.dt_kegiatan_manajemen || !detailForm.dt_indikator_manajemen ||
            !detailForm.dt_sasaran_manajemen || !detailForm.dt_target_manajemen) {
            alertError("Semua field detail wajib (bertanda *) harus diisi");
            return;
        }
        setFormData(prev => ({
            ...prev,
            detail_jurnal: [...prev.detail_jurnal, { ...detailForm }]
        }));
        setDetailForm({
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
        });
    };

    const handleRemoveDetail = (index) => {
        setFormData(prev => ({
            ...prev,
            detail_jurnal: prev.detail_jurnal.filter((_, i) => i !== index)
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setValidationErrors({});

        if (!formData.ketugasan_manajemen || !formData.minggu_manajemen ||
            !formData.tgl_penyerahan_manajemen || formData.detail_jurnal.length === 0) {
            alertError("Semua field wajib harus diisi dan minimal terdapat 1 baris detail jurnal.");
            return;
        }

        const isConfirmed = await confirm({
            title: "Simpan Jurnal Manajemen",
            message: "Apakah Anda yakin data jurnal manajemen yang diisi sudah benar dan ingin menyimpannya?",
            confirmText: "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!isConfirmed) return;

        setIsSubmitting(true);

        try {
            await createJurnalManajemen(formData);
            alertSuccess("Jurnal manajemen berhasil disimpan.");
            setTimeout(() => {
                navigate("/sdm/daftar-jurnal-manajemen");
            }, 1500);
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            alertError(error.message || "Terjadi kesalahan sistem saat menyimpan data.");
            window.scrollTo(0, 0);
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderError = (field) => {
        if (validationErrors[field]) {
            return <div className="text-danger small mt-1">{validationErrors[field][0]}</div>;
        }
        return null;
    };

    return (
        <div style={{ padding: "0", maxWidth: "100%", margin: "0 auto" }}>
            {/* Header / Navigation Back */}
            <div className="d-flex justify-content-between align-items-center mb-3">
                <Button
                    variant="outline"
                    onClick={() => navigate("/sdm/daftar-jurnal-manajemen")}
                    className="d-flex align-items-center gap-2"
                    style={{ borderRadius: '8px' }}
                >
                    <i className="bi bi-arrow-left"></i>
                    Kembali
                </Button>
            </div>

            <Card className="shadow-sm border-0 mb-4" style={{ borderRadius: '8px' }}>
                <CardBody className="p-4 bg-white">
                    <form onSubmit={handleSubmit}>
                        
                        {/* SECTION I: Header Info */}
                        <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light d-flex align-items-center gap-2" style={{ fontSize: '16px' }}>
                            <i className="bi bi-journal-text text-primary"></i>
                            Informasi Jurnal Manajemen
                        </h5>
                        
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "16px", marginBottom: "24px" }}>
                            <FormInput
                                label="NIP Karyawan"
                                value={formData.nip_karyawan}
                                disabled
                                style={{ backgroundColor: "#F1F5F9", cursor: "not-allowed" }}
                            />
                            
                            <FormInput
                                label="Ketugasan Manajemen"
                                name="ketugasan_manajemen"
                                value={formData.ketugasan_manajemen}
                                onChange={handleChange}
                                placeholder="Contoh: Kepala Program Keahlian"
                                required
                                error={validationErrors.ketugasan_manajemen}
                            />

                            <FormInput
                                label="Minggu Manajemen"
                                name="minggu_manajemen"
                                value={formData.minggu_manajemen}
                                onChange={handleChange}
                                placeholder="Contoh: 12"
                                required
                                error={validationErrors.minggu_manajemen}
                            />

                            <FormInput
                                label="Tanggal Penyerahan"
                                type="date"
                                name="tgl_penyerahan_manajemen"
                                value={formData.tgl_penyerahan_manajemen}
                                onChange={handleChange}
                                required
                                error={validationErrors.tgl_penyerahan_manajemen}
                            />

                            <FormInput
                                label="NIP Validator"
                                name="nip_validator_manajemen"
                                value={formData.nip_validator_manajemen}
                                onChange={handleChange}
                                placeholder="NIP Atasan / Validator"
                                error={validationErrors.nip_validator_manajemen}
                            />
                        </div>

                        {/* SECTION II: Input Detail */}
                        <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light d-flex align-items-center gap-2" style={{ fontSize: '16px' }}>
                            <i className="bi bi-plus-circle-dotted text-primary"></i>
                            Tambah Detail Jurnal
                        </h5>

                        <div className="p-3 mb-4" style={{ backgroundColor: "#F8FAFC", borderRadius: "8px", border: "1px solid #E2E8F0" }}>
                            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "14px", marginBottom: "16px" }}>
                                <FormInput
                                    label="Tanggal Jurnal"
                                    type="date"
                                    name="dt_tgl_jurnal_manajemen"
                                    value={detailForm.dt_tgl_jurnal_manajemen}
                                    onChange={handleDetailChange}
                                />
                                <FormInput
                                    label="Program Manajemen"
                                    name="dt_program_manajemen"
                                    value={detailForm.dt_program_manajemen}
                                    onChange={handleDetailChange}
                                    placeholder="Nama Program Kerja"
                                />
                                <div style={{ gridColumn: "1 / -1" }}>
                                    <FormTextarea
                                        label="Kegiatan Manajemen"
                                        name="dt_kegiatan_manajemen"
                                        value={detailForm.dt_kegiatan_manajemen}
                                        onChange={handleDetailChange}
                                        placeholder="Uraian kegiatan yang dilaksanakan..."
                                        rows={3}
                                    />
                                </div>
                                <FormInput
                                    label="Indikator Manajemen"
                                    name="dt_indikator_manajemen"
                                    value={detailForm.dt_indikator_manajemen}
                                    onChange={handleDetailChange}
                                    placeholder="Indikator keberhasilan"
                                />
                                <FormInput
                                    label="Sasaran Manajemen"
                                    name="dt_sasaran_manajemen"
                                    value={detailForm.dt_sasaran_manajemen}
                                    onChange={handleDetailChange}
                                    placeholder="Sasaran kegiatan"
                                />
                                <FormInput
                                    label="Target Manajemen"
                                    name="dt_target_manajemen"
                                    value={detailForm.dt_target_manajemen}
                                    onChange={handleDetailChange}
                                    placeholder="Target capaian"
                                />
                                <FormTextarea
                                    label="Kendala Manajemen (Opsional)"
                                    name="dt_kendala_manajemen"
                                    value={detailForm.dt_kendala_manajemen}
                                    onChange={handleDetailChange}
                                    placeholder="Kendala lapangan..."
                                    rows={2}
                                />
                                <FormTextarea
                                    label="Saran Manajemen (Opsional)"
                                    name="dt_saran_manajemen"
                                    value={detailForm.dt_saran_manajemen}
                                    onChange={handleDetailChange}
                                    placeholder="Saran perbaikan..."
                                    rows={2}
                                />
                                <FormTextarea
                                    label="Solusi Manajemen (Opsional)"
                                    name="dt_solusi_manajemen"
                                    value={detailForm.dt_solusi_manajemen}
                                    onChange={handleDetailChange}
                                    placeholder="Solusi kendala..."
                                    rows={2}
                                />
                                <FormInput
                                    label="Keterangan (Opsional)"
                                    name="dt_ket_manajemen"
                                    value={detailForm.dt_ket_manajemen}
                                    onChange={handleDetailChange}
                                    placeholder="Keterangan tambahan"
                                />
                            </div>
                            <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={handleAddDetail}
                                className="d-flex align-items-center gap-1"
                            >
                                <i className="bi bi-plus-lg"></i>
                                Tambah ke Daftar Detail
                            </Button>
                        </div>

                        {/* SECTION III: Daftar Detail Rows */}
                        {formData.detail_jurnal.length > 0 && (
                            <div className="mb-4 p-3" style={{ backgroundColor: "#F1F5F9", borderRadius: "8px" }}>
                                <h6 className="fw-bold mb-3 d-flex align-items-center justify-content-between text-dark">
                                    <span>Daftar Detail Jurnal ({formData.detail_jurnal.length})</span>
                                </h6>
                                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                                    {formData.detail_jurnal.map((detail, index) => (
                                        <div key={index} className="bg-white p-3 border rounded shadow-sm d-flex justify-content-between align-items-center" style={{ gap: "16px" }}>
                                            <div style={{ minWidth: 0, flex: 1 }}>
                                                <div className="d-flex align-items-center gap-2 mb-1">
                                                    <span className="badge bg-secondary font-monospace" style={{ fontSize: "11px" }}>{detail.dt_tgl_jurnal_manajemen}</span>
                                                    <strong className="text-dark" style={{ fontSize: "14px" }}>{detail.dt_program_manajemen}</strong>
                                                </div>
                                                <p className="text-muted mb-0 small" style={{ whiteSpace: "pre-line" }}>{detail.dt_kegiatan_manajemen}</p>
                                            </div>
                                            <Button
                                                type="button"
                                                variant="danger"
                                                size="sm"
                                                onClick={() => handleRemoveDetail(index)}
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {renderError("detail_jurnal")}

                        {/* Submit Actions */}
                        <div style={{ marginTop: "24px", display: "flex", gap: "12px", borderTop: "1px solid #EDF2F7", paddingTop: "20px", justifyContent: "flex-end" }}>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => navigate("/sdm/daftar-jurnal-manajemen")}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                variant="primary"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? "Menyimpan Jurnal..." : "Simpan Jurnal"}
                            </Button>
                        </div>
                    </form>
                </CardBody>
            </Card>
        </div>
    );
}

export default CreateJurnalManajemen;
