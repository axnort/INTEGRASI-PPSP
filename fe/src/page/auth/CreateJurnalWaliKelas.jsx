import { useEffect, useState } from "react";
import { createJurnalWaliKelas } from "../../api/jurnal-wali-kelas-api.js";
import { useLocation, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";

function CreateJurnalWaliKelas() {
    const navigate = useNavigate();
    const location = useLocation();
    const { user, loading } = useAuth();
    
    const [formData, setFormData] = useState({
        nip_karyawan: user?.nip_karyawan || "",
        ketugasan_wali: "",
        minggu_wali: "",
        tgl_penyerahan_wali: "",
        nip_validator_wali: "",
        detail_jurnal: []
    });

    const [detailForm, setDetailForm] = useState({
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
    });
    
    const [validationErrors, setValidationErrors] = useState({});
    const { success: alertSuccess, error: alertError } = useAlert();
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        const prefill = location.state?.prefill;
        if (!prefill) return;

        setFormData(prev => ({
            ...prev,
            ketugasan_wali: prefill.ketugasan_wali || "",
            minggu_wali: prefill.minggu_wali || "",
            tgl_penyerahan_wali: prefill.tgl_penyerahan_wali || "",
            detail_jurnal: Array.isArray(prefill.detail_jurnal) ? prefill.detail_jurnal : [],
        }));
    }, [location.state]);

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleDetailChange = (e) => {
        const { name, value } = e.target;
        setDetailForm(prev => ({ ...prev, [name]: value }));
    };

    const handleAddDetail = (e) => {
        e.preventDefault();
        if (!detailForm.dt_tgl_jurnal_wali || !detailForm.dt_program_wali ||
            !detailForm.dt_kegiatan_wali || !detailForm.dt_indikator_wali ||
            !detailForm.dt_sasaran_wali || !detailForm.dt_target_wali) {
            alertError("Semua field detail harus diisi");
            return;
        }
        setFormData(prev => ({
            ...prev,
            detail_jurnal: [...prev.detail_jurnal, { ...detailForm }]
        }));
        setDetailForm({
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
        setIsSubmitting(true);

        if (!formData.ketugasan_wali || !formData.minggu_wali ||
            !formData.tgl_penyerahan_wali || formData.detail_jurnal.length === 0) {
            alertError("Semua field harus diisi dan minimal ada 1 detail");
            setIsSubmitting(false);
            return;
        }

        try {
            await createJurnalWaliKelas(formData);
            alertSuccess("Jurnal wali kelas berhasil disimpan.");
            setTimeout(() => {
                navigate("/dashboard");
            }, 2000);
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
            return <div className="text-caption" style={{ color: "var(--error)", marginTop: "4px" }}>{validationErrors[field][0]}</div>;
        }
        return null;
    };

    return (
        <div style={{ padding: "0", maxWidth: "100%", margin: "0 auto" }}>
            <h2 style={{ marginBottom: "var(--space-3)" }}>Mengisi Jurnal Wali Kelas</h2>

            <div className="card">
                <form onSubmit={handleSubmit}>
                    
                    <h4 style={{ color: "var(--brand-primary-500)", marginBottom: "var(--space-2)", borderBottom: "1px solid #E0E0E0", paddingBottom: "var(--space-1)" }}>Informasi Jurnal Wali Kelas</h4>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)", marginBottom: "var(--space-4)" }}>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>NIP Karyawan</label><br/>
                            <input type="text" className="input-field" value={formData.nip_karyawan} disabled style={{ backgroundColor: "#f5f5f5" }} />
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Ketugasan Wali Kelas *</label><br/>
                            <input type="text" className="input-field" name="ketugasan_wali" value={formData.ketugasan_wali} onChange={handleChange} required />
                            {renderError("ketugasan_wali")}
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Minggu Wali Kelas *</label><br/>
                            <input type="text" className="input-field" name="minggu_wali" value={formData.minggu_wali} onChange={handleChange} required />
                            {renderError("minggu_wali")}
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Tanggal Penyerahan *</label><br/>
                            <input type="date" className="input-field" name="tgl_penyerahan_wali" value={formData.tgl_penyerahan_wali} onChange={handleChange} required />
                            {renderError("tgl_penyerahan_wali")}
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>NIP Validator</label><br/>
                            <input type="text" className="input-field" name="nip_validator_wali" value={formData.nip_validator_wali} onChange={handleChange} />
                            {renderError("nip_validator_wali")}
                        </div>
                    </div>

                    <h4 style={{ color: "var(--brand-primary-500)", marginBottom: "var(--space-2)", borderBottom: "1px solid #E0E0E0", paddingBottom: "var(--space-1)" }}>Detail Jurnal Wali Kelas</h4>
                    
                    <div style={{ backgroundColor: "#f9f9f9", padding: "var(--space-3)", borderRadius: "var(--radius-small)", marginBottom: "var(--space-3)" }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)", marginBottom: "var(--space-2)" }}>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Tanggal Jurnal *</label><br/>
                                <input type="date" className="input-field" name="dt_tgl_jurnal_wali" value={detailForm.dt_tgl_jurnal_wali} onChange={handleDetailChange} required />
                            </div>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Program Wali Kelas *</label><br/>
                                <input type="text" className="input-field" name="dt_program_wali" value={detailForm.dt_program_wali} onChange={handleDetailChange} required />
                            </div>
                            <div style={{ gridColumn: "1 / -1" }}>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Kegiatan Wali Kelas *</label><br/>
                                <textarea className="input-field" name="dt_kegiatan_wali" value={detailForm.dt_kegiatan_wali} onChange={handleDetailChange} required rows="3" style={{width: "100%"}}></textarea>
                            </div>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Indikator Wali Kelas *</label><br/>
                                <input type="text" className="input-field" name="dt_indikator_wali" value={detailForm.dt_indikator_wali} onChange={handleDetailChange} required />
                            </div>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Sasaran Wali Kelas *</label><br/>
                                <input type="text" className="input-field" name="dt_sasaran_wali" value={detailForm.dt_sasaran_wali} onChange={handleDetailChange} required />
                            </div>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Target Wali Kelas *</label><br/>
                                <input type="text" className="input-field" name="dt_target_wali" value={detailForm.dt_target_wali} onChange={handleDetailChange} required />
                            </div>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Kendala Wali Kelas</label><br/>
                                <textarea className="input-field" name="dt_kendala_wali" value={detailForm.dt_kendala_wali} onChange={handleDetailChange} rows="2" style={{width: "100%"}}></textarea>
                            </div>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Saran Wali Kelas</label><br/>
                                <textarea className="input-field" name="dt_saran_wali" value={detailForm.dt_saran_wali} onChange={handleDetailChange} rows="2" style={{width: "100%"}}></textarea>
                            </div>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Solusi Wali Kelas</label><br/>
                                <textarea className="input-field" name="dt_solusi_wali" value={detailForm.dt_solusi_wali} onChange={handleDetailChange} rows="2" style={{width: "100%"}}></textarea>
                            </div>
                            <div>
                                <label className="text-body-regular" style={{ fontWeight: 500 }}>Keterangan</label><br/>
                                <input type="text" className="input-field" name="dt_ket_wali" value={detailForm.dt_ket_wali} onChange={handleDetailChange} />
                            </div>
                        </div>
                        <button type="button" onClick={handleAddDetail} className="btn-secondary" style={{ padding: "8px 16px", backgroundColor: "var(--brand-secondary-500)", color: "white", border: "none" }}>
                            + Tambah Detail
                        </button>
                    </div>

                    {formData.detail_jurnal.length > 0 && (
                        <div style={{ marginBottom: "var(--space-3)", padding: "var(--space-2)", backgroundColor: "#f5f5f5", borderRadius: "var(--radius-small)" }}>
                            <h5 style={{ marginTop: 0 }}>Daftar Detail ({formData.detail_jurnal.length})</h5>
                            {formData.detail_jurnal.map((detail, index) => (
                                <div key={index} style={{ backgroundColor: "white", padding: "var(--space-2)", marginBottom: "var(--space-2)", borderRadius: "var(--radius-small)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <span className="text-body-small">{detail.dt_tgl_jurnal_wali} - {detail.dt_program_wali}</span>
                                    <button type="button" onClick={() => handleRemoveDetail(index)} style={{ padding: "4px 8px", backgroundColor: "var(--error)", color: "white", border: "none", borderRadius: "4px", cursor: "pointer" }}>
                                        Hapus
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}

                    <div style={{ marginTop: "var(--space-4)", display: "flex", gap: "var(--space-2)", borderTop: "1px solid #E0E0E0", paddingTop: "var(--space-3)" }}>
                        <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ padding: "10px 24px", cursor: isSubmitting ? "not-allowed" : "pointer", boxShadow: "none" }}>
                            {isSubmitting ? "Menyimpan..." : "Simpan Jurnal"}
                        </button>
                        <button type="button" onClick={() => navigate("/dashboard")} className="btn-secondary" style={{ padding: "10px 24px", backgroundColor: "transparent", color: "var(--text-high-emphasis)", border: "1px solid #ccc" }}>
                            Kembali
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CreateJurnalWaliKelas;
