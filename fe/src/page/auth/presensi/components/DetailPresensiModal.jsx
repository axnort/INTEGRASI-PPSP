import { useState } from "react";

export default function DetailPresensiModal({ item, onClose }) {
    if (!item) return null;

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    };

    const formatDateTime = (dt) => {
        if (!dt) return "-";
        return new Date(dt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    };

    const isValidated = item.jurnal?.status_jurnal_mengajar?.includes("Sudah Divalidasi");
    const validatorName = item.jurnal?.validator?.nama_lengkap_gelar || "-";

    return (
        <div style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: "rgba(0, 0, 0, 0.5)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 1000
        }}>
            <div style={{
                backgroundColor: "#FFFFFF",
                borderRadius: "8px",
                boxShadow: "0 4px 16px rgba(0,0,0,0.15)",
                maxWidth: "600px",
                width: "90%",
                maxHeight: "85vh",
                overflowY: "auto"
            }}>
                {/* Header */}
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "24px",
                    borderBottom: "1px solid #E0E0E0"
                }}>
                    <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>Detail Presensi</h2>
                    <button
                        onClick={onClose}
                        style={{
                            backgroundColor: "transparent",
                            border: "none",
                            cursor: "pointer",
                            fontSize: "28px",
                            color: "#999",
                            padding: 0,
                            width: "32px",
                            height: "32px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center"
                        }}
                    >
                        ×
                    </button>
                </div>

                {/* Content */}
                <div style={{ padding: "24px", backgroundColor: "#FAFAFA" }}>
                    <div style={{
                        backgroundColor: "#FFFFFF",
                        borderRadius: "6px",
                        padding: "24px",
                        display: "grid",
                        gap: "20px"
                    }}>
                        {/* Tanggal Row */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "140px 1fr",
                            gap: "20px",
                            paddingBottom: "20px",
                            borderBottom: "1px solid #E0E0E0"
                        }}>
                            <div style={{ color: "#555", fontSize: "13px", fontWeight: 600 }}>Tanggal</div>
                            <div style={{ color: "#333", fontSize: "14px", fontWeight: 500 }}>{formatDate(item.waktu_masuk)}</div>
                        </div>

                        {/* Jam Masuk Row */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "140px 1fr",
                            gap: "20px",
                            paddingBottom: "20px",
                            borderBottom: "1px solid #E0E0E0"
                        }}>
                            <div style={{ color: "#555", fontSize: "13px", fontWeight: 600 }}>Jam Masuk</div>
                            <div style={{ color: "#333", fontSize: "14px", fontWeight: 500 }}>{formatDateTime(item.waktu_masuk)}</div>
                        </div>

                        {/* Jam Keluar Row */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "140px 1fr",
                            gap: "20px",
                            paddingBottom: "20px",
                            borderBottom: "1px solid #E0E0E0"
                        }}>
                            <div style={{ color: "#555", fontSize: "13px", fontWeight: 600 }}>Jam Keluar</div>
                            <div style={{ color: "#333", fontSize: "14px", fontWeight: 500 }}>{formatDateTime(item.waktu_keluar)}</div>
                        </div>

                        {/* Jurnal Divalidasi Oleh Row */}
                        {isValidated && (
                            <div style={{
                                display: "grid",
                                gridTemplateColumns: "140px 1fr",
                                gap: "20px",
                                paddingBottom: "20px",
                                borderBottom: "1px solid #E0E0E0"
                            }}>
                                <div style={{ color: "#555", fontSize: "13px", fontWeight: 600 }}>Divalidasi oleh</div>
                                <div style={{ color: "#333", fontSize: "14px", fontWeight: 500 }}>{validatorName}</div>
                            </div>
                        )}

                        {/* Status Row */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "140px 1fr",
                            gap: "20px"
                        }}>
                            <div style={{ color: "#555", fontSize: "13px", fontWeight: 600 }}>Status</div>
                            <div>
                                <span style={{
                                    display: "inline-block",
                                    backgroundColor: "#E8F5E9",
                                    color: "#2E7D32",
                                    padding: "6px 14px",
                                    borderRadius: "16px",
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    letterSpacing: "0.5px"
                                }}>
                                    ● Presensi Telah berhasil
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div style={{
                    padding: "20px 24px",
                    borderTop: "1px solid #E0E0E0",
                    display: "flex",
                    justifyContent: "flex-end"
                }}>
                    <button
                        onClick={onClose}
                        style={{
                            backgroundColor: "transparent",
                            color: "#0066CC",
                            border: "1px solid #0066CC",
                            padding: "8px 24px",
                            borderRadius: "4px",
                            cursor: "pointer",
                            fontWeight: 600,
                            fontSize: "13px"
                        }}
                        onMouseEnter={(e) => {
                            e.target.style.backgroundColor = "#E3F2FD";
                        }}
                        onMouseLeave={(e) => {
                            e.target.style.backgroundColor = "transparent";
                        }}
                    >
                        Tutup
                    </button>
                </div>
            </div>
        </div>
    );
}
