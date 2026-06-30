import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { exportPkgPdf } from "../../../api/export-api.js";
import { getStatusBadgeStyle } from "../../../helper/status-badge.js";
import { Navigate } from "react-router";
import { getAllPkg, createPkg } from "../../../api/pkg-api.js";

function Pkg() {
    const { user, loading } = useAuth();
    
    // UI State Interaction
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [successMsg, setSuccessMsg] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    // Form Mock State based on TrPkg & DtTrPkg combinations
    const [formData, setFormData] = useState({
        tgl_tr_pkg: "",
        nip_evaluator_pkg: "",
        id_mst_pkg: "",
        nilai_kompetensi_pkg: "",
        catatan_evaluator: ""
    });

    const [dataList, setDataList] = useState([]);
    const [isLoadingData, setIsLoadingData] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoadingData(true);
            try {
                // Load data from API
                const res = await getAllPkg();
                if (res && res.data) {
                    setDataList(res.data.items || []);
                }
            } catch (error) {
                console.error("API belum siap atau error:", error);
            } finally {
                setIsLoadingData(false);
            }
        };
        fetchData();
    }, []);

    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some(m => m.nama_menu === menuName);
    };

    const canExport = hasAccess("export_pkg");

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        setErrorMsg("");
        
        try {
            const payload = { ...formData };
            await createPkg(payload);
            setSuccessMsg("PKG berhasil disimpan!");
            
            // Refresh list
            const res = await getAllPkg();
            if (res && res.data) {
                setDataList(res.data.items || []);
            }
            
        } catch (error) {
            console.error("API Error:", error);
            setErrorMsg(error.message || "Gagal menyimpan PKG.");
        } finally {
            setTimeout(() => setSuccessMsg(""), 4500);
            setFormData({
                tgl_tr_pkg: "",
                nip_evaluator_pkg: "",
                id_mst_pkg: "",
                nilai_kompetensi_pkg: "",
                catatan_evaluator: ""
            });
            setIsSubmitting(false);
        }
    };

    const handleExportPdf = async (id) => {
        setIsExporting(true);
        setErrorMsg("");
        try {
            await exportPkgPdf(id);
            setSuccessMsg(`Dokumen Laporan PKG (ID: ${id}) berhasil diproses dan diunduh.`);
            setTimeout(() => setSuccessMsg(""), 5000);
        } catch (error) {
            setErrorMsg(error.message || "Gagal mengunduh PDF Laporan PKG.");
            setTimeout(() => setErrorMsg(""), 6000);
        } finally {
            setIsExporting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <div style={{ padding: "0" }}>
            <div className="flexbar">
                <h2 style={{ margin: 0 }}>Penilaian Kinerja Guru (PKG)</h2>
            </div>
            
            <p className="text-body-regular text-low-em" style={{ marginBottom: "var(--space-4)" }}>
                Lembar penilaian untuk Asesor untuk menginput skor kompetensi guru.
            </p>

            {errorMsg && <div style={{ color: "var(--error)", padding: "var(--space-2)", border: "1px solid var(--error)", backgroundColor: "#FCE8E8", marginBottom: "var(--space-3)", borderRadius: "var(--radius-small)" }} className="text-body-small">{errorMsg}</div>}
            {successMsg && <div style={{ color: "var(--success)", padding: "var(--space-2)", border: "1px solid var(--success)", backgroundColor: "#E8F5E9", marginBottom: "var(--space-3)", borderRadius: "var(--radius-small)" }} className="text-body-small">{successMsg}</div>}

            {/* FORM CREATION BOX */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0", padding: "var(--space-4)", marginBottom: "var(--space-4)", boxShadow: "var(--elevation-1)" }}>
                <h3 style={{ margin: "0 0 var(--space-3) 0" }}>Form Asesmen PKG (Oleh Evaluator)</h3>
                
                <form onSubmit={handleFormSubmit}>
                    
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Tanggal Penilaian *</label><br/>
                            <input type="date" name="tgl_tr_pkg" value={formData.tgl_tr_pkg} onChange={handleChange} className="input-field" required style={{ width: "100%" }} />
                        </div>
                    
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>NIP Evaluator *</label><br/>
                            <input type="text" name="nip_evaluator_pkg" value={formData.nip_evaluator_pkg} onChange={handleChange} className="input-field" placeholder="Ketik NIP..." required style={{ width: "100%" }} />
                        </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Pilih Kompetensi Indikator Dinilai *</label><br/>
                            <select name="id_mst_pkg" value={formData.id_mst_pkg} onChange={handleChange} className="input-field" required style={{ width: "100%", padding: "8px", borderRadius: "var(--radius-small)", border: "1px solid #ccc" }}>
                                <option value="">Jenis PKG Kompetensi...</option>
                                <option value="1">Kompetensi 1: Mengenal Karakteristik Peserta Didik</option>
                                <option value="2">Kompetensi 4: Kegiatan Pembelajaran nan Mendidik</option>
                                <option value="3">Kompetensi 7: Komunikasi dengan Peserta Didik</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Nilai Bobot Kompetensi *</label><br/>
                            <input type="number" name="nilai_kompetensi_pkg" value={formData.nilai_kompetensi_pkg} onChange={handleChange} className="input-field" min="0" max="100" placeholder="Skor kompetensi ini" required style={{ width: "100%" }} />
                        </div>
                    </div>

                    <div style={{ marginBottom: "var(--space-4)" }}>
                        <label className="text-body-regular" style={{ fontWeight: 500 }}>Catatan Evaluator Khusus (TrPkg)</label><br/>
                        <textarea name="catatan_evaluator" value={formData.catatan_evaluator} onChange={handleChange} className="input-field" rows={2} placeholder="Rangkuman rekomendasi atau kendala observasi asesor..." style={{ width: "100%", resize: "vertical" }} />
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ boxShadow: "none", minWidth: "150px" }}>
                            {isSubmitting ? "Menyimpan..." : "Simpan Asesmen"}
                        </button>
                    </div>
                </form>
            </div>

            {/* HISTORY EVALUASI (TRANS) LIST */}
            <div className="flexbar" style={{ marginTop: "var(--space-5)", marginBottom: "var(--space-3)" }}>
                <h3 style={{ margin: 0 }}>Riwayat Laporan PKG Anda</h3>
            </div>

            <div className="table-responsive" style={{ backgroundColor: "#FFFFFF", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }} className="text-body-regular">
                    <thead>
                        <tr style={{ backgroundColor: "var(--background-default)", borderBottom: "2px solid #E0E0E0" }}>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600 }}>Tgl Validasi</th>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600, textAlign: "center" }}>Nilai Akhir PKG</th>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600 }}>Dievaluasi Oleh</th>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600, textAlign: "center" }}>Status Kinerja</th>
                            {canExport && <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600, width: "150px", textAlign: "center" }}>Dokumen</th>}
                        </tr>
                    </thead>
                    <tbody>
                        {isLoadingData ? (
                            <tr><td colSpan={canExport ? 6 : 5} style={{textAlign: "center", padding: "var(--space-4)"}}>Memuat data...</td></tr>
                        ) : dataList && dataList.length > 0 ? (
                            dataList.map(item => (
                                <tr key={item.id_tr_pkg} style={{ borderBottom: "1px solid #E0E0E0", transition: "background-color 0.2s" }} onMouseEnter={e => e.currentTarget.style.backgroundColor="#F9FAFB"} onMouseLeave={e => e.currentTarget.style.backgroundColor="transparent"}>
                                    <td style={{ padding: "var(--space-2)" }}>{item.tgl_tr_pkg}</td>
                                    <td style={{ padding: "var(--space-2)", textAlign: "center", fontWeight: 800, color: "var(--brand-primary-600)" }}>{item.nilai_akhir_pkg}</td>
                                    <td style={{ padding: "var(--space-2)", fontStyle: "italic", fontSize: "14px" }}>{item.evaluator_nama}</td>
                                    <td style={{ padding: "var(--space-2)", textAlign: "center" }}>
                                        <span style={{ 
                                            padding: "4px 10px", 
                                            borderRadius: "14px", 
                                            fontSize: "12px", 
                                            fontWeight: 600,
                                            ...getStatusBadgeStyle(item.status_tr_pkg)
                                        }}>
                                            {item.status_tr_pkg}
                                        </span>
                                    </td>
                                    {canExport && (
                                        <td style={{ padding: "var(--space-2)", textAlign: "center" }}>
                                            <button 
                                                disabled={isExporting}
                                                onClick={() => handleExportPdf(item.id_tr_pkg)}
                                                style={{ 
                                                    backgroundColor: isExporting ? "var(--text-disabled)" : "var(--brand-primary-500)", 
                                                    color: "white", 
                                                    border: "none", 
                                                    padding: "6px 12px", 
                                                    borderRadius: "var(--radius-small)", 
                                                    cursor: isExporting ? "not-allowed" : "pointer",
                                                    fontWeight: 500,
                                                    fontSize: "13px"
                                                }}
                                            >
                                                Cetak PDF
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            ))
                        ) : (
                            <tr><td colSpan={canExport ? 6 : 5} style={{textAlign: "center", padding: "var(--space-4)", color: "var(--text-secondary)"}}>Belum ada riwayat penilaian kinerja guru.</td></tr>
                        )}
                    </tbody>
                </table>
            </div>

        </div>
    );
}

export default Pkg;
