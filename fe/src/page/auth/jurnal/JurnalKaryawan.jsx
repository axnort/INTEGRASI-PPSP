import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { exportJurnalKaryawanPdf } from "../../../api/export-api.js";
import { getStatusBadgeStyle } from "../../../helper/status-badge.js";
import { Navigate } from "react-router";
import { getAllJurnalKaryawan, createJurnalKaryawan } from "../../../api/jurnal-karyawan-api.js";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { useAlert } from "../../../hooks/useAlert.js";

function JurnalKaryawan() {
    const { user, loading } = useAuth();
    
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const { success: alertSuccess, error: alertError } = useAlert();

    // Form State for Jurnal Karyawan (Tendik)
    const [formData, setFormData] = useState({
        tgl_dt_karyawan: "",
        waktu_mulai_karyawan: "",
        waktu_selesai_karyawan: "",
        kegiatan_karyawan: "",
        indikator_karyawan: "",
        status_kegiatan_karyawan: "",
        saran_kegiatan_karyawan: "",
        solusi_kegiatan_karyawan: "",
        keterangan_kegiatan_karyawan: ""
    });

    const [dataList, setDataList] = useState([]);
    const [isLoadingData, setIsLoadingData] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoadingData(true);
            try {
                const res = await getAllJurnalKaryawan();
                if (res && res.data) {
                    setDataList(res.data);
                }
            } catch (error) {
                console.error("Gagal memuat data jurnal:", error);
                alertError("Gagal memuat riwayat jurnal.");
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

    const canExport = hasAccess("export_jurnal_karyawan");

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        
        try {
            const payload = { ...formData };
            await createJurnalKaryawan(payload);
            alertSuccess("Jurnal berhasil disimpan!");
            
            // Refresh data list
            const res = await getAllJurnalKaryawan();
            if (res && res.data) {
                setDataList(res.data);
            }

            setFormData({
                tgl_dt_karyawan: "",
                waktu_mulai_karyawan: "",
                waktu_selesai_karyawan: "",
                kegiatan_karyawan: "",
                indikator_karyawan: "",
                status_kegiatan_karyawan: "",
                saran_kegiatan_karyawan: "",
                solusi_kegiatan_karyawan: "",
                keterangan_kegiatan_karyawan: ""
            });
            
        } catch (error) {
            console.error("API Error:", error);
            alertError(error.message || "Gagal menyimpan jurnal karyawan.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleExportPdf = async (id) => {
        setIsExporting(true);
        try {
            await exportJurnalKaryawanPdf(id);
            alertSuccess(`PDF Jurnal Karyawan (ID: ${id}) berhasil diunduh.`);
        } catch (error) {
            alertError(error.message || "Gagal mengunduh PDF.");
        } finally {
            setIsExporting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <div style={{ padding: "0" }}>
            <div className="flexbar">
                <h2 style={{ margin: 0 }}>Jurnal Harian Karyawan</h2>
            </div>
            
            <p className="text-body-regular text-low-em" style={{ marginBottom: "var(--space-4)" }}>
                Isi rincian aktivitas harian Anda sebagai tenaga kependidikan.
            </p>

            {/* FORM CREATION BOX */}
            <div style={{ backgroundColor: "#FFFFFF", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0", padding: "var(--space-4)", marginBottom: "var(--space-4)", boxShadow: "var(--elevation-1)" }}>
                <h4 style={{ color: "var(--brand-primary-500)", marginBottom: "var(--space-3)", borderBottom: "1px solid #E0E0E0", paddingBottom: "var(--space-1)", marginTop: 0 }}>
                    Form Kegiatan Karyawan
                </h4>
                
                <form onSubmit={handleFormSubmit}>
                    
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Tanggal Kegiatan <span style={{ color: "var(--error)" }}>*</span></label><br/>
                            <input type="date" name="tgl_dt_karyawan" value={formData.tgl_dt_karyawan} onChange={handleChange} className="input-field" required style={{ width: "100%" }} />
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Waktu Mulai <span style={{ color: "var(--error)" }}>*</span></label><br/>
                            <input type="time" name="waktu_mulai_karyawan" value={formData.waktu_mulai_karyawan} onChange={handleChange} className="input-field" required style={{ width: "100%" }} />
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Waktu Selesai</label><br/>
                            <input type="time" name="waktu_selesai_karyawan" value={formData.waktu_selesai_karyawan} onChange={handleChange} className="input-field" style={{ width: "100%" }} />
                        </div>
                    </div>

                    <div style={{ marginBottom: "var(--space-3)" }}>
                        <label className="text-body-regular" style={{ fontWeight: 500 }}>Rincian Pekerjaan / Kegiatan <span style={{ color: "var(--error)" }}>*</span></label><br/>
                        <textarea name="kegiatan_karyawan" value={formData.kegiatan_karyawan} onChange={handleChange} className="input-field" rows={2} required placeholder="Deskripsikan pekerjaan..." style={{ width: "100%", resize: "vertical" }} />
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Indikator Hasil (Output)</label><br/>
                            <input type="text" name="indikator_karyawan" value={formData.indikator_karyawan} onChange={handleChange} className="input-field" placeholder="Target penyelesaian" style={{ width: "100%" }} />
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Status Pencapaian <span style={{ color: "var(--error)" }}>*</span></label><br/>
                            <select name="status_kegiatan_karyawan" value={formData.status_kegiatan_karyawan} onChange={handleChange} className="input-field" required style={{ width: "100%", padding: "8px", borderRadius: "var(--radius-small)", border: "1px solid #ccc" }}>
                                <option value="">Pilih Status...</option>
                                <option value="Tercapai">Tercapai Sempurna</option>
                                <option value="Tertunda">Tertunda / Dilanjutkan Nanti</option>
                                <option value="Tidak Tercapai">Tidak Tercapai / Dibatalkan</option>
                            </select>
                        </div>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "var(--space-3)", marginBottom: "var(--space-3)" }}>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Solusi / Pemecahan Masalah</label><br/>
                            <textarea name="solusi_kegiatan_karyawan" value={formData.solusi_kegiatan_karyawan} onChange={handleChange} className="input-field" rows={2} placeholder="Jika ada hambatan, catat solusinya..." style={{ width: "100%", resize: "vertical" }} />
                        </div>
                        <div>
                            <label className="text-body-regular" style={{ fontWeight: 500 }}>Saran Lanjutan</label><br/>
                            <textarea name="saran_kegiatan_karyawan" value={formData.saran_kegiatan_karyawan} onChange={handleChange} className="input-field" rows={2} placeholder="Rekomendasi tindak lanjut..." style={{ width: "100%", resize: "vertical" }} />
                        </div>
                    </div>

                    <div style={{ marginBottom: "var(--space-4)" }}>
                        <label className="text-body-regular" style={{ fontWeight: 500 }}>Keterangan Tambahan (Opsional)</label><br/>
                        <input type="text" name="keterangan_kegiatan_karyawan" value={formData.keterangan_kegiatan_karyawan} onChange={handleChange} className="input-field" placeholder="Catatan ekstra..." style={{ width: "100%" }} />
                    </div>

                    <div style={{ display: "flex", justifyContent: "flex-end" }}>
                        <button type="submit" disabled={isSubmitting} className="btn-primary" style={{ boxShadow: "none", minWidth: "150px" }}>
                            {isSubmitting ? "Menyimpan Jurnal..." : "Presensi & Simpan"}
                        </button>
                    </div>
                </form>
            </div>

            {/* HISTORY JURNAL / LIST */}
            <div className="flexbar" style={{ marginTop: "var(--space-5)", marginBottom: "var(--space-3)" }}>
                <h3 style={{ margin: 0 }}>Riwayat Tugas Harian</h3>
            </div>

            <div className="table-responsive" style={{ backgroundColor: "#FFFFFF", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }} className="text-body-regular">
                    <thead>
                        <tr style={{ backgroundColor: "var(--background-default)", borderBottom: "2px solid #E0E0E0" }}>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600 }}>Tgl Kegiatan</th>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600 }}>Rentang Waktu</th>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600 }}>Rincian Tugas</th>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600, textAlign: "center" }}>Pencapaian</th>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600, textAlign: "center" }}>Status Validasi</th>
                            <th style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)", fontWeight: 600, width: "100px", textAlign: "center" }}>Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {isLoadingData ? (
                            <tr><td colSpan={canExport ? 6 : 5} style={{textAlign: "center", padding: "var(--space-4)"}}>Memuat data...</td></tr>
                        ) : dataList.map(item => (
                            <tr key={item.id_tr_jurnal_karyawan} style={{ borderBottom: "1px solid #E0E0E0", transition: "background-color 0.2s" }} onMouseEnter={e => e.currentTarget.style.backgroundColor="#F9FAFB"} onMouseLeave={e => e.currentTarget.style.backgroundColor="transparent"}>
                                <td style={{ padding: "var(--space-2)", fontWeight: 500 }}>{item.tgl_dt_karyawan}</td>
                                <td style={{ padding: "var(--space-2)" }}>{item.waktu_mulai_karyawan} - {item.waktu_selesai_karyawan}</td>
                                <td style={{ padding: "var(--space-2)", color: "var(--text-low-emphasis)" }}>{item.kegiatan_karyawan}</td>
                                <td style={{ padding: "var(--space-2)", textAlign: "center", fontWeight: 500 }}>
                                    {item.status_kegiatan_karyawan}
                                </td>
,                                <td style={{ padding: "var(--space-2)", textAlign: "center" }}>
                                    <span style={{ 
                                        padding: "4px 10px", 
                                        borderRadius: "16px", 
                                        fontSize: "12px", 
                                        fontWeight: 600,
                                        backgroundColor: getStatusBadgeStyle(item.validasi).backgroundColor,
                                        color: getStatusBadgeStyle(item.validasi).color
                                    }}>
                                        ● {item.validasi}
                                    </span>
                                </td>
                                <td style={{ padding: "var(--space-2)", textAlign: "center" }}>
                                    <ActionMenu 
                                        actions={[
                                            ...(canExport ? [{ label: "Cetak PDF", onClick: () => handleExportPdf(item.id_tr_jurnal_karyawan), color: "var(--brand-primary-500)" }] : [])
                                        ]} 
                                    />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

        </div>
    );
}

export default JurnalKaryawan;
