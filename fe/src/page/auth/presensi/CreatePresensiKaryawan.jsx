import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "../../../context/AuthContext.jsx";
import { Navigate } from "react-router";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function CreatePresensiKaryawan() {
    const navigate = useNavigate();
    const { user, loading } = useAuth();
    
    const [formData, setFormData] = useState({
        tgl_masuk: "",
        jam_masuk: "",
        jam_keluar: "",
    });
    
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    if (loading) return <div style={{ padding: "var(--space-4)" }}>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (validationErrors[name]) {
            setValidationErrors(prev => ({ ...prev, [name]: "" }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setValidationErrors({});
        setErrorMsg("");
        setSuccessMsg("");
        setIsSubmitting(true);

        // Validation
        const errors = {};
        if (!formData.tgl_masuk) errors.tgl_masuk = "Tanggal masuk harus diisi";
        if (!formData.jam_masuk) errors.jam_masuk = "Jam masuk harus diisi";
        if (!formData.jam_keluar) errors.jam_keluar = "Jam keluar harus diisi";
        
        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setIsSubmitting(false);
            return;
        }

        try {
            const token = localStorage.getItem("token");
            
            // Prepare data to send
            const payload = {
                tgl_masuk: formData.tgl_masuk,
                jam_masuk: formData.jam_masuk,
                jam_keluar: formData.jam_keluar,
            };

            const res = await fetch(`${API_URL}/presensi-karyawan/create`, {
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
                throw new Error(data.message || "Gagal membuat presensi");
            }

            setSuccessMsg("Presensi berhasil dicatat");
            setTimeout(() => {
                navigate("/presensi-saya-karyawan");
            }, 1500);
        } catch (error) {
            setErrorMsg(error.message || "Gagal membuat presensi");
            console.error(error);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div style={{ padding: "0" }}>
            {successMsg && (
                <div style={{
                    backgroundColor: "#E8F5E9",
                    color: "var(--success)",
                    padding: "var(--space-3)",
                    borderRadius: "var(--radius-small)",
                    marginBottom: "var(--space-3)",
                    borderLeft: "4px solid var(--success)"
                }}>
                    {successMsg}
                </div>
            )}

            {errorMsg && (
                <div style={{
                    backgroundColor: "#FFEBEE",
                    color: "var(--error)",
                    padding: "var(--space-3)",
                    borderRadius: "var(--radius-small)",
                    marginBottom: "var(--space-3)",
                    borderLeft: "4px solid var(--error)"
                }}>
                    {errorMsg}
                </div>
            )}

            <div className="flexbar">
                <h2 style={{ margin: 0 }}>Catat Presensi</h2>
            </div>

            <div style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "var(--radius-medium)",
                border: "1px solid #E0E0E0",
                padding: "var(--space-4)",
                marginTop: "var(--space-3)"
            }}>
                <form onSubmit={handleSubmit}>
                    {/* Tanggal Masuk */}
                    <div style={{ marginBottom: "var(--space-3)" }}>
                        <label style={{ display: "block", marginBottom: "var(--space-2)", fontWeight: 600, color: "var(--text-high-emphasis)" }}>
                            Tanggal Masuk <span style={{ color: "var(--error)" }}>*</span>
                        </label>
                        <input
                            type="date"
                            name="tgl_masuk"
                            value={formData.tgl_masuk}
                            onChange={handleChange}
                            style={{
                                width: "100%",
                                padding: "var(--space-2)",
                                border: `1px solid ${validationErrors.tgl_masuk ? "var(--error)" : "#CCCCCC"}`,
                                borderRadius: "var(--radius-small)",
                                fontFamily: "inherit",
                                fontSize: "14px"
                            }}
                        />
                        {validationErrors.tgl_masuk && (
                            <span style={{ color: "var(--error)", fontSize: "12px", display: "block", marginTop: "4px" }}>
                                {validationErrors.tgl_masuk}
                            </span>
                        )}
                    </div>

                    {/* Jam Masuk */}
                    <div style={{ marginBottom: "var(--space-3)" }}>
                        <label style={{ display: "block", marginBottom: "var(--space-2)", fontWeight: 600, color: "var(--text-high-emphasis)" }}>
                            Jam Masuk <span style={{ color: "var(--error)" }}>*</span>
                        </label>
                        <input
                            type="time"
                            name="jam_masuk"
                            value={formData.jam_masuk}
                            onChange={handleChange}
                            style={{
                                width: "100%",
                                padding: "var(--space-2)",
                                border: `1px solid ${validationErrors.jam_masuk ? "var(--error)" : "#CCCCCC"}`,
                                borderRadius: "var(--radius-small)",
                                fontFamily: "inherit",
                                fontSize: "14px"
                            }}
                        />
                        {validationErrors.jam_masuk && (
                            <span style={{ color: "var(--error)", fontSize: "12px", display: "block", marginTop: "4px" }}>
                                {validationErrors.jam_masuk}
                            </span>
                        )}
                    </div>

                    {/* Jam Keluar */}
                    <div style={{ marginBottom: "var(--space-3)" }}>
                        <label style={{ display: "block", marginBottom: "var(--space-2)", fontWeight: 600, color: "var(--text-high-emphasis)" }}>
                            Jam Keluar <span style={{ color: "var(--error)" }}>*</span>
                        </label>
                        <input
                            type="time"
                            name="jam_keluar"
                            value={formData.jam_keluar}
                            onChange={handleChange}
                            style={{
                                width: "100%",
                                padding: "var(--space-2)",
                                border: `1px solid ${validationErrors.jam_keluar ? "var(--error)" : "#CCCCCC"}`,
                                borderRadius: "var(--radius-small)",
                                fontFamily: "inherit",
                                fontSize: "14px"
                            }}
                        />
                        {validationErrors.jam_keluar && (
                            <span style={{ color: "var(--error)", fontSize: "12px", display: "block", marginTop: "4px" }}>
                                {validationErrors.jam_keluar}
                            </span>
                        )}
                    </div>

                    {/* Submit Button */}
                    <div style={{ display: "flex", gap: "var(--space-2)", marginTop: "var(--space-4)" }}>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            style={{
                                backgroundColor: isSubmitting ? "#CCCCCC" : "var(--brand-primary-500)",
                                color: "#FFFFFF",
                                border: "none",
                                padding: "var(--space-2) var(--space-4)",
                                borderRadius: "var(--radius-small)",
                                fontWeight: 600,
                                cursor: isSubmitting ? "not-allowed" : "pointer",
                                fontSize: "14px"
                            }}
                        >
                            {isSubmitting ? "Menyimpan..." : "Simpan Presensi"}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate("/presensi-saya-karyawan")}
                            style={{
                                backgroundColor: "#F5F5F5",
                                color: "var(--text-high-emphasis)",
                                border: "1px solid #CCCCCC",
                                padding: "var(--space-2) var(--space-4)",
                                borderRadius: "var(--radius-small)",
                                fontWeight: 600,
                                cursor: "pointer",
                                fontSize: "14px"
                            }}
                        >
                            Batal
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default CreatePresensiKaryawan;
