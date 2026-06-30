import { useState, useEffect } from "react";
import AlertBox from "../../components/AlertBox.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function ManageMstPkg({ idProp, onClose, onSuccess }) {
    const id = idProp;
    const isEditMode = Boolean(id);

    const [formData, setFormData] = useState({
        nama_kompetensi_pkg: "",
        jenis_kompetensi_pkg: "",
        bobot_kompetensi_pkg: "",
    });

    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [loadingData, setLoadingData] = useState(isEditMode);
    const [showConfirmUpdateModal, setShowConfirmUpdateModal] = useState(false);
    const [totalBobotAktif, setTotalBobotAktif] = useState(null);

    // Fetch existing data for edit mode
    useEffect(() => {
        // Fetch total bobot aktif dari semua kompetensi yang aktif
        const token = localStorage.getItem("token");
        fetch(`${API_URL}/mst-pkg?per_page=100`, {
            headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        })
            .then(res => res.json())
            .then(data => {
                if (data.status && data.data) {
                    const list = data.data[0]?.data || data.data[0] || [];
                    const activeItems = Array.isArray(list) ? list.filter(i => !i.is_delete) : [];
                    const total = activeItems
                        .filter(i => isEditMode ? i.id_mst_pkg !== id : true)
                        .reduce((sum, i) => sum + (parseFloat(i.bobot_kompetensi_pkg) || 0), 0);
                    setTotalBobotAktif(Math.round(total * 100) / 100);
                }
            })
            .catch(() => {});

        if (isEditMode) {
            setLoadingData(true);
            fetch(`${API_URL}/mst-pkg/${id}`, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            })
                .then((res) => res.json())
                .then((data) => {
                    if (data.status && data.data) {
                        setFormData({
                            nama_kompetensi_pkg: data.data.nama_kompetensi_pkg || "",
                            jenis_kompetensi_pkg: data.data.jenis_kompetensi_pkg || "",
                            bobot_kompetensi_pkg: data.data.bobot_kompetensi_pkg || "",
                        });
                    } else {
                        setErrorMsg(data.message || "Gagal mengambil data PKG.");
                    }
                })
                .catch((err) => {
                    setErrorMsg(err.message || "Terjadi kesalahan sistem.");
                })
                .finally(() => {
                    setLoadingData(false);
                });
        }
    }, [id, isEditMode]);

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]: type === "checkbox" ? checked : value,
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setValidationErrors({});
        setErrorMsg("");
        setSuccessMsg("");
        
        if (!formData.nama_kompetensi_pkg.trim()) {
            setErrorMsg("Nama Kompetensi wajib diisi.");
            return;
        }
        
        if (!formData.jenis_kompetensi_pkg.trim()) {
            setErrorMsg("Jenis Kompetensi wajib diisi.");
            return;
        }

        const bobotBaru = parseFloat(formData.bobot_kompetensi_pkg) || 0;
        if (totalBobotAktif !== null && (totalBobotAktif + bobotBaru) > 100) {
            const sisa = Math.round((100 - totalBobotAktif) * 100) / 100;
            setErrorMsg(`Total bobot kompetensi aktif akan menjadi ${totalBobotAktif + bobotBaru}%, melebihi batas 100%. Sisa bobot yang tersedia: ${sisa}%.`);
            return;
        }

        if (isEditMode) {
            setShowConfirmUpdateModal(true);
        } else {
            processSubmit();
        }
    };

    const processSubmit = async () => {
        setIsSubmitting(true);

        const payload = {
            nama_kompetensi_pkg: formData.nama_kompetensi_pkg.trim(),
            jenis_kompetensi_pkg: formData.jenis_kompetensi_pkg.trim(),
            bobot_kompetensi_pkg: parseFloat(formData.bobot_kompetensi_pkg) || 0,
        };

        try {
            const token = localStorage.getItem("token");
            const fetchUrl = isEditMode 
                ? `${API_URL}/mst-pkg/update/${id}` 
                : `${API_URL}/mst-pkg/create`;
            
            const method = isEditMode ? "PUT" : "POST";
                
            const response = await fetch(fetchUrl, {
                method: method,
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            const data = await response.json();

            if (!response.ok || !data.status) {
                if (response.status === 422 && data.errors) {
                    setValidationErrors(data.errors);
                    const firstError = Object.values(data.errors)[0][0];
                    throw new Error(firstError);
                }
                throw new Error(data.message || "Gagal menyimpan data PKG.");
            }

            setSuccessMsg(isEditMode ? "Item Kompetensi PKG berhasil diperbarui!" : "Item Kompetensi PKG berhasil disimpan!");
            
            if (!isEditMode) {
                setFormData({ nama_kompetensi_pkg: "", jenis_kompetensi_pkg: "", bobot_kompetensi_pkg: "" });
            }

            setTimeout(() => {
                if (onSuccess) {
                    onSuccess();
                }
            }, 1500);
        } catch (error) {
            setErrorMsg(error.message || "Terjadi kesalahan sistem.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderError = (field) => {
        if (validationErrors[field]) {
            return (
                <div className="text-caption" style={{ color: "var(--error)", marginTop: "4px" }}>
                    {validationErrors[field][0]}
                </div>
            );
        }
        return null;
    };

    if (loadingData) {
        return <div style={{ padding: "var(--space-4)", textAlign: "center" }}>Memuat formulir...</div>;
    }

    return (
        <div style={{ position: "relative" }}>
            {/* Update Confirmation Modal */}
            {showConfirmUpdateModal && (
                <div style={{
                    position: "absolute", top: 0, left: 0, right: 0, bottom: 0, 
                    backgroundColor: "rgba(255,255,255,0.9)", zIndex: 10, 
                    display: "flex", justifyContent: "center", alignItems: "center"
                }}>
                    <div className="card" style={{ width: "100%", maxWidth: "400px", border: "1px solid #E5E7EB", boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.1)" }}>
                        <h3 style={{ marginTop: 0, color: "var(--brand-primary-600)" }}>Konfirmasi Perubahan</h3>
                        <p style={{ color: "var(--text-low-emphasis)", marginBottom: "var(--space-4)" }}>
                            Apakah Anda yakin ingin menyimpan perubahan pada item kompetensi PKG ini?
                        </p>
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--space-2)" }}>
                            <button 
                                type="button"
                                onClick={() => setShowConfirmUpdateModal(false)}
                                className="btn-secondary" 
                                style={{ backgroundColor: "transparent", border: "1px solid #CCC", color: "var(--text-high-emphasis)", padding: "8px 16px" }}
                            >
                                Batal
                            </button>
                            <button 
                                type="button"
                                onClick={() => {
                                    setShowConfirmUpdateModal(false);
                                    processSubmit();
                                }}
                                className="btn-primary" 
                                style={{ padding: "8px 16px" }}
                            >
                                Ya, Simpan
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Header */}
            <div style={{ marginBottom: "var(--space-4)" }}>
                <h2 style={{ margin: "0 0 8px 0", fontSize: "20px", color: "var(--brand-primary-900)" }}>
                    {isEditMode ? "Ubah Item PKG" : "Tambah Item PKG Baru"}
                </h2>
                <p className="text-body-regular" style={{ margin: 0, color: "var(--text-low-emphasis)" }}>
                    {isEditMode 
                        ? "Perbarui teks atau bobot penilaian kinerja guru (PKG)." 
                        : "Tambahkan kriteria kompetensi baru untuk pengerjaan PKG."}
                </p>
            </div>

            {/* Error / Success Messages */}
            {errorMsg && <AlertBox type="error" message={errorMsg} onDismiss={() => setErrorMsg("")} />}
            {successMsg && <AlertBox type="success" message={successMsg} onDismiss={() => setSuccessMsg("")} />}


            <form onSubmit={handleSubmit}>
                <div style={{ marginBottom: "var(--space-3)" }}>
                    <label className="text-body-bold" style={{ display: "block", marginBottom: "8px", color: "var(--grey-900)" }}>
                        Nama Kompetensi <span style={{ color: "var(--error)" }}>*</span>
                    </label>
                    <input 
                        type="text" 
                        name="nama_kompetensi_pkg"
                        value={formData.nama_kompetensi_pkg}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="Contoh: Menguasai karakteristik peserta didik"
                        style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #CCC" }}
                        disabled={isSubmitting}
                    />
                    {renderError("nama_kompetensi_pkg")}
                </div>

                <div style={{ marginBottom: "var(--space-3)" }}>
                    <label className="text-body-bold" style={{ display: "block", marginBottom: "8px", color: "var(--grey-900)" }}>
                        Jenis Kompetensi <span style={{ color: "var(--error)" }}>*</span>
                    </label>
                    <select 
                        name="jenis_kompetensi_pkg"
                        value={formData.jenis_kompetensi_pkg}
                        onChange={handleChange}
                        className="input-field"
                        style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #CCC", appearance: "auto" }}
                        disabled={isSubmitting}
                    >
                        <option value="">-- Pilih Jenis Kompetensi --</option>
                        <option value="Pedagogik">Pedagogik</option>
                        <option value="Kepribadian">Kepribadian</option>
                        <option value="Sosial">Sosial</option>
                        <option value="Profesional">Profesional</option>
                        <option value="Lain-lain">Lain-lain</option>
                    </select>
                    {renderError("jenis_kompetensi_pkg")}
                </div>

                <div style={{ marginBottom: "var(--space-4)" }}>
                    <label className="text-body-bold" style={{ display: "block", marginBottom: "8px", color: "var(--grey-900)" }}>
                        Bobot Kompetensi (%) <span style={{ color: "var(--error)" }}>*</span>
                    </label>
                    <input 
                        type="number" 
                        step="0.01"
                        min="0"
                        max={totalBobotAktif !== null ? Math.round((100 - totalBobotAktif) * 100) / 100 : 100}
                        name="bobot_kompetensi_pkg"
                        value={formData.bobot_kompetensi_pkg}
                        onChange={handleChange}
                        className="input-field"
                        placeholder="Contoh: 5, 10, 12.5"
                        style={{ width: "100%", padding: "10px", borderRadius: "6px", border: "1px solid #CCC" }}
                        disabled={isSubmitting}
                    />
                    {totalBobotAktif !== null && (
                        <div style={{ marginTop: "6px", fontSize: "12px", color: (100 - totalBobotAktif) <= 0 ? "#DC2626" : "#64748B" }}>
                            Total bobot kompetensi aktif saat ini: <strong>{totalBobotAktif}%</strong> — Sisa tersedia: <strong style={{ color: (100 - totalBobotAktif) <= 0 ? "#DC2626" : "#059669" }}>{Math.round((100 - totalBobotAktif) * 100) / 100}%</strong>
                        </div>
                    )}
                    {renderError("bobot_kompetensi_pkg")}
                </div>

                {/* Actions */}
                <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--space-2)", borderTop: "1px solid #E0E0E0", paddingTop: "var(--space-3)" }}>
                    <button
                        type="button"
                        onClick={onClose}
                        className="btn-secondary"
                        style={{ padding: "10px 24px", border: "1px solid #CCC", background: "transparent" }}
                        disabled={isSubmitting}
                    >
                        Batal
                    </button>
                    <button
                        type="submit"
                        className="btn-primary"
                        style={{ padding: "10px 24px" }}
                        disabled={isSubmitting}
                    >
                        {isSubmitting ? "Memproses..." : isEditMode ? "Simpan Perubahan" : "Tambah Kompetensi"}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default ManageMstPkg;
