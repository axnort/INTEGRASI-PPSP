import { useEffect, useState } from "react";
import DocumentViewer from "../../../../components/DocumentViewer.jsx";
import { useAlert } from "../../../../hooks/useAlert.js";
import Modal from "../../../../components/ui/Modal.jsx";
import Button from "../../../../components/ui/Button.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function getStatusStyle(status) {
    if (status === "Disetujui") return { label: "Disetujui", bg: "#E8F5E9", color: "var(--success)" };
    if (status === "Ditolak") return { label: "Ditolak", bg: "#FCE8E8", color: "var(--error)" };
    return { label: status || "Menunggu Review", bg: "#FEF3C7", color: "#D97706" };
}

function getStatusCardCopy(status) {
    if (status === "Disetujui") {
        return {
            title: "Status Pengajuan",
            description: "Pengajuan izin/cuti ini sudah disetujui dan tidak dapat diproses ulang.",
            border: "1px solid #A7E0B3",
        };
    }

    if (status === "Ditolak") {
        return {
            title: "Status Pengajuan",
            description: "Pengajuan izin/cuti ini sudah ditolak. Tinjau catatan validator jika pemohon perlu melakukan perbaikan.",
            border: "1px solid #F3B5B5",
        };
    }

    return {
        title: "Status Pengajuan",
        description: "Pengajuan ini masih menunggu keputusan validasi.",
        border: "1px solid #FCD34D",
    };
}

