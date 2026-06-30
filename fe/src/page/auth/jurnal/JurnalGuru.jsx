import { useState, useEffect } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { exportJurnalGuruPdf } from "../../../api/export-api.js";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Pagination from "../../../components/Pagination.jsx";
import { Navigate, useNavigate } from "react-router";
import { useAlert } from "../../../hooks/useAlert.js";
import JurnalGuruFormModal from "./components/JurnalGuruFormModal.jsx";
import JurnalGuruDetailModal from "./components/JurnalGuruDetailModal.jsx";
import { ChevronDown } from "lucide-react";

// Reusable Primitive UI Components
import Button from "../../../components/ui/Button.jsx";
import { Card, CardHeader, CardTitle, CardBody, CardFooter } from "../../../components/ui/Card.jsx";
import Select from "../../../components/ui/Select.jsx";
import SearchBar from "../../../components/ui/SearchBar.jsx";
import Badge from "../../../components/ui/Badge.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function JurnalGuru() {
    const { user, loading } = useAuth();
    const alert = useAlert();
    const navigate = useNavigate();

    const [jurnalList, setJurnalList] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [meta, setMeta] = useState(null);

    // Modals
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedData, setSelectedData] = useState(null);

    // Accordion
    const [expandedEntries, setExpandedEntries] = useState({});

    // Export
    const [isExporting, setIsExporting] = useState(false);

    // Permission helpers
    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some(m => m.nama_menu === menuName);
    };

    const canCreate = hasAccess("jurnal_guru_create");
    const canUpdate = hasAccess("jurnal_guru_update");
    const canDelete = hasAccess("jurnal_guru_delete");
    const canExport = hasAccess("export_jurnal_guru");

    useEffect(() => {
        if (user) fetchData();
    }, [user, page, perPage]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("token");
            const url = new URL(`${API_URL}/jurnal-guru`);
            url.searchParams.append("page", page);
            url.searchParams.append("per_page", perPage);
            if (filterInput) url.searchParams.append("filter", filterInput);

            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            });
            const result = await res.json();

            if (!res.ok || !result.status) throw new Error(result.message || "Gagal mengambil data.");

            const payload = result.data;
            setJurnalList(payload.items || []);
            setMeta(payload.pagination || null);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        fetchData();
    };

    const handleDelete = async (item) => {
        const confirmed = await alert.confirm({
            title: "Hapus Jurnal",
            message: `Apakah Anda yakin ingin menghapus jurnal minggu ke-${item.minggu_ke || '?'}? Tindakan ini tidak dapat dibatalkan.`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/jurnal-guru/${item.id_jurnal_mengajar}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            });
            const data = await res.json();
            if (!res.ok || !data.status) throw new Error(data.message || "Gagal menghapus.");

            alert.success("Jurnal berhasil dihapus.");
            fetchData();
        } catch (err) {
            alert.error(err.message);
        }
    };

    const handleExportPdf = async (id) => {
        setIsExporting(true);
        try {
            await exportJurnalGuruPdf(id);
            alert.success("PDF berhasil diunduh.");
        } catch (err) {
            alert.error(err.message || "Gagal mengunduh PDF.");
        } finally {
            setIsExporting(false);
        }
    };

    const openEdit = (item) => { setSelectedData(item); setIsFormOpen(true); };
    const openDetail = (item) => { setSelectedData(item); setIsDetailOpen(true); };

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    };

    const toggleExpanded = (key) => {
        setExpandedEntries((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const getStatusStyle = (status) => {
        const map = {
            "Menunggu":              { bg: "#FEF3C7", color: "#D97706" },
            "Sudah Divalidasi":      { bg: "#E8F5E9", color: "var(--success)" },
            "Sudah Ditandatangani":  { bg: "#E3F2FD", color: "#1565C0" },
            "Ditolak":               { bg: "#FCE8E8", color: "var(--error)" },
        };
        return map[status] || { bg: "#F3F4F6", color: "#666" };
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <div style={{ padding: "0" }}>
            <Card>
                <CardHeader>
                    <CardTitle>Jurnal Mengajar Guru</CardTitle>
                    <SearchBar
                        placeholder="Cari jurnal..."
                        value={filterInput}
                        onChange={(e) => setFilterInput(e.target.value)}
                        onSubmit={handleSearch}
                    />
                </CardHeader>

                <div className="adminlte-toolbar">
                    <div className="adminlte-toolbar-actions">
                        {canCreate && (
                            <Button onClick={() => navigate("/sdm/jurnal-guru/create")} variant="primary">
                                Tambah Jurnal
                            </Button>
                        )}
                    </div>
                    <div className="adminlte-toolbar-filters">
                        <Select
                            label="Page Size"
                            value={perPage}
                            onChange={(e) => { setPerPage(Number(e.target.value)); setPage(1); }}
                        >
                            <option value="5">5</option>
                            <option value="10">10</option>
                            <option value="25">25</option>
                            <option value="50">50</option>
                        </Select>
                    </div>
                </div>

                <CardBody>
                    {isLoading ? (
                        <p className="text-body-regular text-low-em">Memuat data...</p>
                    ) : (
                        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                            {jurnalList.length === 0 ? (
                                <div style={{ backgroundColor: "#FFFFFF", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0", padding: "var(--space-3)", textAlign: "center", color: "var(--text-low-emphasis)" }}>
                                    Tidak ada data jurnal.
                                </div>
                            ) : (
                                jurnalList.map((jurnal, jIdx) => {
                                    const statusStyle = getStatusStyle(jurnal.status_jurnal_mengajar);
                                    const status = jurnal.status_jurnal_mengajar || "Menunggu";
                                    const details = jurnal.detail_jurnal || [];

                                    let actions = [
                                        { label: "Detail", onClick: () => openDetail(jurnal), color: "var(--brand-primary-500)" },
                                    ];

                                    // Owner can edit/delete if status is Menunggu or Ditolak
                                    if (canUpdate && ["Menunggu", "Ditolak"].includes(status)) {
                                        actions.push({ label: "Ubah", onClick: () => openEdit(jurnal), color: "var(--brand-secondary-500)" });
                                    }
                                    if (canDelete && ["Menunggu", "Ditolak"].includes(status)) {
                                        actions.push({ label: "Hapus", onClick: () => handleDelete(jurnal), color: "var(--error)" });
                                    }

                                    // Export
                                    if (canExport) {
                                        actions.push({ label: "Cetak PDF", onClick: () => handleExportPdf(jurnal.id_jurnal_mengajar), color: "var(--brand-primary-500)" });
                                    }

                                    return (
                                        <div key={jurnal.id_jurnal_mengajar} style={{ backgroundColor: "#FFFFFF", borderRadius: "var(--radius-medium)", border: "1px solid #E0E0E0", overflow: "hidden", boxShadow: "var(--elevation-1)" }}>
                                            {/* Jurnal Header */}
                                            <div style={{ padding: "var(--space-3)", borderBottom: "1px solid #E0E0E0", backgroundColor: "#FAFAFA" }}>
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                                                    <div style={{ flex: 1 }}>
                                                        <h3 style={{ margin: "0 0 var(--space-1) 0", color: "var(--brand-primary-600)", fontSize: "16px" }}>
                                                            Detail Jurnal Harian <span style={{ fontSize: "13px", color: "var(--text-low-emphasis)", fontWeight: 400 }}>({details.length} entri)</span>
                                                        </h3>
                                                        <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center", fontSize: "13px", color: "var(--text-low-emphasis)", flexWrap: "wrap" }}>
                                                            <span><strong>Ketugasan:</strong> {jurnal.ketugasan_guru || "-"}</span>
                                                            <span>•</span>
                                                            <span><strong>Minggu:</strong> {jurnal.minggu_ke || "-"}</span>
                                                            <span>•</span>
                                                            <span><strong>Tgl:</strong> {formatDate(jurnal.tgl_penyerahan)}</span>
                                                            <span>•</span>
                                                            <Badge variant={
                                                                status === "Menunggu" ? "warning" :
                                                                status === "Sudah Divalidasi" ? "success" :
                                                                status === "Sudah Ditandatangani" ? "info" :
                                                                status === "Ditolak" ? "danger" : "secondary"
                                                            }>
                                                                {status}
                                                            </Badge>
                                                        </div>
                                                    </div>
                                                    <div style={{ marginLeft: "var(--space-2)", flexShrink: 0 }}>
                                                        <ActionMenu actions={actions} />
                                                    </div>
                                                </div>
                                            </div>

                                            {/* Entries */}
                                            {details.length === 0 ? (
                                                <div style={{ padding: "var(--space-3)", textAlign: "center", color: "var(--text-low-emphasis)", borderTop: "1px solid #E0E0E0" }}>
                                                    Tidak ada entri jurnal.
                                                </div>
                                            ) : (
                                                <div style={{ padding: "var(--space-3)" }}>
                                                    {details.map((entry, eIdx) => {
                                                        const entryKey = `${jurnal.id_jurnal_mengajar}_${eIdx}`;
                                                        const isExpanded = expandedEntries[entryKey];
                                                        const entryDesc = entry.dt_kegiatan_guru || "Entri Baru...";

                                                        return (
                                                            <div
                                                                key={eIdx}
                                                                style={{
                                                                    border: "1px solid #E0E0E0",
                                                                    borderRadius: "var(--radius-medium)",
                                                                    marginBottom: eIdx === details.length - 1 ? 0 : "var(--space-2)",
                                                                    backgroundColor: "#FAFAFA",
                                                                    transition: "border-color 0.2s, background-color 0.2s",
                                                                    overflow: "hidden",
                                                                }}
                                                            >
                                                                {/* Accordion Header */}
                                                                <div
                                                                    onClick={() => toggleExpanded(entryKey)}
                                                                    style={{
                                                                        padding: "var(--space-3)",
                                                                        display: "flex",
                                                                        justifyContent: "space-between",
                                                                        alignItems: "center",
                                                                        cursor: "pointer",
                                                                        backgroundColor: isExpanded ? "rgba(21, 101, 192, 0.05)" : "#FFFFFF",
                                                                        borderBottom: isExpanded ? "1px solid #E0E0E0" : "none",
                                                                        transition: "background-color 0.2s",
                                                                    }}
                                                                >
                                                                    <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", flex: 1, overflow: "hidden" }}>
                                                                        <span style={{
                                                                            width: "24px",
                                                                            height: "24px",
                                                                            borderRadius: "50%",
                                                                            backgroundColor: "var(--brand-primary-500)",
                                                                            color: "white",
                                                                            display: "flex",
                                                                            alignItems: "center",
                                                                            justifyContent: "center",
                                                                            fontSize: "12px",
                                                                            fontWeight: 600,
                                                                            flexShrink: 0
                                                                        }}>
                                                                            {eIdx + 1}
                                                                        </span>
                                                                        <span className="text-body-regular" style={{ fontWeight: 600, color: "var(--text-high-emphasis)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                                                            {entryDesc}
                                                                        </span>
                                                                    </div>
                                                                    <ChevronDown
                                                                        style={{
                                                                            width: "18px",
                                                                            height: "18px",
                                                                            color: "var(--text-low-emphasis)",
                                                                            transition: "transform 0.2s",
                                                                            transform: isExpanded ? "rotate(180deg)" : "rotate(0deg)",
                                                                            flexShrink: 0,
                                                                            marginLeft: "var(--space-2)",
                                                                        }}
                                                                    />
                                                                </div>

                                                                {/* Entry Content */}
                                                                {isExpanded && (
                                                                    <div style={{ padding: "var(--space-3)", borderTop: "1px solid #E0E0E0", backgroundColor: "#FFFFFF" }}>
                                                                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Tanggal</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_tgl_jurnal_guru ? new Date(entry.dt_tgl_jurnal_guru).toLocaleDateString("id-ID") : "-"}</div>
                                                                            </div>
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Waktu Mulai</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_waktu_mulai || "-"}</div>
                                                                            </div>
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Waktu Selesai</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_waktu_selesai || "-"}</div>
                                                                            </div>
                                                                        </div>

                                                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Kegiatan</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_kegiatan_guru || "-"}</div>
                                                                            </div>
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Indikator</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_indikator_guru || "-"}</div>
                                                                            </div>
                                                                        </div>

                                                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Target</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_target_guru || "-"}</div>
                                                                            </div>
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Kendala</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_kendala_guru || "-"}</div>
                                                                            </div>
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Solusi</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_solusi_guru || "-"}</div>
                                                                            </div>
                                                                        </div>

                                                                        {entry.dt_ket_guru && (
                                                                            <div>
                                                                                <label style={{ fontSize: "12px", fontWeight: 500, color: "var(--text-low-emphasis)", display: "block", marginBottom: "4px" }}>Keterangan</label>
                                                                                <div style={{ fontSize: "13px" }}>{entry.dt_ket_guru}</div>
                                                                            </div>
                                                                        )}
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    )}
                </CardBody>

                <CardFooter className="adminlte-card-footer">
                    <div className="adminlte-pagination-info">
                        {meta ? (
                            <span>Halaman {meta.currentPage} dari {meta.lastPage} (Total: {meta.total} data)</span>
                        ) : (
                            <span>Halaman {page}</span>
                        )}
                    </div>
                    <Pagination
                        currentPage={meta ? meta.currentPage : page}
                        totalPages={meta ? meta.lastPage : 1}
                        onPageChange={(p) => setPage(p)}
                    />
                </CardFooter>
            </Card>

            {/* Edit Modal */}
            {isFormOpen && (
                <JurnalGuruFormModal
                    editData={selectedData}
                    onClose={() => setIsFormOpen(false)}
                    onSuccess={() => { setIsFormOpen(false); fetchData(); }}
                />
            )}

            {/* Detail Modal */}
            {isDetailOpen && (
                <JurnalGuruDetailModal
                    data={selectedData}
                    onClose={() => setIsDetailOpen(false)}
                />
            )}
        </div>
    );
}

export default JurnalGuru;
