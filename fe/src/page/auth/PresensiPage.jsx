import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import { createPresensiKaryawan, getPresensiKaryawan } from "../../api/presensi-api.js";

const formatDate = (value) => {
    if (!value) return "-";

    return new Date(value).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
};

const isSameDay = (value, target = new Date()) => {
    if (!value) return false;

    const date = new Date(value);
    return date.toDateString() === target.toDateString();
};

const extractPresensiList = (payload) => {
    if (!payload) return [];
    if (Array.isArray(payload?.[0]?.data)) return payload[0].data;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.[0])) return payload[0];
    if (Array.isArray(payload)) return payload.filter((item) => item && typeof item === "object");
    return [];
};

const fetchUserPresensiHistory = async (currentUser) => {
    const response = await getPresensiKaryawan(1, 100, { nip_karyawan: currentUser.nip_karyawan });
    const rawList = extractPresensiList(response?.data);

    return rawList
        .filter((item) => item?.nip_karyawan === currentUser.nip_karyawan)
        .sort((left, right) =>
            new Date(right.tgl_penyerahan_karyawan) - new Date(left.tgl_penyerahan_karyawan)
        );
};

function PresensiPage() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [history, setHistory] = useState([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    const userJabatanNames = Array.isArray(user?.jabatan)
        ? user.jabatan.map((item) => item.deskripsi_jabatan)
        : [];
    const userMenuNames = Array.isArray(user?.menus) ? user.menus.map((item) => item.nama_menu) : [];
    const canAccessPresensiMenu = !userJabatanNames.includes("Super Admin");
    const isGuru = userJabatanNames.includes("Guru");
    const canReadPresensi = userMenuNames.includes("presensi_siswa_read");
    const canCreatePresensi = userMenuNames.includes("presensi_siswa_create");

    const hasSubmittedToday = useMemo(
        () => history.some((item) => isSameDay(item.tgl_penyerahan_karyawan)),
        [history]
    );

    useEffect(() => {
        if (!user) return;

        const run = async () => {
            if (!canReadPresensi) {
                setHistory([]);
                setIsLoadingHistory(false);
                return;
            }

            setIsLoadingHistory(true);
            setErrorMsg("");

            try {
                const userHistory = await fetchUserPresensiHistory(user);
                setHistory(userHistory);
            } catch (error) {
                setErrorMsg(error.message || "Gagal memuat riwayat presensi.");
            } finally {
                setIsLoadingHistory(false);
            }
        };

        run();
    }, [canReadPresensi, user]);

    const handleSubmitPresensi = async () => {
        if (!canCreatePresensi) {
            alert.error("Anda belum memiliki izin untuk mencatat presensi.");
            return;
        }

        setIsSubmitting(true);
        setErrorMsg("");

        try {
            await createPresensiKaryawan({ nip_karyawan: user.nip_karyawan });

            if (canReadPresensi) {
                const userHistory = await fetchUserPresensiHistory(user);
                setHistory(userHistory);
            }

            alert.success("Presensi hari ini berhasil dicatat.");
        } catch (error) {
            const message = error.message || "Gagal mencatat presensi.";
            setErrorMsg(message);
            alert.error(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;
    if (!canAccessPresensiMenu) return <Navigate to="/dashboard" replace />;
    if (isGuru) return <Navigate to="/presensi/guru" replace />;

    return (
        <div style={{ padding: "0" }}>
            <div style={{ marginBottom: "var(--space-4)" }}>
                <h2 style={{ marginBottom: "var(--space-1)" }}>Presensi Karyawan</h2>
                <p className="text-body-regular text-low-em" style={{ margin: 0 }}>
                    Catat kehadiran harian karyawan melalui tombol presensi, lalu lihat riwayat kehadiran di bawahnya.
                </p>
            </div>

            <div
                className="card"
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                    gap: "var(--space-3)",
                    alignItems: "center",
                    marginBottom: "var(--space-3)",
                }}
            >
                <div>
                    <div className="text-body-small text-low-em" style={{ marginBottom: "6px" }}>
                        Nama
                    </div>
                    <div style={{ fontWeight: 700, fontSize: "18px" }}>{user.nama_karyawan}</div>
                    <div className="text-body-small text-low-em">{user.nip_karyawan}</div>
                </div>

                <div>
                    <div className="text-body-small text-low-em" style={{ marginBottom: "6px" }}>
                        Status Hari Ini
                    </div>
                    <div
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "8px",
                            padding: "8px 12px",
                            borderRadius: "999px",
                            backgroundColor: hasSubmittedToday ? "#D1FAE5" : "#FEF3C7",
                            color: hasSubmittedToday ? "#059669" : "#B45309",
                            fontWeight: 700,
                        }}
                    >
                        {hasSubmittedToday ? "Sudah Presensi" : "Belum Presensi"}
                    </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-start" }}>
                    <button
                        type="button"
                        className="btn-primary"
                        disabled={isSubmitting || hasSubmittedToday || !canCreatePresensi}
                        onClick={handleSubmitPresensi}
                        style={
                            hasSubmittedToday
                                ? {
                                    backgroundColor: "#9CA3AF",
                                    borderColor: "#9CA3AF",
                                    color: "#FFFFFF",
                                    cursor: "not-allowed",
                                    boxShadow: "none",
                                }
                                : undefined
                        }
                    >
                        {isSubmitting
                            ? "Menyimpan..."
                            : !canCreatePresensi
                                ? "Tidak Ada Akses Catat"
                                : "Presensi"}
                    </button>
                </div>
            </div>

            {!canReadPresensi && !canCreatePresensi ? (
                <div
                    style={{
                        color: "#B45309",
                        padding: "12px 16px",
                        border: "1px solid #FCD34D",
                        backgroundColor: "#FEF3C7",
                        marginBottom: "var(--space-3)",
                        borderRadius: "var(--radius-small)",
                    }}
                >
                    Akun Anda dapat melihat menu presensi, tetapi belum memiliki izin untuk membaca atau mencatat presensi.
                </div>
            ) : canReadPresensi && !canCreatePresensi ? (
                <div
                    style={{
                        color: "#1D4ED8",
                        padding: "12px 16px",
                        border: "1px solid #BFDBFE",
                        backgroundColor: "#EFF6FF",
                        marginBottom: "var(--space-3)",
                        borderRadius: "var(--radius-small)",
                    }}
                >
                    Role Anda hanya memiliki akses melihat riwayat presensi. Tombol catat presensi dinonaktifkan karena backend hanya memberi izin `presensi_siswa_read`, bukan `presensi_siswa_create`.
                </div>
            ) : null}

            {errorMsg ? (
                <div
                    style={{
                        color: "var(--error)",
                        padding: "12px 16px",
                        border: "1px solid var(--error)",
                        backgroundColor: "#FCE8E8",
                        marginBottom: "var(--space-3)",
                        borderRadius: "var(--radius-small)",
                    }}
                >
                    {errorMsg}
                </div>
            ) : null}

            <div className="card" style={{ padding: 0, overflow: "hidden" }}>
                <div style={{ padding: "16px 20px", borderBottom: "1px solid #E5E7EB" }}>
                    <h3 style={{ margin: 0 }}>Riwayat Presensi</h3>
                </div>

                <div className="table-responsive" style={{ backgroundColor: "#FFFFFF" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                        <thead>
                            <tr style={{ backgroundColor: "var(--background-default)", borderBottom: "1px solid #E5E7EB" }}>
                                <th style={{ padding: "var(--space-2)", fontWeight: 600, color: "var(--text-low-emphasis)" }}>Tanggal</th>
                                <th style={{ padding: "var(--space-2)", fontWeight: 600, color: "var(--text-low-emphasis)" }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {!canReadPresensi ? (
                                <tr>
                                    <td colSpan="2" style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                        Riwayat presensi tidak tersedia untuk role Anda.
                                    </td>
                                </tr>
                            ) : isLoadingHistory ? (
                                <tr>
                                    <td colSpan="2" style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                        Memuat riwayat presensi...
                                    </td>
                                </tr>
                            ) : history.length === 0 ? (
                                <tr>
                                    <td colSpan="2" style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                        Belum ada riwayat presensi.
                                    </td>
                                </tr>
                            ) : (
                                history.map((item) => (
                                    <tr key={item.id_tr_jurnal_karyawan} style={{ borderBottom: "1px solid #E5E7EB" }}>
                                        <td style={{ padding: "var(--space-2)" }}>{formatDate(item.tgl_penyerahan_karyawan)}</td>
                                        <td style={{ padding: "var(--space-2)" }}>
                                            <span
                                                style={{
                                                    display: "inline-flex",
                                                    padding: "6px 10px",
                                                    borderRadius: "999px",
                                                    backgroundColor: "#D1FAE5",
                                                    color: "#059669",
                                                    fontWeight: 600,
                                                }}
                                            >
                                                {item.status_j_karyawan === "present" ? "Hadir" : item.status_j_karyawan}
                                            </span>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

export default PresensiPage;
