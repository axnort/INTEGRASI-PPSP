import { useState, useRef, useEffect } from "react";
import { useNavigate, useParams, Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import DocumentViewer from "../../components/DocumentViewer.jsx";
import AlertBox from "../../components/AlertBox.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import FormFileInput from "../../components/ui/FormFileInput.jsx";
import Button from "../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";
const MAX_UPLOAD_SIZE_BYTES = 2 * 1024 * 1024;

function ManageBuktiPelatihan({ idProp, fromIdProp, onClose, onSuccess }) {
    const { id: paramId } = useParams();
    const id = idProp || paramId;
    const isEditMode = Boolean(id);
    const isRevisionMode = Boolean(fromIdProp) && !id;
    const navigate = useNavigate();
    const { user, loading } = useAuth();
    const alert = useAlert();
    const fileInputRef = useRef(null);

    const [isLoadingData, setIsLoadingData] = useState(isEditMode || isRevisionMode);
    
    const [formData, setFormData] = useState({
        nama_prestasi_pelatihan: "",
        jenis_prestasi_pelatihan: "Pelatihan",
        tempat_prestasi_pelatihan: "",
        tgl_prestasi_pelatihan: "",
        ket_prestasi_pelatihan: "",
    });

    const [fileBukti, setFileBukti] = useState(null);
    const [existingDokumen, setExistingDokumen] = useState([]);
    const [isLocked, setIsLocked] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [successMsg, setSuccessMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [previewFile, setPreviewFile] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);

    // Fetch existing data for edit mode or revision from rejected entry
    useEffect(() => {
        if (!isEditMode && !isRevisionMode) return;

        const fetchPelatihanData = async () => {
            try {
                const token = localStorage.getItem("token");
                const targetId = isRevisionMode ? fromIdProp : id;
                
                // try pelatihan first, fallback to prestasi
                let response = await fetch(`${API_URL}/bukti-pelatihan/${targetId}`, {
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Accept: "application/json",
                    },
                });
                let result = await response.json();

                if (!response.ok || !result.status) {
                    response = await fetch(`${API_URL}/bukti-prestasi/${targetId}`, {
                        headers: {
                            Authorization: `Bearer ${token}`,
                            Accept: "application/json",
                        },
                    });
                    result = await response.json();
                }

                if (!response.ok || !result.status) {
                    throw new Error(result.message || "Gagal memuat data bukti pelatihan/prestasi");
                }

                const data = result.data;

                // Format date for input field (ensure YYYY-MM-DD format)
                let formattedDate = "";
                if (data.tgl_prestasi_pelatihan) {
                    formattedDate = String(data.tgl_prestasi_pelatihan).split("T")[0].split(" ")[0];
                }

                setFormData({
                    nama_prestasi_pelatihan: data.nama_prestasi_pelatihan || "",
                    jenis_prestasi_pelatihan: data.jenis_prestasi_pelatihan || "Pelatihan",
                    tempat_prestasi_pelatihan: data.tempat_prestasi_pelatihan || "",
                    tgl_prestasi_pelatihan: formattedDate,
                    ket_prestasi_pelatihan: data.ket_prestasi_pelatihan || "",
                });

                // Store existing documents for display
                if (Array.isArray(data.dokumen)) {
                    setExistingDokumen(data.dokumen);
                }

                // lock editing if owner and already validated (only for edit mode, not revision)
                if (!isRevisionMode) {
                    try {
                        if (data.status_prestasi_pelatihan && data.status_prestasi_pelatihan !== 'Menunggu') {
                            if (data.nip_karyawan && user && data.nip_karyawan === user.nip_karyawan) {
                                setIsLocked(true);
                            } else {
                                setIsLocked(false);
                            }
                        } else {
                            setIsLocked(false);
                        }
                    } catch {
                        setIsLocked(false);
                    }
                }

            } catch (err) {
                setErrorMsg(err.message);
            } finally {
                setIsLoadingData(false);
            }
        };

        fetchPelatihanData();
    }, [id, isEditMode, isRevisionMode, fromIdProp, user]);

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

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
            setErrorMsg("Format file tidak didukung. Gunakan PDF, JPG, atau PNG.");
            return false;
        }
        if (file.size > MAX_UPLOAD_SIZE_BYTES) {
            setErrorMsg("Ukuran file maksimal 2 MB.");
            return false;
        }
        setErrorMsg("");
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

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && validateFile(file)) {
            setFileBukti(file);
            return;
        }
        setFileBukti(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleRemoveFile = () => {
        if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        setPreviewFile(null);
        setFileBukti(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const togglePreview = () => {
        if (!fileBukti) return;

        if (previewFile) {
            if (previewFile.url) URL.revokeObjectURL(previewFile.url);
            setPreviewFile(null);
            return;
        }

        const objectUrl = URL.createObjectURL(fileBukti);
        setPreviewFile({
            url: objectUrl,
            type: fileBukti.type,
            name: fileBukti.name,
        });
    };

    // --- Submit ---
    const handleSubmit = async (e) => {
        e.preventDefault();
        setValidationErrors({});
        setErrorMsg("");
        setSuccessMsg("");

        // Client-side validation
        if (!formData.nama_prestasi_pelatihan.trim()) {
            setErrorMsg("Nama prestasi/pelatihan wajib diisi.");
            return;
        }
        if (!formData.jenis_prestasi_pelatihan) {
            setErrorMsg("Jenis prestasi/pelatihan wajib dipilih.");
            return;
        }
        if (!formData.tempat_prestasi_pelatihan.trim()) {
            setErrorMsg("Tempat prestasi/pelatihan wajib diisi.");
            return;
        }
        if (!formData.tgl_prestasi_pelatihan) {
            setErrorMsg("Tanggal prestasi/pelatihan wajib diisi.");
            return;
        }

        // Must have file if creating new (not editing and not revising)
        if (!isEditMode && !isRevisionMode && !fileBukti) {
            setErrorMsg("Semua field harus diisi.");
            setIsSubmitting(false);
            return;
        }

        if (isLocked) {
            setErrorMsg('Bukti sudah divalidasi dan tidak dapat diubah');
            return;
        }

        const confirmed = await alert.confirm({
            title: isEditMode ? "Simpan Perubahan Bukti" : (isRevisionMode ? "Simpan Perbaikan Bukti" : "Simpan Bukti"),
            message: isEditMode
                ? "Apakah Anda yakin ingin menyimpan perubahan bukti pelatihan/prestasi ini?"
                : (isRevisionMode
                    ? "Apakah Anda yakin ingin menyimpan perbaikan bukti ini? Dokumen baru akan dibuat sebagai revisi dari yang ditolak."
                    : "Apakah Anda yakin ingin menyimpan bukti pelatihan/prestasi ini?"
                ),
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        processSubmit();
    };

    const processSubmit = async () => {
        setIsSubmitting(true);

        const body = new FormData();
        body.append("nama_prestasi_pelatihan", formData.nama_prestasi_pelatihan.trim());
        body.append("jenis_prestasi_pelatihan", formData.jenis_prestasi_pelatihan);
        body.append("tempat_prestasi_pelatihan", formData.tempat_prestasi_pelatihan.trim());
        body.append("tgl_prestasi_pelatihan", formData.tgl_prestasi_pelatihan);
        body.append("ket_prestasi_pelatihan", formData.ket_prestasi_pelatihan.trim());
        
        // Send from_id if in revision mode
        if (isRevisionMode && fromIdProp) {
            body.append("from_id_prestasi_pelatihan", fromIdProp);
        }
        
        if (fileBukti) {
            body.append("file_bukti", fileBukti);
            body.append("nama_dok_prestasi_pelatihan", fileBukti.name);
        }

        if (isEditMode) {
            body.append("_method", "PUT");
        }

        try {
            const token = localStorage.getItem("token");
            const base = formData.jenis_prestasi_pelatihan === 'Prestasi' ? 'bukti-prestasi' : 'bukti-pelatihan';
            const fetchUrl = isEditMode
                ? `${API_URL}/${base}/update/${id}`
                : `${API_URL}/${base}/create`;
            const minimumLoading = new Promise((resolve) => {
                window.setTimeout(resolve, 700);
            });

            const responsePromise = fetch(fetchUrl, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
                body,
            });

            const [response] = await Promise.all([responsePromise, minimumLoading]);

            const data = await response.json();

            if (!response.ok || !data.status) {
                if (response.status === 422 && data.errors) {
                    setValidationErrors(data.errors);
                    const firstError = Object.values(data.errors)[0][0];
                    throw new Error(firstError);
                }
                throw new Error(data.message || "Gagal menyimpan bukti pelatihan/prestasi.");
            }

            setSuccessMsg(isEditMode ? "Bukti berhasil diperbarui!" : (isRevisionMode ? "Bukti perbaikan berhasil disimpan!" : "Bukti berhasil disimpan!"));
            if (!isEditMode) {
                setFormData({
                    nama_prestasi_pelatihan: "",
                    jenis_prestasi_pelatihan: "Pelatihan",
                    tempat_prestasi_pelatihan: "",
                    tgl_prestasi_pelatihan: "",
                    ket_prestasi_pelatihan: "",
                });
                setFileBukti(null);
                setExistingDokumen([]);
                if (fileInputRef.current) fileInputRef.current.value = "";
            }

            setTimeout(() => {
                if (onSuccess) {
                    onSuccess();
                } else {
                    navigate("/bukti-pelatihan");
                }
            }, 1200);
        } catch (error) {
            setErrorMsg(error.message || "Terjadi kesalahan sistem.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCancel = () => {
        if (isSubmitting) return;

        setExistingDokumen([]);

        if (onClose) {
            onClose();
            return;
        }

        navigate("/bukti-pelatihan");
    };

    return (
        <div style={{ maxWidth: "960px", margin: "0 auto", position: "relative" }}>

            {/* Page Header */}
            {!onClose && (
                <div style={{ marginBottom: "32px" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px", borderBottom: "1px solid #E5E7EB", paddingBottom: "24px" }}>
                        <div>
                            <h2 style={{ marginBottom: "8px", fontSize: "34px", lineHeight: 1.2 }}>
                                {isEditMode ? "Ubah Pelatihan/Prestasi" : (isRevisionMode ? "Perbaikan Pelatihan/Prestasi" : "Form Upload Pelatihan/Prestasi")}
                            </h2>
                            <p className="text-body-regular text-low-em" style={{ margin: 0 }}>
                                {isEditMode 
                                    ? "Silakan perbarui data laporan pelatihan/prestasi di bawah ini."
                                    : (isRevisionMode
                                        ? "Silakan perbaiki data yang ditolak. Dokumen baru akan dibuat sebagai revisi."
                                        : "Silakan lengkapi informasi kegiatan dan unggah dokumen bukti seperti sertifikat, piagam, atau file pendukung lainnya."
                                    )
                                }
                            </p>
                        </div>
                    </div>
                </div>
            )}

            {/* Alert Messages */}
            {errorMsg && (
                <div className="alert alert-danger alert-dismissible fade show mb-4" role="alert">
                    {errorMsg}
                    <button type="button" className="btn-close" onClick={() => setErrorMsg("")} aria-label="Close"></button>
                </div>
            )}
            {successMsg && (
                <div className="alert alert-success alert-dismissible fade show mb-4" role="alert">
                    {successMsg}
                    <button type="button" className="btn-close" onClick={() => setSuccessMsg("")} aria-label="Close"></button>
                </div>
            )}

            {isLocked && (
                <div className="alert alert-warning mb-4" role="alert">
                    <strong>Perhatian:</strong> Bukti sudah divalidasi dan tidak dapat diedit atau dihapus. Anda masih dapat melihat detail.
                </div>
            )}

            {/* Form Card */}
            <div>
                {isLoadingData ? (
                    <div style={{ textAlign: "center", color: "var(--text-low-emphasis)" }}>
                        Memuat data form...
                    </div>
                ) : (
                    <form onSubmit={handleSubmit}>
                        {/* Row 1: Nama + Jenis */}
                        <div className="">
                            <div className="">
                                <FormInput
                                    label="Nama Prestasi / Pelatihan"
                                    name="nama_prestasi_pelatihan"
                                    value={formData.nama_prestasi_pelatihan}
                                    onChange={handleChange}
                                    placeholder="Contoh: Juara 1 Lomba Matematika"
                                    required
                                    disabled={isLocked}
                                />
                            </div>
                            <div className="">
                                <FormSelect
                                    label="Jenis"
                                    name="jenis_prestasi_pelatihan"
                                    value={formData.jenis_prestasi_pelatihan}
                                    onChange={handleChange}
                                    required
                                    disabled={isLocked || isEditMode || isRevisionMode}
                                    options={[
                                        { value: "Pelatihan", label: "Pelatihan" },
                                        { value: "Prestasi", label: "Prestasi" }
                                    ]}
                                    placeholder={null}
                                />
                            </div>
                        </div>

                        {/* Row 2: Tempat + Tanggal */}
                        <div className="">
                            <div className="">
                                <FormInput
                                    label="Tempat Pelaksanaan"
                                    name="tempat_prestasi_pelatihan"
                                    value={formData.tempat_prestasi_pelatihan}
                                    onChange={handleChange}
                                    placeholder="Contoh: Aula Sekolah"
                                    required
                                    disabled={isLocked}
                                />
                            </div>
                            <div className="">
                                <FormInput
                                    label="Tanggal Kegiatan"
                                    type="date"
                                    name="tgl_prestasi_pelatihan"
                                    value={formData.tgl_prestasi_pelatihan}
                                    onChange={handleChange}
                                    required
                                    disabled={isLocked}
                                />
                            </div>
                        </div>

                        {/* Row 3: Catatan */}
                        <FormTextarea
                            label="Catatan Tambahan (Opsional)"
                            name="ket_prestasi_pelatihan"
                            value={formData.ket_prestasi_pelatihan}
                            onChange={handleChange}
                            placeholder="Tuliskan keterangan tambahan jika ada..."
                            disabled={isLocked}
                            rows={3}
                        />

                        {/* Row 4: Upload Bukti */}
                        <div style={{ marginBottom: "var(--space-4)" }}>
                            {isLocked ? (
                                <div style={{ marginBottom: "16px" }}>
                                    <label className="form-label fw-medium text-dark">
                                        Upload Bukti Sertifikat / Dokumen
                                    </label>
                                    <div style={{ padding: "16px", border: "1px solid #E5E7EB", borderRadius: "8px", backgroundColor: "#FFF9EB", color: "#92400E" }}>
                                        Bukti sudah divalidasi. Anda tidak dapat mengubah file.
                                    </div>
                                </div>
                            ) : !fileBukti ? (
                                <FormFileInput
                                    label="Upload Bukti Sertifikat / Dokumen"
                                    id="file_bukti"
                                    accept=".pdf,.jpg,.jpeg,.png"
                                    onChange={handleFileSelect}
                                    required={!isEditMode && !isRevisionMode}
                                    helperText="Hanya file PDF, JPG, dan PNG. Maksimal 2 MB."
                                />
                            ) : (
                                <div style={{ marginBottom: "16px" }}>
                                    <label className="form-label fw-medium text-dark">
                                        File Bukti Terpilih
                                    </label>
                                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px", border: "1px solid #BFDBFE", borderRadius: "12px", backgroundColor: "#EFF6FF" }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                            <div style={{ fontSize: "24px" }}><i className="bi bi-file-earmark-text text-primary"></i></div>
                                            <div>
                                                <div style={{ fontWeight: "600", color: "var(--text-high-emphasis)" }}>{fileBukti.name}</div>
                                                <div className="text-body-small text-muted">{(fileBukti.size / 1024 / 1024).toFixed(2)} MB</div>
                                            </div>
                                        </div>
                                        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                                            <Button 
                                                type="button" 
                                                variant="outline"
                                                onClick={togglePreview}
                                            >
                                                {previewFile ? "Tutup Pratinjau" : "Pratinjau"}
                                            </Button>
                                            <Button 
                                                type="button" 
                                                onClick={handleRemoveFile}
                                                variant="danger"
                                            >
                                                Hapus
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {previewFile && (
                                <div style={{ marginTop: "16px" }}>
                                    <DocumentViewer 
                                        file={previewFile} 
                                        onOpenNewTab={() => window.open(previewFile.url, "_blank")}
                                    />
                                </div>
                            )}
                            {isEditMode && !fileBukti && (
                                <p className="form-text text-muted" style={{ marginTop: "8px" }}>
                                    Biarkan kosong jika Anda tidak ingin mengubah file bukti lamanya.
                                </p>
                            )}
                            {isRevisionMode && existingDokumen.length > 0 && (
                                <div style={{ marginTop: "16px", padding: "12px", backgroundColor: "#EFF6FF", border: "1px solid #BFDBFE", borderRadius: "8px" }}>
                                    <p className="text-body-small text-dark fw-semibold" style={{ margin: "0 0 8px 0" }}>
                                        Dokumen Sebelumnya (dari entry yang ditolak):
                                    </p>
                                    <div style={{ display: "grid", gap: "8px" }}>
                                        {existingDokumen.map((dok) => (
                                            <div key={dok.id} style={{ display: "flex", alignItems: "center", gap: "8px", padding: "8px", backgroundColor: "white", borderRadius: "6px", border: "1px solid #E5E7EB" }}>
                                                <i className="bi bi-file-earmark-check text-success"></i>
                                                <span className="text-body-small text-dark fw-medium" style={{ flex: 1 }}>{dok.nama_dok_prestasi_pelatihan}</span>
                                            </div>
                                        ))}
                                    </div>
                                    <p className="text-body-small text-muted" style={{ margin: "8px 0 0 0" }}>
                                        Upload file baru jika ingin mengubah dokumen bukti. Jika dokumen sudah sesuai, Anda bisa lewati tahap ini.
                                    </p>
                                </div>
                            )}
                            {(isEditMode || isRevisionMode) && !existingDokumen.length && (
                                <p className="form-text text-muted" style={{ marginTop: "8px" }}>
                                    Biarkan kosong jika Anda tidak ingin mengubah file bukti.
                                </p>
                            )}
                        </div>

                        {/* Actions */}
                        <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--space-2)", borderTop: "1px solid #E5E7EB", paddingTop: "var(--space-3)" }}>
                            <Button
                                type="button"
                                variant=""
                                onClick={handleCancel}
                                disabled={isSubmitting}
                            >
                                Batal
                            </Button>
                            <Button
                                type="submit"
                                className="btn btn-primary"
                                disabled={isSubmitting || isLocked}
                            >
                                {isLocked ? "Tidak dapat diubah" : (isSubmitting ? "Menyimpan..." : (isEditMode ? "Simpan Perubahan" : (isRevisionMode ? "Simpan Perbaikan" : "Simpan Bukti")))}
                            </Button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}

export default ManageBuktiPelatihan;
