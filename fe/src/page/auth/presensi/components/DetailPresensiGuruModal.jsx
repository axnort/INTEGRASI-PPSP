function DetailPresensiGuruModal({ isOpen, onClose, data, validatorName }) {
    if (!isOpen || !data) return null;

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
    };

    const formatTime = (dt) => {
        if (!dt) return "-";
        return new Date(dt).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
    };

    return (
        <div 
            style={{
                position: "fixed",
                inset: 0,
                backgroundColor: "rgba(0, 0, 0, 0.5)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                zIndex: 1000,
            }}
            onClick={onClose}
        >
            <div 
                style={{
                    backgroundColor: "#FFFFFF",
                    borderRadius: "8px",
                    boxShadow: "0 4px 16px rgba(0, 0, 0, 0.15)",
                    maxWidth: "500px",
                    width: "90%",
                    maxHeight: "90vh",
                    overflow: "auto",
                }}
                onClick={e => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "24px",
                    borderBottom: "1px solid #E0E0E0",
                }}>
                    <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 600 }}>Detail Presensi</h2>
                    <button 
                        onClick={onClose}
                        style={{
                            background: "none",
                            border: "none",
                            fontSize: "24px",
                            cursor: "pointer",
                            color: "#666",
                            padding: 0,
                            width: "32px",
                            height: "32px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                        }}
                    >
                        ×
                    </button>
                </div>

                {/* Body */}
                <div style={{
                    padding: "24px",
                    backgroundColor: "#F9F9F9",
                }}>
                    <div style={{
                        backgroundColor: "#FFFFFF",
                        borderRadius: "4px",
                        padding: "20px",
                        display: "grid",
                        gap: "16px",
                    }}>
                        {/* Tanggal */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "16px",
                            paddingBottom: "16px",
                            borderBottom: "1px solid #E0E0E0",
                        }}>
                            <div>
                                <div style={{ color: "#333", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Tanggal</div>
                                <div style={{ color: "#666", fontSize: "14px" }}>{formatDate(data.waktu_masuk)}</div>
                            </div>
                        </div>

                        {/* Jam Masuk */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "16px",
                            paddingBottom: "16px",
                            borderBottom: "1px solid #E0E0E0",
                        }}>
                            <div>
                                <div style={{ color: "#333", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Jam Masuk</div>
                                <div style={{ color: "#666", fontSize: "14px" }}>{formatTime(data.waktu_masuk)}</div>
                            </div>
                        </div>

                        {/* Jam Keluar */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "16px",
                            paddingBottom: "16px",
                            borderBottom: "1px solid #E0E0E0",
                        }}>
                            <div>
                                <div style={{ color: "#333", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Jam Keluar</div>
                                <div style={{ color: "#666", fontSize: "14px" }}>{formatTime(data.waktu_keluar)}</div>
                            </div>
                        </div>

                        {/* Jurnal divalidasi oleh */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "16px",
                            paddingBottom: "16px",
                            borderBottom: "1px solid #E0E0E0",
                        }}>
                            <div>
                                <div style={{ color: "#333", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Jurnal divalidasi oleh</div>
                                <div style={{ color: "#666", fontSize: "14px" }}>{validatorName || "-"}</div>
                            </div>
                        </div>

                        {/* Status */}
                        <div style={{
                            display: "grid",
                            gridTemplateColumns: "1fr 1fr",
                            gap: "16px",
                        }}>
                            <div>
                                <div style={{ color: "#333", fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>Status</div>
                                <div style={{
                                    display: "inline-block",
                                    backgroundColor: "#E8F5E9",
                                    color: "#2E7D32",
                                    padding: "4px 12px",
                                    borderRadius: "12px",
                                    fontSize: "12px",
                                    fontWeight: 500,
                                }}>
                                    ● Presensi Telah berhasil
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default DetailPresensiGuruModal;
