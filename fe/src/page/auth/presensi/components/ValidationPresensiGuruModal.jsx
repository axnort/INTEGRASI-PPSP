import React, { useState } from "react";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

export default function ValidationPresensiGuruModal({ isOpen, onClose, presensiData, onSuccess }) {
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");
    const [isConfirming, setIsConfirming] = useState(false);
    const [confirmAction, setConfirmAction] = useState(null); // 'validate' or 'reject'

    if (!isOpen || !presensiData) return null;

    const presensiId =
        presensiData.id_presensi_guru ??
        presensiData.id_presensi_karyawan ??
        presensiData.id;

    const handleValidateClick = () => {
        setConfirmAction('validate');
        setIsConfirming(true);
    };

    const handleRejectClick = () => {
        setConfirmAction('reject');
        setIsConfirming(true);
    };

    const handleConfirmValidate = async () => {
        try {
            setIsSubmitting(true);
            setError("");
            const token = localStorage.getItem("token");
            
            const res = await fetch(`${API_URL}/presensi-guru/validate/${presensiId}`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    Accept: "application/json"
                }
            });

            const result = await res.json();
            if (!res.ok || !result.status) {
                throw new Error(result.message || "Gagal memvalidasi presensi");
            }

            setIsConfirming(false);
            onSuccess?.();
            onClose?.();
        } catch (err) {
            setError(err.message || "Gagal memvalidasi presensi");
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleConfirmReject = async () => {
        try {
            setIsSubmitting(true);
            setError("");
            const token = localStorage.getItem("token");
            
            const res = await fetch(`${API_URL}/presensi-guru/reject/${presensiId}`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    Accept: "application/json"
                }
            });

            const result = await res.json();
            if (!res.ok || !result.status) {
                throw new Error(result.message || "Gagal menolak presensi");
            }

            setIsConfirming(false);
            onSuccess?.();
            onClose?.();
        } catch (err) {
            setError(err.message || "Gagal menolak presensi");
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString("id-ID", { year: "numeric", month: "2-digit", day: "2-digit" });
    };

    const formatTime = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleTimeString("id-ID", { 
            hour: "2-digit", 
            minute: "2-digit" 
        });
    };   

    const getStatusBadgeStyle = (status) => {
        const styles = {
            Menunggu: { backgroundColor: "#FFF3E0", color: "#F57C00" },
            Divalidasi: { backgroundColor: "#E8F5E9", color: "#2E7D32" },
            Ditolak: { backgroundColor: "#FFEBEE", color: "#D32F2F" },
            Dihapus: { backgroundColor: "#F3E5F5", color: "#7B1FA2" }
        };
        return styles[status] || { backgroundColor: "#F0F0F0", color: "#666" };
    };

    const renderStatusBadge = (status) => {
        const style = getStatusBadgeStyle(status);
        return (
            <span style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "4px 10px",
                borderRadius: "8px",
                backgroundColor: style.backgroundColor,
                color: style.color,
                fontSize: "12px",
                fontWeight: 700,
                lineHeight: "16px",
                verticalAlign: "middle"
            }}>
                {status}
            </span>
        );
    };

    return (
        <>
            {/* Modal Backdrop */}
            <div
                onClick={onClose}
                style={{
                    position: "fixed",
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: "rgba(0, 0, 0, 0.5)",
                    zIndex: 999,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center"
                }}
            >
                {/* Modal Content */}
                <div
                    onClick={(e) => e.stopPropagation()}
                    style={{
                        backgroundColor: "#FFFFFF",
                        borderRadius: "12px",
                        boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)",
                        width: "90%",
                        maxWidth: "600px",
                        maxHeight: "90vh",
                        overflow: "auto",
                        display: "flex",
                        flexDirection: "column"
                    }}
                >
                    {/* Modal Header */}
                    <div
                        style={{
                            padding: "var(--space-4)",
                            borderBottom: "1px solid #E0E0E0",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center"
                        }}
                    >
                        <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700, color: "var(--brand-primary-500)" }}>Detail Presensi</h2>
                        <button
                            onClick={onClose}
                            style={{
                                backgroundColor: "transparent",
                                border: "none",
                                cursor: "pointer",
                                fontSize: "24px",
                                color: "var(--text-low-emphasis)",
                                padding: 0,
                                width: "32px",
                                height: "32px",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center"
                            }}
                        >&times;
                            </button>
                    </div>

                    {/* Modal Body */}
                    <div style={{ padding: "var(--space-4)", flex: 1 }}>
                        {error && (
                            <div
                                style={{
                                    backgroundColor: "#FFEBEE",
                                    color: "var(--error)",
                                    padding: "var(--space-3)",
                                    borderRadius: "var(--radius-small)",
                                    marginBottom: "var(--space-3)",
                                    borderLeft: "4px solid var(--error)"
                                }}
                            >
                                {error}
                            </div>
                        )}

                        {/* Details Grid */}
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-3)" }}>
                            {/* NIP */}
                            <div>
                                <label style={{ display: "block", fontSize: "12px", color: "var(--text-low-emphasis)", marginBottom: "4px", fontWeight: 600 }}>NIP</label>
                                <p style={{ margin: 0, fontSize: "14px", fontWeight: 500 }}>{presensiData.nip_karyawan}</p>
                            </div>

                            {/* Nama */}
                            <div>
                                <label style={{ display: "block", fontSize: "12px", color: "var(--text-low-emphasis)", marginBottom: "4px", fontWeight: 600 }}>Nama</label>
                                <p style={{ margin: 0, fontSize: "14px", fontWeight: 500 }}>{presensiData.karyawan?.nama_lengkap_gelar || presensiData.nama_lengkap_gelar || "-"}</p>
                            </div>

                            {/* Tanggal */}
                            <div>
                                <label style={{ display: "block", fontSize: "12px", color: "var(--text-low-emphasis)", marginBottom: "4px", fontWeight: 600 }}>Tanggal</label>
                                <p style={{ margin: 0, fontSize: "14px", fontWeight: 500 }}>{formatDate(presensiData.waktu_masuk)}</p>
                            </div>

                            {/* Status */}
                            <div>
                                <label style={{ display: "block", fontSize: "12px", color: "var(--text-low-emphasis)", marginBottom: "4px", fontWeight: 600 }}>Status</label>
                                <div style={{ margin: 0, fontSize: "14px", fontWeight: 500, display: "flex", alignItems: "center" }}>
                                    {renderStatusBadge(presensiData.status_presensi_guru || presensiData.status_presensi_karyawan)}
                                </div>
                            </div>

                            {/* Jam Masuk */}
                            <div>
                                <label style={{ display: "block", fontSize: "12px", color: "var(--text-low-emphasis)", marginBottom: "4px", fontWeight: 600 }}>Jam Masuk</label>
                                <p style={{ margin: 0, fontSize: "14px", fontWeight: 500 }}>{formatTime(presensiData.waktu_masuk)}</p>
                            </div>

                            {/* Jam Keluar */}
                            <div>
                                <label style={{ display: "block", fontSize: "12px", color: "var(--text-low-emphasis)", marginBottom: "4px", fontWeight: 600 }}>Jam Keluar</label>
                                <p style={{ margin: 0, fontSize: "14px", fontWeight: 500 }}>{formatTime(presensiData.waktu_keluar)}</p>
                            </div>
                        </div>

                        {/* Catatan */}
                        {presensiData.catatan && (
                            <div style={{ marginTop: "var(--space-3)" }}>
                                <label style={{ display: "block", fontSize: "12px", color: "var(--text-low-emphasis)", marginBottom: "4px", fontWeight: 600 }}>Catatan</label>
                                <p style={{ margin: 0, fontSize: "14px", color: "var(--text-medium-emphasis)", lineHeight: "1.5" }}>{presensiData.catatan}</p>
                            </div>
                        )}

                        {/* Action Buttons */}
                        <div style={{ display: "flex", gap: "var(--space-2)", marginTop: "var(--space-4)" }}>
                            <button
                                type="button"
                                onClick={handleValidateClick}
                                disabled={isSubmitting}
                                className="btn-primary"
                                style={{
                                    flex: 1,
                                    opacity: isSubmitting ? 0.6 : 1,
                                    cursor: isSubmitting ? "not-allowed" : "pointer"
                                }}
                            >
                                {isSubmitting ? "Memproses..." : "Validasi"}
                            </button>
                            <button
                                type="button"
                                onClick={handleRejectClick}
                                disabled={isSubmitting}
                                style={{
                                    flex: 1,
                                    padding: "10px 24px",
                                    backgroundColor: isSubmitting ? "#CCCCCC" : "var(--error)",
                                    color: "#FFFFFF",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: isSubmitting ? "not-allowed" : "pointer",
                                    fontSize: "14px",
                                    fontWeight: 600
                                }}
                                onMouseEnter={(e) => {
                                    if (!isSubmitting) e.target.style.opacity = "0.9";
                                }}
                                onMouseLeave={(e) => {
                                    if (!isSubmitting) e.target.style.opacity = "1";
                                }}
                            >
                                {isSubmitting ? "Memproses..." : "Tolak"}
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            {/* Confirmation Modal */}
            {isConfirming && (
                <div
                    onClick={() => !isSubmitting && setIsConfirming(false)}
                    style={{
                        position: "fixed",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(0, 0, 0, 0.5)",
                        zIndex: 1000,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center"
                    }}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        style={{
                            backgroundColor: "#FFFFFF",
                            borderRadius: "12px",
                            boxShadow: "0 10px 40px rgba(0, 0, 0, 0.2)",
                            width: "90%",
                            maxWidth: "400px",
                            padding: "var(--space-4)",
                            textAlign: "center"
                        }}
                    >
                        <h3 style={{ margin: "0 0 var(--space-3) 0", fontSize: "16px", fontWeight: 700 }}>
                            {confirmAction === 'validate' ? 'Yakin Ingin Validasi?' : 'Yakin Ingin Menolak?'}
                        </h3>
                        <p style={{ margin: "0 0 var(--space-4) 0", fontSize: "14px", color: "var(--text-medium-emphasis)" }}>
                            {confirmAction === 'validate' 
                                ? 'Presensi akan diubah menjadi status Divalidasi.' 
                                : 'Presensi akan diubah menjadi status Ditolak.'}
                        </p>
                        <div style={{ display: "flex", gap: "var(--space-2)" }}>
                            <button
                                type="button"
                                onClick={() => setIsConfirming(false)}
                                disabled={isSubmitting}
                                style={{
                                    flex: 1,
                                    padding: "10px 24px",
                                    backgroundColor: "#F0F0F0",
                                    color: "#333333",
                                    border: "1px solid #E0E0E0",
                                    borderRadius: "6px",
                                    cursor: isSubmitting ? "not-allowed" : "pointer",
                                    fontSize: "14px",
                                    fontWeight: 600,
                                    opacity: isSubmitting ? 0.6 : 1
                                }}
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={confirmAction === 'validate' ? handleConfirmValidate : handleConfirmReject}
                                disabled={isSubmitting}
                                style={{
                                    flex: 1,
                                    padding: "10px 24px",
                                    backgroundColor: confirmAction === 'validate' ? "var(--brand-primary-500)" : "var(--error)",
                                    color: "#FFFFFF",
                                    border: "none",
                                    borderRadius: "6px",
                                    cursor: isSubmitting ? "not-allowed" : "pointer",
                                    fontSize: "14px",
                                    fontWeight: 600,
                                    opacity: isSubmitting ? 0.6 : 1
                                }}
                            >
                                {isSubmitting ? "Memproses..." : confirmAction === 'validate' ? "Ya, Validasi" : "Ya, Tolak"}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
