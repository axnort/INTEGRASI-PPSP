import { useEffect, useState } from "react";
import DocumentViewer from "../../../../components/DocumentViewer.jsx";
import Modal from "../../../../components/ui/Modal.jsx";
import Button from "../../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function IjinDetailModal({ data, onClose }) {
    const [previewFile, setPreviewFile] = useState(null);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewError, setPreviewError] = useState("");

    useEffect(() => {
        return () => {
            if (previewFile?.url) {
                URL.revokeObjectURL(previewFile.url);
            }
        };
    }, [previewFile]);

    const togglePreview = async () => {
        if (!data?.link_bukti_ijin_cuti) return;

        if (previewFile) {
            if (previewFile.url) URL.revokeObjectURL(previewFile.url);
            setPreviewFile(null);
            setPreviewError("");
            return;
        }

        setPreviewLoading(true);
        setPreviewError("");
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${API_URL}/presensi/ijin/${data.id_tr_ic}/download`, {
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
            
            // Try to extract filename from content-disposition header if available, otherwise use a default
            const contentDisposition = response.headers.get('content-disposition');
            let filename = "Dokumen bukti";
            if (contentDisposition && contentDisposition.indexOf('attachment') !== -1) {
                const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                const matches = filenameRegex.exec(contentDisposition);
                if (matches != null && matches[1]) { 
                    filename = matches[1].replace(/['"]/g, '');
                }
            }

            setPreviewFile({
                url: objectUrl,
                type: blob.type,
                name: filename,
            });
        } catch (error) {
            setPreviewError(error.message);
        } finally {
            setPreviewLoading(false);
        }
    };
    if (!data) return null;

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString("id-ID", {
            day: 'numeric', month: 'long', year: 'numeric'
        });
    };

    const getStatusStyle = (status) => {
        if (status === 'Disetujui') return { bg: "#E8F5E9", color: "var(--success)" };
        if (status === 'Ditolak') return { bg: "#FCE8E8", color: "var(--error)" };
        return { bg: "#FEF3C7", color: "#D97706" }; // Menunggu
    };

    const getStatusCardCopy = (statusValue) => {
        if (statusValue === "Disetujui") {
            return {
                title: "Status Pengajuan",
                label: "Disetujui",
                description: "Pengajuan izin/cuti sudah disetujui oleh validator.",
                border: "1px solid #A7F3D0",
            };
        }

        if (statusValue === "Ditolak") {
            return {
                title: "Status Pengajuan",
                label: "Ditolak",
                description: data.pesan_penolakan || "Pengajuan izin/cuti ditolak oleh validator.",
                border: "1px solid #FCA5A5",
            };
        }

        return {
            title: "Status Pengajuan",
            label: statusValue || "Menunggu Review",
            description: "Pengajuan ini masih menunggu proses validasi.",
            border: "1px solid #FACC15",
        };
    };

    const closeModal = () => {
        if (previewFile?.url) {
            URL.revokeObjectURL(previewFile.url);
        }
        onClose();
    };

    const status = data.status_ijin || "Menunggu Review";
    const statusStyle = getStatusStyle(status);
    const statusCopy = getStatusCardCopy(status);
    const applicantName = data.karyawan ? data.karyawan.nama_karyawan : data.nip_karyawan;
    const supportingFileName = data.link_bukti_ijin_cuti
        ? String(data.link_bukti_ijin_cuti).split("/").pop() || "Dokumen bukti izin"
        : "";

    return (
        <Modal
            isOpen={true}
            onClose={closeModal}
            title="Detail Pengajuan Izin/Cuti"
            size="lg"
            maxWidth="1150px"
        >
            <div style={{ display: "flex", height: "70vh", overflow: "hidden", margin: "-1rem" }}>
                {/* Left Panel */}
                <div style={{ width: "400px", borderRight: "1px solid #F1F5F9", display: "flex", flexDirection: "column", backgroundColor: "#FCFCFD", overflowY: "auto" }}>
                    <div style={{ padding: "20px", flex: 1 }}>
                        <h4 style={{ marginTop: 0, marginBottom: "18px", color: "var(--brand-primary-500)" }}>Detail Pengajuan</h4>
                        <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "12px 16px", fontSize: "13px", marginBottom: "20px" }}>
                            <span className="text-low-em">Pemohon</span>
                            <span style={{ fontWeight: 600 }}>{applicantName || "-"}</span>
                            <span className="text-low-em">NIP</span>
                            <span style={{ fontWeight: 600 }}>{data.nip_karyawan || "-"}</span>
                            <span className="text-low-em">Kategori</span>
                            <span style={{ fontWeight: 600 }}>{data.jenis_ijin || "-"}</span>
                            <span className="text-low-em">Tanggal Mulai</span>
                            <span style={{ fontWeight: 600 }}>{formatDate(data.tgl_awal)}</span>
                            <span className="text-low-em">Tanggal Selesai</span>
                            <span style={{ fontWeight: 600 }}>{formatDate(data.tgl_selesai)}</span>
                            <span className="text-low-em">Keterangan</span>
                            <span style={{ fontWeight: 600, lineHeight: 1.5 }}>{data.keterangan_ijin_cuti || "-"}</span>
                            {data.pesan_penolakan && (
                                <>
                                    <span className="text-low-em">Catatan Validator</span>
                                    <span style={{ fontWeight: 600, lineHeight: 1.5 }}>{data.pesan_penolakan}</span>
                                </>
                            )}
                        </div>

                        <div
                            style={{
                                marginBottom: "20px",
                                padding: "16px 20px",
                                borderRadius: "12px",
                                backgroundColor: statusStyle.bg,
                                color: statusStyle.color,
                                border: statusCopy.border,
                            }}
                        >
                            <div className="text-body-small" style={{ opacity: 0.8, marginBottom: "4px", fontSize: "12px" }}>
                                {statusCopy.title}
                            </div>
                            <div style={{ fontSize: "18px", fontWeight: 700, marginBottom: "4px" }}>
                                {statusCopy.label}
                            </div>
                            <div className="text-body-small" style={{ lineHeight: 1.4, fontSize: "12px" }}>
                                {statusCopy.description}
                            </div>
                        </div>

                        <h5 style={{ marginTop: 0, marginBottom: "10px", color: "var(--brand-primary-500)", fontWeight: 600 }}>Bukti Pendukung</h5>
                        {data.link_bukti_ijin_cuti ? (
                            <div style={{ display: "grid", gap: "8px", marginBottom: "20px" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "10px 12px", border: "1px solid #E5E7EB", borderRadius: "8px", backgroundColor: "#FFFFFF" }}>
                                    <div style={{ color: "var(--text-high-emphasis)", fontWeight: 600, fontSize: "13px", wordBreak: "break-all" }}>{supportingFileName}</div>
                                    <Button
                                        onClick={togglePreview}
                                        variant="outline"
                                        disabled={previewLoading}
                                    >
                                        {previewLoading ? "Memuat..." : (previewFile ? "Tutup" : "Pratinjau")}
                                    </Button>
                                </div>
                            </div>
                        ) : (
                            <div style={{ marginBottom: "20px", color: "var(--text-low-emphasis)", fontSize: "13px", fontStyle: "italic" }}>Tidak ada dokumen bukti.</div>
                        )}
                        {previewError && (
                            <div style={{ color: "var(--error)", fontSize: "12px", marginTop: "-8px", marginBottom: "20px" }}>{previewError}</div>
                        )}
                    </div>

                    <div style={{ padding: "12px 20px", borderTop: "1px solid #F1F5F9", display: "flex", justifyContent: "flex-end", backgroundColor: "#FFFFFF", gap: "8px", flexShrink: 0 }}>
                        <Button
                            type="button"
                            onClick={closeModal}
                            variant="outline"
                        >
                            Tutup
                        </Button>
                    </div>
                </div>

                {/* Right Panel */}
                <div style={{ flex: 1, backgroundColor: "#F8FAFC", display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
                    {!previewFile && !previewLoading && !previewError ? (
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "24px", textAlign: "center" }}>
                            <p style={{ margin: "0 0 12px 0", color: "var(--text-low-emphasis)", fontSize: "13px" }}>
                                Klik tombol "Pratinjau" di sebelah kiri untuk memuat dokumen.
                            </p>
                        </div>
                    ) : (
                        <div style={{ flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
                            <DocumentViewer
                                file={previewFile}
                                loading={previewLoading && !previewFile}
                                error={previewError}
                                height="100%"
                                style={{ height: "100%", flex: 1, margin: 0, border: "none", borderRadius: 0 }}
                                onOpenNewTab={() => previewFile?.url && window.open(previewFile.url, "_blank", "noopener,noreferrer")}
                            />
                        </div>
                    )}
                </div>
            </div>
        </Modal>
    );
}

export default IjinDetailModal;
