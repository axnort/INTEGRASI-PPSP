import { useState, useRef, useEffect } from "react";
import { useAlert } from "../../../../hooks/useAlert.js";
import Modal from "../../../../components/ui/Modal.jsx";
import Button from "../../../../components/ui/Button.jsx";
import FormFileInput from "../../../../components/ui/FormFileInput.jsx";
import FormInput from "../../../../components/ui/FormInput.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const MAX_UPLOAD_SIZE_BYTES = 2 * 1024 * 1024;

function DetailRow({ label, children }) {
    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "180px minmax(0, 1fr)",
                gap: "12px 16px",
                alignItems: "start",
            }}
        >
            <div style={{ color: "#475569", fontSize: "14px", lineHeight: 1.5 }}>{label}</div>
            <div style={{ color: "var(--text-high-emphasis)", fontSize: "14px", fontWeight: 700, lineHeight: 1.5 }}>
                {children}
            </div>
        </div>
    );
}

function IjinFormModal({ kategoriDefault, editData, isRevisionMode = false, readOnly = false, onClose, onSuccess }) {
    const isEditMode = Boolean(editData && !isRevisionMode);
    const fileInputRef = useRef(null);
    const alert = useAlert();
    
    const [isLoadingData, setIsLoadingData] = useState(isRevisionMode || isEditMode);
    
    const [formData, setFormData] = useState({
        tgl_awal: "",
        tgl_selesai: "",
        alasan: "",
        kategori_ijin: kategoriDefault || "",
    });

    const [fileBukti, setFileBukti] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const openBuktiFile = async (id) => {
        if (!id) return;

        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/presensi/ijin/${id}/download`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "*/*",
                },
            });

            if (!response.ok) {
                const errorData = await response.json().catch(() => null);
                throw new Error(errorData?.message || "Gagal membuka file bukti.");
            }

            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);
            window.open(objectUrl, "_blank", "noopener,noreferrer");
            window.setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
        } catch (error) {
            alert.error(error.message || "Gagal membuka file bukti.");
        }
    };

    useEffect(() => {
        if (!isEditMode && !isRevisionMode) {
            setIsLoadingData(false);
            return;
        }

        // Parse keterangan — strip legacy [Jenis] prefix if present
        let alasan = editData.keterangan_ijin_cuti || "";
        const match = alasan.match(/^\[(.*?)\]\s*(.*)/);
        if (match) {
            alasan = match[2];
        }

        const formatToYYYYMMDD = (dateString) => {
            if (!dateString) return "";
            const d = new Date(dateString);
            const year = d.getFullYear();
            const month = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${year}-${month}-${day}`;
        };

        setFormData({
            tgl_awal: editData.tgl_awal ? formatToYYYYMMDD(editData.tgl_awal) : "",
            tgl_selesai: editData.tgl_selesai ? formatToYYYYMMDD(editData.tgl_selesai) : "",
            alasan: alasan,
            kategori_ijin: editData.jenis_ijin || kategoriDefault || "",
        });
        setIsLoadingData(false);
    }, [editData, isEditMode, isRevisionMode, kategoriDefault]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    // --- File Handling ---
    const validateFile = (file) => {
        const allowedTypes = [
            "application/pdf",
            "image/jpeg",
            "image/jpg",
            "image/png",
        ];
        if (!allowedTypes.includes(file.type)) {
            alert.error("Format file tidak didukung. Gunakan PDF, JPG, atau PNG.");
            return false;
        }
        if (file.size > MAX_UPLOAD_SIZE_BYTES) {
            alert.error("Ukuran file maksimal 2 MB.");
            return false;
        }
        return true;
    };

    const handleFileSelect = (e) => {
        const file = e.target.files[0];
        if (file && validateFile(file)) {
            setFileBukti(file);
            return;
        }
        setFileBukti(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleRemoveFile = () => {
        setFileBukti(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    // --- Submit ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        if (readOnly) return;
        if (isSubmitting) return;

        setValidationErrors({});

        // In revision mode, file is optional; in other modes, file is required
        const isFileRequired = !isRevisionMode && !isEditMode;
        if (!formData.tgl_awal || !formData.tgl_selesai || !formData.alasan.trim() || (isFileRequired && !fileBukti)) {
            alert.error("Semua field harus diisi.");
            return;
        }
        if (!formData.kategori_ijin) {
            alert.error("Kategori pengajuan (Guru / Karyawan) wajib dipilih.");
            return;
        }

        const titlePrefix = isRevisionMode ? "Perbaikan" : (isEditMode ? "Perubahan" : "");
        const confirmed = await alert.confirm({
            title: `Simpan ${titlePrefix} Pengajuan`,
            message: isRevisionMode
                ? "Apakah Anda yakin ingin menyimpan perbaikan pengajuan izin ini? Ini akan membuat pengajuan baru dengan status Menunggu Review."
                : (isEditMode
                    ? "Apakah Anda yakin ingin menyimpan perubahan pengajuan izin ini?"
                    : "Apakah Anda yakin ingin menyimpan pengajuan izin ini?"),
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setIsSubmitting(true);

        const keterangan = formData.alasan.trim();
        const body = new FormData();
        body.append("tgl_awal", formData.tgl_awal);
        body.append("tgl_selesai", formData.tgl_selesai);
        body.append("keterangan_ijin_cuti", keterangan);
        if (fileBukti) {
            body.append("file_bukti_ijin_cuti", fileBukti);
        }
        if (isRevisionMode) {
            body.append("from_id_ijin_cuti", editData.id_tr_ic);
        }

        if (isEditMode) {
            body.append("_method", "PUT");
        }

        try {
            const routeType = formData.kategori_ijin.toLowerCase();
            const token = localStorage.getItem("token");
            const id = isEditMode ? editData.id_tr_ic : "";
            const fetchUrl = isEditMode 
                ? `${API_URL}/presensi/ijin/${routeType}/update/${id}` 
                : `${API_URL}/presensi/ijin/${routeType}/create`;
            const minimumLoading = new Promise((resolve) => {
                window.setTimeout(resolve, 700);
            });

            const responsePromise = fetch(fetchUrl, {
                method: "POST", // Laravel requires POST for FormData with _method: PUT
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
                body,
            });

            const [response] = await Promise.all([responsePromise, minimumLoading]);

            const data = await response.json();

            if (!response.ok || !data.status) {
                if (data.errors) setValidationErrors(data.errors);
                throw new Error(data.message || "Gagal menyimpan pengajuan.");
            }

            alert.success(isEditMode ? "Pengajuan izin berhasil diperbarui!" : "Pengajuan izin berhasil dikirim!");
            setTimeout(() => {
                if (onSuccess) onSuccess();
            }, 1000);
        } catch (error) {
            alert.error(error.message || "Terjadi kesalahan sistem.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const renderError = (field) => {
        if (validationErrors[field]) {
            return (
                <div className="text-caption" style={{ color: "var(--error)", marginTop: "4px", fontSize: "12px" }}>
                    {validationErrors[field][0]}
                </div>
            );
        }
        return null;
    };

    const formatDetailDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    const detailStatusStyle = editData?.status_ijin === "Disetujui"
        ? {
            backgroundColor: "#E8F5E9",
            color: "var(--success)",
            border: "1px solid #A7E0B3",
        }
        : editData?.status_ijin === "Ditolak"
            ? {
                backgroundColor: "#FCE8E8",
                color: "var(--error)",
                border: "1px solid #F3B5B5",
            }
            : {
                backgroundColor: "#FEF3C7",
                color: "#B45309",
                border: "1px solid #FCD34D",
            };

    const isFinalized = editData?.status_ijin === "Disetujui" || editData?.status_ijin === "Ditolak";
    const pemohon = editData?.karyawan?.nama_karyawan || editData?.nama_karyawan || editData?.nip_karyawan || "-";
    
    const modalTitle = readOnly
        ? "Lihat Detail Pengajuan Izin/Cuti"
        : isRevisionMode
            ? "Perbaikan Pengajuan Izin/Cuti"
            : isEditMode
                ? "Ubah Pengajuan Izin/Cuti"
                : "Form Pengajuan Izin/Cuti";
                
    const modalDescription = readOnly
        ? "Berikut detail pengajuan izin/cuti yang sudah dibuat."
        : isRevisionMode
            ? "Silakan perbaiki data yang ditolak. Pengajuan baru akan dibuat dengan status menunggu review."
            : isEditMode
                ? "Silakan perbarui data pengajuan izin/cuti di bawah ini."
                : "Silakan lengkapi tanggal, alasan, dan dokumen pendukung pengajuan izin/cuti.";

    const sectionCardStyle = {
        backgroundColor: "#FFFFFF",
        border: "1px solid #E5E7EB",
        borderRadius: "12px",
        padding: "20px",
        boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
    };

    return (
        <Modal
            isOpen={true}
            onClose={onClose}
            title={modalTitle}
            subtitle={modalDescription}
            size="lg"
            // maxWidth="1020px"
        >
            <div style={{ position: "relative" }}>
                {/* {isSubmitting && (
                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            backgroundColor: "rgba(255,255,255,0.72)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            zIndex: 2,
                            borderRadius: "12px",
                        }}
                    >
                        <div
                            style={{
                                padding: "12px 18px",
                                borderRadius: "8px",
                                backgroundColor: "#FFFFFF",
                                border: "1px solid #E0E0E0",
                                boxShadow: "0 12px 32px rgba(15, 23, 42, 0.14)",
                                fontWeight: 600,
                                color: "var(--brand-primary-600)",
                            }}
                        >
                            Menyimpan pengajuan...
                        </div>
                    </div>
                )} */}

                {isLoadingData ? (
                    <div style={{ padding: "20px", textAlign: "center", color: "var(--text-low-emphasis)" }}>Memuat data...</div>
                ) : (
                    readOnly && editData ? (
                        <>
                            <div style={{ ...sectionCardStyle, marginBottom: "20px" }}>
                                <h4 style={{ marginTop: 0, marginBottom: "20px", fontSize: "18px" }}>Detail Pengajuan</h4>
                                <div style={{ display: "grid", gap: "14px" }}>
                                    <DetailRow label="Pemohon">{pemohon}</DetailRow>
                                    <DetailRow label="Tanggal Mulai">{formatDetailDate(editData.tgl_awal)}</DetailRow>
                                    <DetailRow label="Tanggal Selesai">{formatDetailDate(editData.tgl_selesai)}</DetailRow>
                                    <DetailRow label="Keterangan">{formData.alasan || "-"}</DetailRow>
                                    <DetailRow label="Kategori">{editData.jenis_ijin || formData.kategori_ijin || "-"}</DetailRow>
                                    <DetailRow label="Bukti Pendukung">
                                        {editData.link_bukti_ijin_cuti ? (
                                            <button type="button" onClick={() => openBuktiFile(editData.id_tr_ic)} style={{ color: "var(--brand-primary-500)", textDecoration: "underline", fontWeight: 700, background: "none", border: "none", padding: 0, cursor: "pointer", font: "inherit" }}>
                                                Lihat File Dokumen
                                            </button>
                                        ) : (
                                            <span style={{ color: "var(--text-low-emphasis)", fontWeight: 500 }}>Tidak ada file bukti yang dilampirkan.</span>
                                        )}
                                    </DetailRow>
                                </div>
                            </div>

                            <div
                                style={{
                                    marginBottom: "20px",
                                    padding: "16px 20px",
                                    borderRadius: "12px",
                                    ...detailStatusStyle,
                                }}
                            >
                                <div className="text-body-small" style={{ opacity: 0.8, marginBottom: "4px", fontSize: "12px" }}>
                                    Status Pengajuan
                                </div>
                                <div style={{ fontSize: "18px", fontWeight: 700, marginBottom: "4px" }}>
                                    {editData.status_ijin || "Menunggu"}
                                </div>
                                <div className="text-body-small" style={{ fontSize: "12px" }}>
                                    {isFinalized
                                        ? "Pengajuan yang sudah disetujui atau ditolak tidak dapat diubah atau dihapus."
                                        : "Berikut detail pengajuan yang sudah Anda buat."}
                                </div>
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", borderTop: "1px solid #E5E7EB", paddingTop: "16px" }}>
                                <Button
                                    type="button"
                                    onClick={onClose}
                                    variant="outline"
                                >
                                    Tutup
                                </Button>
                            </div>
                        </>
                    ) : (
                        <div>
                            <form onSubmit={handleSubmit}>
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "16px" }}>
                                    <div>
                                        <label style={{ fontWeight: 500, marginBottom: "6px", display: "block", fontSize: "13px" }}>Tanggal Mulai <span style={{ color: "var(--error)" }}>*</span></label>
                                        <FormInput type="date" name="tgl_awal" className="form-control" value={formData.tgl_awal} onChange={handleChange} />
                                        {renderError("tgl_awal")}
                                    </div>
                                    <div>
                                        <label style={{ fontWeight: 500, marginBottom: "6px", display: "block", fontSize: "13px" }}>Tanggal Selesai <span style={{ color: "var(--error)" }}>*</span></label>
                                        <FormInput type="date" name="tgl_selesai" className="form-control" value={formData.tgl_selesai} onChange={handleChange} min={formData.tgl_awal || undefined} />
                                        {renderError("tgl_selesai")}
                                    </div>
                                </div>

                                {!kategoriDefault && (
                                    <div style={{ marginBottom: "16px" }}>
                                        <label style={{ fontWeight: 500, marginBottom: "6px", display: "block", fontSize: "13px" }}>Kategori Pengajuan <span style={{ color: "var(--error)" }}>*</span></label>
                                        <select name="kategori_ijin" className="form-select" value={formData.kategori_ijin} onChange={handleChange}>
                                            <option value="" disabled>Pilih Kategori</option>
                                            <option value="Guru">Pengajuan sebagai Guru</option>
                                            <option value="Karyawan">Pengajuan sebagai Karyawan</option>
                                        </select>
                                    </div>
                                )}

                                <div style={{ marginBottom: "16px" }}>
                                    <label style={{ fontWeight: 500, marginBottom: "6px", display: "block", fontSize: "13px" }}>Alasan <span style={{ color: "var(--error)" }}>*</span></label>
                                    <textarea name="alasan" className="form-control" value={formData.alasan} onChange={handleChange} rows={3} style={{ resize: "vertical" }} />
                                </div>

                                <div style={{ marginBottom: "20px" }}>                                    
                                    <div>
                                        {isRevisionMode && editData?.link_bukti_ijin_cuti && (
                                            <Button type="button" size="sm" onClick={() => openBuktiFile(editData.id_tr_ic)} variant="outline">
                                                Lihat File Dokumen Sebelumnya
                                            </Button>
                                        )}

                                        {isRevisionMode && (
                                            <p className="text-secondary text-sm">
                                                Upload file baru jika ingin mengubah dokumen bukti.
                                            </p>
                                        )}
                                    </div>
                                    
                                    {!fileBukti ? (
                                        <FormFileInput
                                            ref={fileInputRef}
                                            label="Pilih File Bukti"
                                            id="file_bukti_ijin_cuti"
                                            accept=".pdf,.jpg,.jpeg,.png"
                                            onChange={handleFileSelect}
                                            required={!isEditMode && !isRevisionMode}
                                            helperText="Hanya file PDF, JPG, dan PNG. Maksimal 2 MB."
                                        />
                                    ) : (
                                        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", padding: "16px", border: "1px solid #BFDBFE", borderRadius: "12px", backgroundColor: "#EFF6FF" }}>
                                            <div style={{ textAlign: "left" }}>
                                                <div style={{ fontWeight: 600, color: "var(--text-high-emphasis)", fontSize: "13px" }}>{fileBukti.name}</div>
                                                <div className="text-body-small" style={{ color: "var(--text-low-emphasis)", marginTop: "4px", fontSize: "11px" }}>{(fileBukti.size / 1024 / 1024).toFixed(2)} MB</div>
                                            </div>
                                            <Button
                                                type="button"
                                                onClick={handleRemoveFile}
                                                variant="outline"
                                            >
                                                Hapus File
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: "flex", justifyContent: "flex-end", gap: "8px", borderTop: "1px solid #E5E7EB", paddingTop: "16px" }}>
                                    <Button
                                        type="button"
                                        onClick={onClose}
                                        variant="outline"
                                    >
                                        Batal
                                    </Button>
                                    {!readOnly ? (
                                        <Button type="submit" disabled={isSubmitting} variant="primary">
                                            {isSubmitting ? "Menyimpan..." : (isEditMode ? "Simpan Perubahan" : isRevisionMode ? "Simpan Perbaikan" : "Simpan Pengajuan")}
                                        </Button>
                                    ) : null}
                                </div>
                            </form>
                        </div>
                    )
                )}
            </div>
        </Modal>
    );
}

export default IjinFormModal;
