import { useEffect, useMemo, useState } from "react";
import { Navigate, useNavigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { getPresensiGuru } from "../../api/presensi-api.js";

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

const extractPresensiGuruList = (payload) => {
    if (!payload) return [];
    if (Array.isArray(payload?.[0]?.data)) return payload[0].data;
    if (Array.isArray(payload?.data)) return payload.data;
    if (Array.isArray(payload?.[0])) return payload[0];
    if (Array.isArray(payload)) return payload.filter((item) => item && typeof item === "object");
    return [];
};

const getDateKey = (value) => {
    if (!value) return "";

    if (typeof value === "string") {
        return value.slice(0, 10);
    }

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "";

    return date.toISOString().slice(0, 10);
};

const dedupeHistoryByDay = (items = []) => {
    const firstJournalByDay = new Map();

    items.forEach((item) => {
        const dateKey = getDateKey(item?.tgl_penyerahan);
        if (!dateKey) return;

        const existing = firstJournalByDay.get(dateKey);
        if (!existing || item.id_jurnal_mengajar < existing.id_jurnal_mengajar) {
            firstJournalByDay.set(dateKey, item);
        }
    });

    return Array.from(firstJournalByDay.values()).sort((left, right) => {
        const dateDiff = new Date(right.tgl_penyerahan) - new Date(left.tgl_penyerahan);
        if (dateDiff !== 0) return dateDiff;

        return left.id_jurnal_mengajar - right.id_jurnal_mengajar;
    });
};

const fetchUserPresensiGuruHistory = async (currentUser) => {
    const response = await getPresensiGuru(1, 100, { nip_karyawan: currentUser.nip_karyawan });
    const rawList = extractPresensiGuruList(response?.data);

    return dedupeHistoryByDay(
        rawList.filter((item) => item?.nip_karyawan === currentUser.nip_karyawan)
    );
};

function PresensiGuruPage() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();

    const [history, setHistory] = useState([]);
    const [isLoadingHistory, setIsLoadingHistory] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");

    const userJabatanNames = Array.isArray(user?.jabatan)
        ? user.jabatan.map((item) => item.deskripsi_jabatan)
        : [];
    const userMenuNames = Array.isArray(user?.menus) ? user.menus.map((item) => item.nama_menu) : [];

    const isSuperAdmin = userJabatanNames.includes("Super Admin");
    const isGuru = userJabatanNames.includes("Guru");
    const canReadPresensi = userMenuNames.includes("presensi_siswa_read");

    const hasSubmittedToday = useMemo(
        () => history.some((item) => isSameDay(item.tgl_penyerahan)),
        [history]
    );

    useEffect(() => {
        if (!user || !isGuru || !canReadPresensi) {
            setHistory([]);
            setIsLoadingHistory(false);
            return;
        }

        const run = async () => {
            setIsLoadingHistory(true);
            setErrorMsg("");

            try {
                const userHistory = await fetchUserPresensiGuruHistory(user);
                setHistory(userHistory);
            } catch (error) {
                setErrorMsg(error.message || "Gagal memuat presensi guru.");
            } finally {
                setIsLoadingHistory(false);
            }
        };

        run();
    }, [canReadPresensi, isGuru, user]);

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;
    if (isSuperAdmin) return <Navigate to="/dashboard" replace />;
    if (!isGuru) return <Navigate to="/presensi/karyawan" replace />;

    return (
        <div style={{ padding: "0" }}>
            <div style={{ marginBottom: "var(--space-4)" }}>
                <h2 style={{ marginBottom: "var(--space-1)" }}>Presensi Guru</h2>
                <p className="text-body-regular text-low-em" style={{ margin: 0 }}>
                    Kehadiran guru otomatis dihitung hadir jika Anda mengisi jurnal mengajar pada hari yang sama.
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
                        {hasSubmittedToday ? "Hadir dari Jurnal Mengajar" : "Belum Ada Jurnal Hari Ini"}
                    </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-start" }}>
                    <button
                        type="button"
                        className="btn-primary"
                        onClick={() => navigate("/sdm/jurnal-guru")}
                    >
                        Buka Jurnal Mengajar
                    </button>
                </div>
            </div>

            {!canReadPresensi ? (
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
                    Role Anda belum memiliki izin untuk membaca presensi guru.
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
                    <h3 style={{ margin: 0 }}>Riwayat Presensi Guru</h3>
                </div>

                <div className="table-responsive" style={{ backgroundColor: "#FFFFFF" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left" }}>
                        <thead>
                            <tr style={{ backgroundColor: "var(--background-default)", borderBottom: "1px solid #E5E7EB" }}>
                                <th style={{ padding: "var(--space-2)", fontWeight: 600, color: "var(--text-low-emphasis)" }}>Tanggal</th>
                                <th style={{ padding: "var(--space-2)", fontWeight: 600, color: "var(--text-low-emphasis)" }}>Ketugasan</th>
                                <th style={{ padding: "var(--space-2)", fontWeight: 600, color: "var(--text-low-emphasis)" }}>Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {!canReadPresensi ? (
                                <tr>
                                    <td colSpan="3" style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                        Riwayat presensi guru tidak tersedia untuk role Anda.
                                    </td>
                                </tr>
                            ) : isLoadingHistory ? (
                                <tr>
                                    <td colSpan="3" style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                        Memuat riwayat presensi guru...
                                    </td>
                                </tr>
                            ) : history.length === 0 ? (
                                <tr>
                                    <td colSpan="3" style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                        Belum ada jurnal mengajar yang tercatat sebagai presensi.
                                    </td>
                                </tr>
                            ) : (
                                history.map((item) => (
                                    <tr key={item.id_jurnal_mengajar} style={{ borderBottom: "1px solid #E5E7EB" }}>
                                        <td style={{ padding: "var(--space-2)" }}>{formatDate(item.tgl_penyerahan)}</td>
                                        <td style={{ padding: "var(--space-2)" }}>{item.ketugasan_guru || "Jurnal Mengajar"}</td>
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
                                                Hadir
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

export default PresensiGuruPage;
