import React, { useState, useEffect } from "react";
import { useAlert } from "../../../../hooks/useAlert.js";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

export default function FormPresensiManualGuru({ isOpen, onClose, onSuccess }) {
    const alert = useAlert();
    const [formData, setFormData] = useState({
        nip_karyawan: "",
        tgl_masuk: "",
        jam_masuk: "",
        jam_keluar: "",
    });
    const [guruList, setGuruList] = useState([]);
    const [isLoadingGuru, setIsLoadingGuru] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState("");

    // Fetch guru list when modal opens
    useEffect(() => {
        if (isOpen) {
            fetchGuruList();
        }
    }, [isOpen]);

    const fetchGuruList = async () => {
        try {
            setIsLoadingGuru(true);
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/presensi-guru/daftar`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                }
            });
            console.log("Guru list response status:", res.status);
            const result = await res.json();
            console.log("Guru list response:", result);
            if (result.status && result.data) {
                setGuruList(result.data);
                console.log("Guru list set:", result.data);
            }
        } catch (err) {
            console.error("Failed to fetch guru list:", err);
        } finally {
            setIsLoadingGuru(false);
        }
    };

    if (!isOpen) return null;

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
        setError("");
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        // Validation
        if (!formData.nip_karyawan) {
            setError("Pilih Guru terlebih dahulu");
            return;
        }
        if (!formData.tgl_masuk) {
            setError("Tanggal Masuk harus diisi");
            return;
        }
        if (!formData.jam_masuk) {
            setError("Jam Masuk harus diisi");
            return;
        }
        if (!formData.jam_keluar) {
            setError("Jam Keluar harus diisi");
            return;
        }

        const confirmed = await alert.confirm({
            title: "Simpan Presensi",
            message: "Apakah Anda yakin ingin menyimpan presensi ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary"
        });

        if (!confirmed) return;

        try {
            setIsSubmitting(true);
            const token = localStorage.getItem("token");
            
            const body = {
                nip_karyawan: formData.nip_karyawan,
                tgl_masuk: formData.tgl_masuk,
                jam_masuk: formData.jam_masuk,
                jam_keluar: formData.jam_keluar,
            };
            
            console.log("Guru form submission - sending body:", body);
            
            const res = await fetch(`${API_URL}/presensi-guru/create`, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${token}`,
                    "Content-Type": "application/json",
                    Accept: "application/json"
                },
                body: JSON.stringify(body)
            });

            console.log("Guru form submission response status:", res.status);
            const result = await res.json();
            console.log("Guru form submission response:", result);
            
            if (!res.ok || !result.status) {
                const errorMsg = result.message || "Gagal menambahkan presensi";
                console.error("Guru form submission error:", errorMsg, result.errors);
                throw new Error(errorMsg);
            }

            onSuccess();
        } catch (err) {
            setError(err.message || "Gagal menambahkan presensi");
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleReset = () => {
        setFormData({
            nip_karyawan: "",
            tgl_masuk: "",
            jam_masuk: "",
            jam_keluar: "",
        });
        setError("");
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
                        <h2 style={{ margin: 0, fontSize: "18px", fontWeight: 700 }}>Catat Presensi</h2>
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

                        <form onSubmit={handleSubmit}>
                            {/* Pilih Guru */}
                            <div style={{ marginBottom: "var(--space-4)" }}>
                                <label
                                    style={{
                                        display: "block",
                                        marginBottom: "8px",
                                        fontWeight: 600,
                                        color: "var(--text-primary)"
                                    }}
                                >
                                    Pilih Guru <span style={{ color: "#D32F2F" }}>*</span>
                                </label>
                                <select
                                    name="nip_karyawan"
                                    value={formData.nip_karyawan}
                                    onChange={handleChange}
                                    disabled={isLoadingGuru}
                                    style={{
                                        width: "100%",
                                        padding: "12px",
                                        borderRadius: "6px",
                                        border: "1px solid #E0E0E0",
                                        fontSize: "14px",
                                        fontFamily: "inherit",
                                        boxSizing: "border-box",
                                        cursor: isLoadingGuru ? "not-allowed" : "pointer"
                                    }}
                                >
                                    <option value="">-- Pilih Guru --</option>
                                    {guruList.map((guru) => (
                                        <option key={guru.nip_karyawan} value={guru.nip_karyawan}>
                                            {guru.nip_karyawan} - {guru.nama_karyawan}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            {/* Tanggal Masuk */}
                            <div style={{ marginBottom: "var(--space-4)" }}>
                                <label
                                    style={{
                                        display: "block",
                                        marginBottom: "8px",
                                        fontWeight: 600,
                                        color: "var(--text-primary)"
                                    }}
                                >
                                    Tanggal Masuk <span style={{ color: "#D32F2F" }}>*</span>
                                </label>
                                <input
                                    type="date"
                                    name="tgl_masuk"
                                    value={formData.tgl_masuk}
                                    onChange={handleChange}
                                    style={{
                                        width: "100%",
                                        padding: "12px",
                                        borderRadius: "6px",
                                        border: "1px solid #E0E0E0",
                                        fontSize: "14px",
                                        fontFamily: "inherit",
                                        boxSizing: "border-box"
                                    }}
                                />
                            </div>

                            {/* Jam Masuk */}
                            <div style={{ marginBottom: "var(--space-4)" }}>
                                <label
                                    style={{
                                        display: "block",
                                        marginBottom: "8px",
                                        fontWeight: 600,
                                        color: "var(--text-primary)"
                                    }}
                                >
                                    Jam Masuk <span style={{ color: "#D32F2F" }}>*</span>
                                </label>
                                <input
                                    type="time"
                                    name="jam_masuk"
                                    value={formData.jam_masuk}
                                    onChange={handleChange}
                                    style={{
                                        width: "100%",
                                        padding: "12px",
                                        borderRadius: "6px",
                                        border: "1px solid #E0E0E0",
                                        fontSize: "14px",
                                        fontFamily: "inherit",
                                        boxSizing: "border-box"
                                    }}
                                />
                            </div>

                            {/* Jam Keluar */}
                            <div style={{ marginBottom: "var(--space-4)" }}>
                                <label
                                    style={{
                                        display: "block",
                                        marginBottom: "8px",
                                        fontWeight: 600,
                                        color: "var(--text-primary)"
                                    }}
                                >
                                    Jam Keluar <span style={{ color: "#D32F2F" }}>*</span>
                                </label>
                                <input
                                    type="time"
                                    name="jam_keluar"
                                    value={formData.jam_keluar}
                                    onChange={handleChange}
                                    style={{
                                        width: "100%",
                                        padding: "12px",
                                        borderRadius: "6px",
                                        border: "1px solid #E0E0E0",
                                        fontSize: "14px",
                                        fontFamily: "inherit",
                                        boxSizing: "border-box"
                                    }}
                                />
                            </div>

                            {/* Buttons */}
                            <div style={{ display: "flex", gap: "var(--space-2)", marginTop: "var(--space-4)" }}>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    style={{
                                        flex: 1,
                                        padding: "12px 24px",
                                        backgroundColor: isSubmitting ? "#CCCCCC" : "var(--brand-primary-500)",
                                        color: "#FFFFFF",
                                        border: "none",
                                        borderRadius: "6px",
                                        cursor: isSubmitting ? "not-allowed" : "pointer",
                                        fontSize: "14px",
                                        fontWeight: 600
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isSubmitting) e.target.style.backgroundColor = "var(--brand-primary-600)";
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isSubmitting) e.target.style.backgroundColor = "var(--brand-primary-500)";
                                    }}
                                >
                                    {isSubmitting ? "Menyimpan..." : "Simpan Presensi"}
                                </button>
                                <button
                                    type="button"
                                    onClick={handleReset}
                                    disabled={isSubmitting}
                                    style={{
                                        padding: "12px 24px",
                                        backgroundColor: "#FFFFFF",
                                        color: "var(--text-medium-emphasis)",
                                        border: "1px solid #E0E0E0",
                                        borderRadius: "6px",
                                        cursor: isSubmitting ? "not-allowed" : "pointer",
                                        fontSize: "14px",
                                        fontWeight: 600,
                                        opacity: isSubmitting ? 0.6 : 1
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isSubmitting) e.target.style.backgroundColor = "#F5F5F5";
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isSubmitting) e.target.style.backgroundColor = "#FFFFFF";
                                    }}
                                >
                                    Batal
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        </>
    );
}