function IjinReviewModal({ reviewData, onClose, onSuccess }) {
    const alert = useAlert();
    const [statusIjin, setStatusIjin] = useState(reviewData.status_ijin || "Menunggu Review");
    const [pesanPenolakan, setPesanPenolakan] = useState(reviewData.pesan_penolakan || "");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewFile, setPreviewFile] = useState(null);
    const [previewError, setPreviewError] = useState("");

    useEffect(() => {
        return () => {
            if (previewFile?.url) {
                URL.revokeObjectURL(previewFile.url);
            }
        };
    }, [previewFile]);

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    const closePreview = () => {
        if (previewFile?.url) {
            URL.revokeObjectURL(previewFile.url);
        }
        setPreviewFile(null);
        setPreviewError("");
    };

    const handleCancel = () => {
        if (isSubmitting) return;
        closePreview();
        onClose();
    };

    const togglePreview = async () => {
        if (!reviewData?.link_bukti_ijin_cuti || !reviewData?.id_tr_ic) return;

        if (previewFile) {
            closePreview();
            return;
        }

        setPreviewLoading(true);
        setPreviewError("");
        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/presensi/ijin/${reviewData.id_tr_ic}/download`, {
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
            const contentDisposition = response.headers.get("content-disposition");
            let filename = "Dokumen bukti izin";

            if (contentDisposition && contentDisposition.indexOf("attachment") !== -1) {
                const filenameRegex = /filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/;
                const matches = filenameRegex.exec(contentDisposition);
                if (matches != null && matches[1]) {
                    filename = matches[1].replace(/['"]/g, "");
                }
            }

            setPreviewFile({
                url: objectUrl,
                type: blob.type,
                name: filename,
            });
        } catch (error) {
            setPreviewError(error.message);
            alert.error(error.message);
        } finally {
            setPreviewLoading(false);
        }
    };

    const submitReview = async (action) => {
        if (isSubmitting || !isPending) return;

        const nextStatus = action === "approve" ? "Disetujui" : "Ditolak";
        setIsSubmitting(true);
        try {
            const token = localStorage.getItem("token");
            const routeType = reviewData.jenis_ijin ? reviewData.jenis_ijin.toLowerCase() : "karyawan";
            const response = await fetch(`${API_URL}/presensi/ijin/${routeType}/review/${reviewData.id_tr_ic}`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    Accept: "application/json",
                },
                body: JSON.stringify({
                    status_ijin: nextStatus,
                    pesan_penolakan: nextStatus === "Ditolak" ? pesanPenolakan.trim() : null,
                }),
            });

            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal melakukan validasi.");
            }

            setStatusIjin(nextStatus);
            alert.success(action === "approve" ? "Pengajuan izin berhasil disetujui." : "Pengajuan izin berhasil ditolak.");
            setTimeout(() => {
                if (onSuccess) onSuccess();
            }, 700);
        } catch (error) {
            alert.error(error.message || "Terjadi kesalahan sistem.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const requestReviewAction = async (action) => {
        if (!isPending || isSubmitting) return;

        if (action === "reject" && (!pesanPenolakan || !pesanPenolakan.trim())) {
            alert.error("Catatan wajib diisi saat menolak izin/cuti.");
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Validasi",
            message: action === "approve"
                ? "Yakin ingin menyetujui pengajuan izin/cuti ini?"
                : "Yakin ingin menolak pengajuan izin/cuti ini?",
            confirmText: "Ya, lanjutkan",
            confirmClassName: action === "approve" ? "btn-primary" : "btn-danger",
        });
        if (!confirmed) return;
        submitReview(action);
    };

    const pemohon = reviewData.karyawan?.nama_karyawan || reviewData.nama_karyawan || reviewData.nip_karyawan || "-";
    const statusStyle = getStatusStyle(statusIjin);
    const statusCopy = getStatusCardCopy(statusIjin);
    const isPending = statusIjin !== "Disetujui" && statusIjin !== "Ditolak";
    const supportingFileName = reviewData.link_bukti_ijin_cuti
        ? String(reviewData.link_bukti_ijin_cuti).split("/").pop() || "Dokumen Lampiran"
        : "Dokumen Lampiran";

    return (
        <Modal
            isOpen={true}
            onClose={handleCancel}
            title="Detail Pengajuan Izin/Cuti"
            size="xl"
            maxWidth="1150px"
        >
            <div style={{ display: "flex", height: "70vh", overflow: "hidden", margin: "-1rem", position: "relative" }}>
                {/* {isSubmitting && (
                    <div
                        style={{
                            position: "absolute",
                            inset: 0,
                            backgroundColor: "rgba(255,255,255,0.72)",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            zIndex: 10,
                            borderRadius: "inherit",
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
                            Menyimpan validasi...
                        </div>
                    </div>
                )} */}

                {/* Left Panel */}
                <div style={{ width: "400px", borderRight: "1px solid #F1F5F9", display: "flex", flexDirection: "column", backgroundColor: "#FCFCFD", overflowY: "auto" }}>
                    <div style={{ padding: "20px", flex: 1 }}>
                        <h4 style={{ marginTop: 0, marginBottom: "18px", color: "var(--brand-primary-500)" }}>Informasi Pengajuan</h4>
                        <div style={{ display: "grid", gridTemplateColumns: "120px 1fr", gap: "12px 16px", fontSize: "13px", marginBottom: "20px" }}>
                            <span className="text-low-em">Pemohon</span>
                            <span style={{ fontWeight: 600 }}>{pemohon}</span>
                            <span className="text-low-em">NIP</span>
                            <span style={{ fontWeight: 600 }}>{reviewData.nip_karyawan || "-"}</span>
                            <span className="text-low-em">Kategori</span>
                            <span style={{ fontWeight: 600 }}>{reviewData.jenis_ijin || "-"}</span>
                            <span className="text-low-em">Tanggal Mulai</span>
                            <span style={{ fontWeight: 600 }}>{formatDate(reviewData.tgl_awal)}</span>
                            <span className="text-low-em">Tanggal Selesai</span>
                            <span style={{ fontWeight: 600 }}>{formatDate(reviewData.tgl_selesai)}</span>
                            <span className="text-low-em">Keterangan</span>
                            <span style={{ fontWeight: 600, lineHeight: 1.5 }}>{reviewData.keterangan_ijin_cuti || "-"}</span>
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
                                {statusStyle.label}
                            </div>
                            <div className="text-body-small" style={{ lineHeight: 1.4, fontSize: "12px" }}>
                                {statusCopy.description}
                            </div>
                        </div>

                        <div style={{ marginTop: "20px" }}>
                            <h5 style={{ marginBottom: "10px", color: "var(--brand-primary-500)", fontWeight: 600 }}>Proses Validasi</h5>
                            <label htmlFor="catatan-validator-ijin" style={{ display: "block", marginBottom: "6px", fontWeight: 600, fontSize: "13px" }}>
                                Catatan Validator
                            </label>
                            <textarea
                                id="catatan-validator-ijin"
                                value={pesanPenolakan}
                                onChange={(event) => setPesanPenolakan(event.target.value)}
                                placeholder="Tulis saran atau alasan validasi di sini..."
                                rows={3}
                                className="form-control"
                                style={{ margin: 0, resize: "vertical", fontSize: "13px" }}
                                disabled={!isPending || isSubmitting}
                            />
                        </div>

                        <h5 style={{ marginTop: "20px", marginBottom: "10px", color: "var(--brand-primary-500)", fontWeight: 600 }}>Bukti Pendukung</h5>
                        {reviewData.link_bukti_ijin_cuti ? (
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "10px", padding: "10px 12px", border: "1px solid #E5E7EB", borderRadius: "8px", backgroundColor: "#FFFFFF" }}>
                                <div style={{ color: "var(--text-high-emphasis)", fontWeight: 600, fontSize: "13px", wordBreak: "break-all" }}>
                                    {supportingFileName}
                                </div>
                                <Button
                                    type="button"
                                    onClick={togglePreview}
                                    variant="outline"
                                    disabled={previewLoading}
                                >
                                    {previewLoading ? "Memuat..." : (previewFile ? "Tutup" : "Pratinjau")}
                                </Button>
                            </div>
                        ) : (
                            <div style={{ color: "var(--text-low-emphasis)", fontSize: "13px", fontStyle: "italic" }}>
                                Tidak ada dokumen bukti.
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end" style={{ padding: "12px 20px", borderTop: "1px solid #F1F5F9", backgroundColor: "#FFFFFF", gap: "8px", flexShrink: 0 }}>
                        <Button
                            type="button"
                            onClick={handleCancel}
                            disabled={isSubmitting}
                            variant="outline"
                        >
                            Batal
                        </Button>
                        <Button
                            type="button"
                            onClick={() => requestReviewAction("reject")}
                            variant="danger"
                            disabled={isSubmitting || !isPending}
                        >
                            Tolak
                        </Button>
                        <Button
                            type="button"
                            onClick={() => requestReviewAction("approve")}
                            variant="primary"
                            disabled={isSubmitting || !isPending}
                        >
                            Setujui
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

export default IjinReviewModal;
