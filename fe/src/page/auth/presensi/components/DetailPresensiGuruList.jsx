import React, { useState, useEffect, useMemo, useCallback } from "react";
import ActionMenu from "../../../../components/ActionMenu.jsx";
import ValidationPresensiGuruModal from "./ValidationPresensiGuruModal.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

export default function DetailPresensiGuruList({ isOpen, onClose, nip, nama }) {
    const [presensiList, setPresensiList] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState(null);
    const [showValidationModal, setShowValidationModal] = useState(false);
    const [selectedPresensi, setSelectedPresensi] = useState(null);
    const [isExiting, setIsExiting] = useState(false);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const handleClose = useCallback(() => {
        setIsExiting(true);
        setTimeout(() => {
            onClose();
            setIsExiting(false);
        }, 250);
    }, [onClose]);

    const fetchDetailPresensi = useCallback(async (controller = new AbortController()) => {
        setIsLoading(true);
        setError(null);
        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/presensi-guru/by-nip/${nip}`, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
                signal: controller.signal,
            });
            const result = await res.json();
            if (!res.ok || !result.status) throw new Error(result.message || "Gagal memuat data");
            setPresensiList(result.data || []);
        } catch (err) {
            if (err.name === "AbortError") return;
            console.error("Error fetching presensi detail:", err);
            setError("Gagal memuat data presensi");
        } finally {
            setIsLoading(false);
        }
    }, [nip]);

    useEffect(() => {
        const handleEsc = (e) => {
            if (e.key === "Escape") handleClose();
        };
        window.addEventListener("keydown", handleEsc);
        return () => window.removeEventListener("keydown", handleEsc);
    }, [handleClose]);

    useEffect(() => {
        if (isOpen && nip) {
            const controller = new AbortController();
            fetchDetailPresensi(controller);
            return () => controller.abort();
        }
    }, [isOpen, nip, fetchDetailPresensi]);

    const formatDate = (dateTime) => {
        if (!dateTime) return "-";
        const date = new Date(dateTime);
        return date.toLocaleDateString("id-ID", {
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        });
    };

    const formatDateTime = (dateTime) => {
        if (!dateTime) return "-";
        const date = new Date(dateTime);
        return date.toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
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

    const handleSort = (key) => {
        setSortConfig((prev) => ({
            key,
            direction: prev.key === key && prev.direction === "asc" ? "desc" : "asc",
        }));
    };

    const getSortValue = (item, key) => {
        const valueMap = {
            waktu_masuk: item.waktu_masuk,
            waktu_keluar: item.waktu_keluar,
            status_presensi_guru: item.status_presensi_guru || item.status_presensi_karyawan,
        };
        return valueMap[key] ?? "";
    };

    const sortedPresensiList = useMemo(() => {
        if (!sortConfig.key) return presensiList;
        return [...presensiList].sort((a, b) => {
            let aValue = getSortValue(a, sortConfig.key);
            let bValue = getSortValue(b, sortConfig.key);
            if (aValue === null || aValue === undefined) aValue = "";
            if (bValue === null || bValue === undefined) bValue = "";
            if (typeof aValue === "string") aValue = aValue.toLowerCase();
            if (typeof bValue === "string") bValue = bValue.toLowerCase();
            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [presensiList, sortConfig]);

    const renderSortHeader = (key, label, style = {}) => {
        const isSorted = sortConfig.key === key;
        const icon = isSorted ? (sortConfig.direction === "asc" ? "▲" : "▼") : "↕";
        return (
            <th style={style}>
                <button
                    type="button"
                    className="adminlte-sort-header"
                    onClick={() => handleSort(key)}
                    style={{ width: "100%" }}
                    aria-label={`Urutkan berdasarkan ${label}`}
                >
                    <span>{label}</span>
                    <span className="adminlte-sort-icon" aria-hidden="true">{icon}</span>
                </button>
            </th>
        );
    };

    const renderStatusBadge = (status) => {
        const style = getStatusBadgeStyle(status);
        return (
            <span
                style={{
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "4px 10px",
                    backgroundColor: style.backgroundColor,
                    color: style.color,
                    borderRadius: "8px",
                    fontSize: "12px",
                    fontWeight: 700,
                    lineHeight: "16px"
                }}
            >
                {status}
            </span>
        );
    };

    if (!isOpen) return null;

    return (
        <>
            {/* Modal Backdrop */}
            <div className="modal-backdrop-global" onClick={handleClose} />

            {/* Modal Content */}
            <div className="modal-content-container-global" onClick={handleClose}>
                <div
                    className="card"
                    onClick={(e) => e.stopPropagation()}
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="detail-presensi-title"
                    style={{
                        width: "100%",
                        maxWidth: "900px",
                        maxHeight: "85vh",
                        borderRadius: "12px",
                        display: "flex",
                        flexDirection: "column",
                        padding: 0,
                        margin: 0,
                        boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
                        animation: isExiting ? "fadeOut 0.25s ease-in forwards" : "fadeIn 0.25s ease-out",
                        position: "relative",
                        overflow: "hidden"
                    }}
                >
                    {/* Modal Header */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "20px 24px", borderBottom: "1px solid #F1F5F9", backgroundColor: "#FFFFFF", position: "sticky", top: 0, zIndex: 2 }}>
                        <div style={{ overflow: "hidden" }}>
                            <h4 id="detail-presensi-title" style={{ color: "var(--brand-primary-500)", margin: 0, fontSize: "18px", fontWeight: 700 }}>Detail Presensi</h4>
                            <p className="text-body-small text-low-em" style={{ margin: "4px 0 0 0", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {nama || "-"} • {nip || "-"}
                            </p>
                        </div>
                        <button
                            onClick={handleClose}
                            aria-label="Tutup"
                            style={{
                                background: "#F3F4F6",
                                border: "none",
                                width: "32px",
                                height: "32px",
                                borderRadius: "50%",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                cursor: "pointer",
                                color: "#6B7280",
                                flexShrink: 0,
                                padding: 0,
                                lineHeight: 0,
                                fontSize: "22px",
                                transition: "all 0.2s"
                            }}
                            onMouseEnter={(e) => e.target.style.backgroundColor = "#E5E7EB"}
                            onMouseLeave={(e) => e.target.style.backgroundColor = "#F3F4F6"}
                        >
                            &times;
                        </button>
                    </div>

                    {/* Modal Body */}
                    <div style={{ flex: 1, overflowY: "auto", padding: "24px" }}>
                        {isLoading ? (
                            <p style={{ textAlign: "center", color: "var(--text-low-emphasis)" }}>Memuat data...</p>
                        ) : error ? (
                            <p style={{ textAlign: "center", color: "var(--error)" }}>{error}</p>
                        ) : presensiList.length === 0 ? (
                            <p style={{ textAlign: "center", color: "var(--text-low-emphasis)" }}>Tidak ada data presensi untuk guru ini.</p>
                        ) : (
                            <div className="table-responsive">
                                <table className="adminlte-table table-striped-even">
                                    <thead>
                                        <tr>
                                            {renderSortHeader("waktu_masuk", "Tanggal")}
                                            <th style={{ textAlign: "center", width: "100px" }}>Jam Masuk</th>
                                            <th style={{ textAlign: "center", width: "100px" }}>Jam Keluar</th>
                                            {renderSortHeader("status_presensi_guru", "Status", { textAlign: "center", width: "100px" })}
                                            <th style={{ textAlign: "center", width: "80px" }}>Aksi</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {sortedPresensiList.map(item => (
                                            <tr key={item.id_presensi_guru ?? item.id_presensi_karyawan ?? `${item.nip_karyawan}-${item.waktu_masuk}`}>
                                                <td>{formatDate(item.waktu_masuk)}</td>
                                                <td style={{ textAlign: "center" }}>{formatDateTime(item.waktu_masuk)}</td>
                                                <td style={{ textAlign: "center" }}>{formatDateTime(item.waktu_keluar)}</td>
                                                <td style={{ textAlign: "center" }}>{renderStatusBadge(item.status_presensi_guru || item.status_presensi_karyawan)}</td>
                                                <td style={{ textAlign: "center" }}>
                                                    {(item.status_presensi_guru || item.status_presensi_karyawan) === "Menunggu" && (
                                                        <ActionMenu actions={[{ label: "Validasi/Tolak", onClick: () => { setSelectedPresensi(item); setShowValidationModal(true); }, color: "var(--brand-primary-500)" }]} />
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    {/* Modal Footer */}
                    <div style={{ display: "flex", justifyContent: "flex-start", gap: "12px", padding: "16px 24px", borderTop: "1px solid #F1F5F9", backgroundColor: "#FFFFFF" }}>
                        <button
                            onClick={handleClose}
                            style={{
                                padding: "10px 24px",
                                backgroundColor: "#FFFFFF",
                                border: "1px solid #E0E0E0",
                                borderRadius: "6px",
                                cursor: "pointer",
                                fontSize: "14px",
                                fontWeight: 500,
                                color: "var(--text-medium-emphasis)"
                            }}
                            onMouseEnter={(e) => { e.target.style.backgroundColor = "#F5F5F5"; }}
                            onMouseLeave={(e) => { e.target.style.backgroundColor = "#FFFFFF"; }}
                        >
                            Tutup
                        </button>
                    </div>
                </div>
            </div>

            {showValidationModal && selectedPresensi && (
                <ValidationPresensiGuruModal
                    isOpen={showValidationModal}
                    onClose={() => {
                        setShowValidationModal(false);
                        setSelectedPresensi(null);
                    }}
                    presensiData={selectedPresensi}
                    onSuccess={() => {
                        setShowValidationModal(false);
                        setSelectedPresensi(null);
                        fetchDetailPresensi();
                    }}
                />
            )}
        </>
    );
}
