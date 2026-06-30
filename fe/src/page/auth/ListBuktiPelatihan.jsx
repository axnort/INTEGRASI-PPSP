import { useCallback, useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import ManageBuktiPelatihan from "./ManageBuktiPelatihan.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import { useSearchParams } from "react-router";
import DocumentViewer from "../../components/DocumentViewer.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Badge from "../../components/ui/Badge.jsx";


const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function DetailRow({ label, children, fullWidth = false }) {
    if (fullWidth) {
        return (
            <div style={{ display: "grid", gap: "12px" }}>
                <div style={{ color: "#475569", fontSize: "16px", lineHeight: 1.6 }}>{label}</div>
                <div style={{ color: "var(--text-high-emphasis)", fontSize: "16px", fontWeight: 700, lineHeight: 1.6 }}>
                    {children}
                </div>
            </div>
        );
    }

    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "220px minmax(0, 1fr)",
                gap: "16px 24px",
                alignItems: "start",
            }}
        >
            <div style={{ color: "#475569", fontSize: "16px", lineHeight: 1.6 }}>{label}</div>
            <div style={{ color: "var(--text-high-emphasis)", fontSize: "16px", fontWeight: 700, lineHeight: 1.6 }}>
                {children}
            </div>
        </div>
    );
}

function getStatusCardCopy(status) {
    switch (status) {
        case "Divalidasi":
            return {
                title: "Status Pengajuan",
                description: "Bukti pelatihan atau prestasi ini sudah divalidasi dan tidak dapat diubah atau dihapus.",
                border: "1px solid #A7E0B3",
            };
        case "Ditolak":
            return {
                title: "Status Pengajuan",
                description: "Bukti yang sudah ditolak tidak dapat diubah atau dihapus. Silakan unggah pengajuan baru jika diperlukan.",
                border: "1px solid #F3B5B5",
            };
        case "Menunggu":
        default:
            return {
                title: "Status Pengajuan",
                description: "Pengajuan ini masih menunggu proses validasi dari operator.",
                border: "1px solid #FCD34D",
            };
    }
}

function ListBuktiPelatihan() {
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const alert = useAlert();
    
    const [pelatihanList, setPelatihanList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [filter, setFilter] = useState("");
    
    // Pagination and Sort state
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [perPage, setPerPage] = useState(10);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const columns = [
        {
            key: "row_num",
            label: "#",
            align: "center",
            headerClassName: "text-center",
            className: "text-center",
            style: { width: "72px" },
            render: (value, row, index) => (currentPage - 1) * perPage + index + 1
        },
        {
            key: "nama_prestasi_pelatihan",
            label: "Nama Kegiatan",
            sortable: true
        },
        {
            key: "jenis_prestasi_pelatihan",
            label: "Jenis",
            sortable: true
        },
        {
            key: "tgl_prestasi_pelatihan",
            label: "Tanggal Kegiatan",
            sortable: true,
            render: (value) => formatDate(value)
        },
        {
            key: "status_prestasi_pelatihan",
            label: "Status",
            sortable: true,
            align: "center",
            render: (value) => {
                const statusUI = getStatusUI(value);
                const variant = value === "Divalidasi" ? "success" : value === "Ditolak" ? "danger" : "warning";
                return (
                    <Badge variant={variant}>
                        {statusUI.label.toUpperCase()}
                    </Badge>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            render: (value, item) => {
                const canEditAndDelete = item.nip_karyawan === user.nip_karyawan && item.status_prestasi_pelatihan === 'Menunggu';
                const isRejected = item.status_prestasi_pelatihan?.startsWith('Ditolak');
                const canRevise = item.nip_karyawan === user.nip_karyawan && isRejected;

                const actions = canEditAndDelete
                    ? [
                        { label: "Lihat Detail", onClick: () => openDetailModal(item), color: "var(--brand-primary-500)" },
                        { label: "Ubah", onClick: () => openManageModal(item.id), color: "var(--brand-secondary-500)" },
                        { label: "Hapus", onClick: () => handleDelete(item), color: "var(--error)" },
                        { label: "Unduh PDF", onClick: () => handleDownloadPdf(item), color: "var(--success)" }
                    ]
                    : canRevise
                    ? [
                        { label: "Lihat Detail", onClick: () => openDetailModal(item), color: "var(--brand-primary-500)" },
                        { label: "Perbaikan", onClick: () => openManageModal(null, item.id), color: "var(--brand-secondary-500)" },
                        { label: "Unduh PDF", onClick: () => handleDownloadPdf(item), color: "var(--success)" }
                    ]
                    : [
                        { label: "Lihat Detail", onClick: () => openDetailModal(item), color: "var(--brand-primary-500)" },
                        { label: "Unduh PDF", onClick: () => handleDownloadPdf(item), color: "var(--success)" }
                    ];

                return <ActionMenu actions={actions} />;
            }
        }
    ];

    const handleSort = (key) => {
        let direction = "asc";
        if (sortConfig.key === key && sortConfig.direction === "asc") {
            direction = "desc";
        }
        setSortConfig({ key, direction });
    };

    const renderSortHeader = (key, label, className = "", style = {}) => {
        const isSorted = sortConfig.key === key;
        const icon = isSorted ? (sortConfig.direction === "asc" ? "▲" : "▼") : "↕";

        return (
            <th className={className} style={style}>
                <button
                    type="button"
                    className={`adminlte-sort-header ${isSorted ? "active" : ""}`}
                    onClick={() => handleSort(key)}
                    aria-label={`Urutkan berdasarkan ${label}`}
                >
                    <span>{label}</span>
                    <span className="adminlte-sort-icon" aria-hidden="true">{icon}</span>
                </button>
            </th>
        );
    };

    // Manage Modal state
    const [showManageModal, setShowManageModal] = useState(false);
    const [manageId, setManageId] = useState(null);
    const [fromId, setFromId] = useState(null);

    // Detail Modal state
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [detailData, setDetailData] = useState(null);
    const [detailLoading, setDetailLoading] = useState(false);
    const [detailError, setDetailError] = useState("");
    const [previewLoading, setPreviewLoading] = useState(false);
    const [previewFile, setPreviewFile] = useState(null);
    const [previewError, setPreviewError] = useState("");

    const openManageModal = (id = null, reviseFromId = null) => {
        setManageId(id);
        setFromId(reviseFromId);
        setShowManageModal(true);
    };

    const closeManageModal = () => {
        setShowManageModal(false);
        setManageId(null);
        setFromId(null);
    };

    const openDetailModal = async (item) => {
        setShowDetailModal(true);
        setDetailData(null);
        setDetailError("");
        if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        setPreviewFile(null);
        setPreviewError("");
        setDetailLoading(true);

        try {
            const token = localStorage.getItem("token");
            const base = item.base || 'bukti-pelatihan';
            const response = await fetch(`${API_URL}/${base}/${item.id}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });

            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal mengambil detail bukti pelatihan/prestasi.");
            }

            setDetailData(data.data);
        } catch (error) {
            setDetailError(error.message);
        } finally {
            setDetailLoading(false);
        }
    };

    const closeDetailModal = () => {
        if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
        setShowDetailModal(false);
        setDetailData(null);
        setDetailError("");
        setPreviewFile(null);
        setPreviewError("");
    };

    const [currentPreviewId, setCurrentPreviewId] = useState(null);

    const toggleDocPreview = async (dok) => {
        if (!dok || !detailData) return;

        // If this specific document is already open, close it
        if (previewFile && currentPreviewId === dok.id) {
            if (previewFile.url) URL.revokeObjectURL(previewFile.url);
            setPreviewFile(null);
            setCurrentPreviewId(null);
            setPreviewError("");
            return;
        }

        const alertId = alert.info("Mengunduh berkas bukti... Harap tunggu.", { duration: 0 });
        setPreviewLoading(true);
        setPreviewError("");
        try {
            const token = localStorage.getItem('token');
            const base = detailData.jenis_prestasi_pelatihan === 'Prestasi' ? 'dokumen/prestasi' : 'dokumen/pelatihan';
            const response = await fetch(`${API_URL}/${base}/${dok.id}/file`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "*/*",
                },
            });

            if (!response.ok) {
                const data = await response.json().catch(() => null);
                throw new Error(data?.message || "Gagal membuka file bukti.");
            }

            const blob = await response.blob();
            const objectUrl = URL.createObjectURL(blob);
            if (previewFile?.url) URL.revokeObjectURL(previewFile.url);
            
            setPreviewFile({
                url: objectUrl,
                type: blob.type,
                name: dok.nama_dok_prestasi_pelatihan || "Dokumen bukti",
            });
            setCurrentPreviewId(dok.id);
            alert.dismiss(alertId);
        } catch (error) {
            alert.dismiss(alertId);
            setPreviewError(error.message);
            alert.error(error.message);
        } finally {
            setPreviewLoading(false);
        }
    };

    const handleDownloadPdf = async (item) => {
        const alertId = alert.info("Mengunduh berkas bukti... Harap tunggu.", { duration: 0 });
        try {
            const token = localStorage.getItem("token");
            const base = item.base || 'bukti-pelatihan';
            
            const detailResponse = await fetch(`${API_URL}/${base}/${item.id}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });

            const detailData = await detailResponse.json();
            if (!detailResponse.ok || !detailData.status) {
                throw new Error(detailData.message || "Gagal mengambil detail bukti.");
            }

            const docs = detailData.data?.dokumen;
            if (!Array.isArray(docs) || docs.length === 0) {
                throw new Error("Tidak ada berkas bukti pada pengajuan ini.");
            }

            const d = docs[0];
            const docBase = detailData.data?.jenis_prestasi_pelatihan === 'Prestasi' ? 'dokumen/prestasi' : 'dokumen/pelatihan';
            const fileResponse = await fetch(`${API_URL}/${docBase}/${d.id}/file`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "*/*",
                },
            });

            if (!fileResponse.ok) {
                throw new Error("Gagal mengunduh file berkas.");
            }

            const blob = await fileResponse.blob();
            const objectUrl = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = objectUrl;
            link.download = d.nama_dok_prestasi_pelatihan || "bukti-pelatihan.pdf";
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(objectUrl);

            alert.dismiss(alertId);
            alert.success("Berkas bukti berhasil diunduh.");
        } catch (error) {
            alert.dismiss(alertId);
            alert.error(error.message);
        }
    };

    const handleManageSuccess = () => {
        closeManageModal();
        fetchPelatihan(currentPage, filter);
    };

    const fetchPelatihan = useCallback(async (page = 1, searchQuery = "") => {
        setLoading(true);
        setErrorMsg("");
        try {
            const token = localStorage.getItem("token");

            // fetch both pelatihan and prestasi and merge
            const urlPel = new URL(`${API_URL}/bukti-pelatihan`);
            const urlPres = new URL(`${API_URL}/bukti-prestasi`);
            if (searchQuery) {
                urlPel.searchParams.append("filter", searchQuery);
                urlPres.searchParams.append("filter", searchQuery);
            }

            const [respPel, respPres] = await Promise.all([
                fetch(urlPel, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }),
                fetch(urlPres, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } }),
            ]);

            const [dataPel, dataPres] = await Promise.all([respPel.json(), respPres.json()]);

            if ((!respPel.ok || !dataPel.status) && (!respPres.ok || !dataPres.status)) {
                throw new Error((dataPel.message || dataPres.message) || "Gagal mengambil data riwayat bukti pelatihan/prestasi.");
            }

            const extractList = (payload) => {
                const [listPayload] = payload.data || [];
                return (listPayload && listPayload.data) ? listPayload.data : (listPayload || []);
            };

            const rawPel = respPel.ok && dataPel.status ? extractList(dataPel) : [];
            const rawPres = respPres.ok && dataPres.status ? extractList(dataPres) : [];

            const normalized = [
                ...rawPel.map(i => ({
                    id: i.id_prestasi_pelatihan || i.id,
                    base: 'bukti-pelatihan',
                    jenis_prestasi_pelatihan: i.jenis_prestasi_pelatihan,
                    nama_prestasi_pelatihan: i.nama_prestasi_pelatihan,
                    nip_karyawan: i.nip_karyawan,
                    status_prestasi_pelatihan: i.status_prestasi_pelatihan,
                    tgl_prestasi_pelatihan: i.tgl_prestasi_pelatihan,
                })),
                ...rawPres.map(i => ({
                    id: i.id_prestasi_pelatihan || i.id,
                    base: 'bukti-prestasi',
                    jenis_prestasi_pelatihan: i.jenis_prestasi_pelatihan,
                    nama_prestasi_pelatihan: i.nama_prestasi_pelatihan,
                    nip_karyawan: i.nip_karyawan,
                    status_prestasi_pelatihan: i.status_prestasi_pelatihan,
                    tgl_prestasi_pelatihan: i.tgl_prestasi_pelatihan,
                })),
            ];

            let filteredList = normalized.filter(item => item.nip_karyawan === user.nip_karyawan);

            // client-side sorting
            filteredList.sort((a, b) => {
                if (!sortConfig.key) return 0;
                const key = sortConfig.key;
                const dir = sortConfig.direction === "asc" ? 1 : -1;
                
                // Fallbacks if field is undefined
                let aVal = a[key] || "";
                let bVal = b[key] || "";
                
                if (typeof aVal === "string") aVal = aVal.toLowerCase();
                if (typeof bVal === "string") bVal = bVal.toLowerCase();

                if (aVal < bVal) return -1 * dir;
                if (aVal > bVal) return 1 * dir;
                return 0;
            });

            // client-side pagination
            const total = filteredList.length;
            const start = (page - 1) * perPage;
            const paged = filteredList.slice(start, start + perPage);

            setPelatihanList(paged);
            setCurrentPage(page);
            setTotalPages(Math.max(1, Math.ceil(total / perPage)));
            setTotalItems(total);
        } catch (error) {
            setErrorMsg(error.message);
        } finally {
            setLoading(false);
        }
    }, [currentPage, filter, sortConfig, perPage, user.nip_karyawan]);

    useEffect(() => {
        const searchVal = searchParams.get("search");
        if (searchVal) {
            setFilter(searchVal);
            setCurrentPage(1);
            fetchPelatihan(1, searchVal);
        } else {
            fetchPelatihan(currentPage, filter);
        }
    }, [currentPage, filter, sortConfig, fetchPelatihan, searchParams]);

    useEffect(() => {
        const searchVal = searchParams.get("search");
        if (searchVal && pelatihanList.length > 0) {
            const found = pelatihanList.find(p => String(p.id) === String(searchVal));
            if (found) {
                openDetailModal(found);
                const newParams = new URLSearchParams(searchParams);
                newParams.delete("search");
                setSearchParams(newParams, { replace: true });
            }
        }
    }, [pelatihanList, searchParams, setSearchParams]);

    const handleSearch = (e) => {
        setFilter(e.target.value);
        setCurrentPage(1);
    };

    // Parser for JSON hidden in "keterangan"
    const formatDate = (dateString) => {
        if (!dateString) return "-";
        const date = new Date(dateString);
        return date.toLocaleDateString("id-ID", {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
        });
    };

    const getStatusUI = (status) => {
        switch (status) {
            case "Divalidasi":
                return { label: "Disetujui", bg: "#E8F5E9", color: "var(--success)" };
            case "Ditolak":
                return { label: "Ditolak", bg: "#FCE8E8", color: "var(--error)" };
            case "Menunggu":
            default:
                return { label: "Menunggu", bg: "#FEF3C7", color: "#D97706" };
        }
    };

    const handleDelete = async (item) => {
        const confirmed = await alert.confirm({
            title: "Hapus Bukti",
            message: `Apakah Anda yakin ingin menghapus riwayat ${item.nama_prestasi_pelatihan || 'kegiatan'}? Tindakan ini tidak dapat dibatalkan.`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;

        try {
            const token = localStorage.getItem("token");
            const base = item.base || 'bukti-pelatihan';
            const response = await fetch(`${API_URL}/${base}/${item.id}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });

            const data = await response.json();

            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal menghapus data bukti.");
            }

            setPelatihanList(prev => prev.filter(i => i.id !== item.id));
            
            fetchPelatihan(currentPage, filter);
            alert.success("Bukti berhasil dihapus.");
        } catch (error) {
            alert.error(error.message);
        }
    };

    const userMenuNames = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];

    const canCreate = userMenuNames.includes('bukti_pelatihan_create') || userMenuNames.includes('bukti_prestasi_create');

    return (
        <div style={{ padding: "0", position: "relative" }}>
            {/* Manage Form Modal */}
            <Modal
                show={showManageModal}
                onClose={closeManageModal}
                title={manageId ? "Ubah Pelatihan/Prestasi" : (fromId ? "Perbaikan Pelatihan/Prestasi" : "Form Upload Pelatihan/Prestasi")}
                size="lg"
            >
                <ManageBuktiPelatihan 
                    idProp={manageId}
                    fromIdProp={fromId}
                    onClose={closeManageModal} 
                    onSuccess={handleManageSuccess} 
                />
            </Modal>

            {/* Detail Modal */}
            <Modal
                show={showDetailModal}
                onClose={closeDetailModal}
                title="Detail Bukti Pelatihan/Prestasi"
                size="xl"
            >
                <div style={{ display: "flex", margin: "-1rem", height: "70vh", overflow: "hidden" }}>
                    {/* Left Side: Info */}
                    <div style={{ width: "450px", borderRight: "1px solid #F1F5F9", display: "flex", flexDirection: "column", backgroundColor: "#FCFCFD", overflowY: "auto" }}>
                        <div style={{ padding: "24px", flex: 1 }}>
                            {detailLoading ? (
                                <p style={{ marginTop: "var(--space-3)" }}>Memuat detail...</p>
                            ) : detailError ? (
                                <p style={{ marginTop: "var(--space-3)", color: "var(--error)" }}>{detailError}</p>
                            ) : detailData ? (
                                <>
                                    <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light" style={{ fontSize: '15px' }}>Detail Pengajuan</h5>
                                    <div style={{ display: "grid", gridTemplateColumns: "130px 1fr", gap: "12px 16px", fontSize: "14px", marginBottom: "24px" }}>
                                        <span className="text-low-em">Nama Pengaju</span>
                                        <span style={{ fontWeight: 600 }}>{user.nama_karyawan || "-"}</span>
                                        <span className="text-low-em">Nama Kegiatan</span>
                                        <span style={{ fontWeight: 600 }}>{detailData.nama_prestasi_pelatihan || "-"}</span>
                                        <span className="text-low-em">Jenis</span>
                                        <span style={{ fontWeight: 600 }}>{detailData.jenis_prestasi_pelatihan || "-"}</span>
                                        <span className="text-low-em">Lokasi</span>
                                        <span style={{ fontWeight: 600 }}>{detailData.tempat_prestasi_pelatihan || "-"}</span>
                                        <span className="text-low-em">Tanggal Kegiatan</span>
                                        <span style={{ fontWeight: 600 }}>{formatDate(detailData.tgl_prestasi_pelatihan)}</span>
                                        <span className="text-low-em">Catatan Karyawan</span>
                                        <span style={{ fontWeight: 600 }}>{detailData.ket_prestasi_pelatihan || "-"}</span>
                                        <span className="text-low-em">Catatan Validator</span>
                                        <span style={{ fontWeight: 600 }}>{detailData.catatan_validator || "-"}</span>
                                    </div>
                                    
                                    {(() => {
                                        const statusUI = getStatusUI(detailData.status_prestasi_pelatihan);
                                        const statusCopy = getStatusCardCopy(detailData.status_prestasi_pelatihan);

                                        return (
                                            <div
                                                style={{
                                                    marginBottom: "24px",
                                                    padding: "16px 20px",
                                                    borderRadius: "12px",
                                                    backgroundColor: statusUI.bg,
                                                    color: statusUI.color,
                                                    border: statusCopy.border,
                                                }}
                                            >
                                                <div className="text-body-small" style={{ opacity: 0.8, marginBottom: "4px" }}>
                                                    {statusCopy.title}
                                                </div>
                                                <div style={{ fontSize: "20px", fontWeight: 700, marginBottom: "4px" }}>
                                                    {statusUI.label.toUpperCase()}
                                                </div>
                                                <div className="text-body-small" style={{ fontSize: "12px" }}>
                                                    {statusCopy.description}
                                                </div>
                                            </div>
                                        );
                                    })()}

                                    <h5 className="text-dark fw-bold mb-3 pb-2 border-bottom border-light" style={{ fontSize: '15px' }}>Bukti Pendukung</h5>
                                    {Array.isArray(detailData.dokumen) && detailData.dokumen.length > 0 ? (
                                        <div style={{ display: "grid", gap: "10px", marginBottom: "24px" }}>
                                            {detailData.dokumen.map((d) => (
                                                <div key={d.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "12px", padding: "12px 14px", border: "1px solid #E5E7EB", borderRadius: "12px", backgroundColor: "#FFFFFF" }}>
                                                    <div style={{ color: "var(--text-high-emphasis)", fontWeight: 600, fontSize: "14px", wordBreak: "break-all" }}>{d.nama_dok_prestasi_pelatihan}</div>
                                                    <button
                                                        onClick={() => toggleDocPreview(d)}
                                                        className="btn-secondary"
                                                        disabled={previewLoading}
                                                        style={{ 
                                                            backgroundColor: (previewFile && currentPreviewId === d.id) ? "#FEF2F2" : "transparent", 
                                                            border: "1px solid",
                                                            borderColor: (previewFile && currentPreviewId === d.id) ? "#FCA5A5" : "#ccc",
                                                            color: "var(--text-high-emphasis)", 
                                                            padding: "6px 12px",
                                                            fontSize: "13px"
                                                        }}
                                                    >
                                                        {previewLoading && currentPreviewId === d.id ? "Memuat..." : (previewFile && currentPreviewId === d.id ? "Tutup" : "Pratinjau")}
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div style={{ marginBottom: "24px", color: "var(--text-low-emphasis)", fontSize: "14px", fontStyle: "italic" }}>Tidak ada dokumen bukti.</div>
                                    )}
                                </>
                            ) : null}
                        </div>
                    </div>

                    {/* Right Side: Preview */}
                    <div style={{ flex: 1, backgroundColor: "#F8FAFC", display: "flex", flexDirection: "column", overflow: "hidden", position: "relative" }}>
                        {!previewFile && !previewLoading && !previewError ? (
                            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "48px 24px", textAlign: "center" }}>
                                <p className="text-body-regular" style={{ margin: "0 0 20px 0", color: "var(--text-low-emphasis)" }}>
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

            <DataTable
                title="Upload Bukti Pelatihan / Prestasi"
                columns={columns}
                data={pelatihanList}
                loading={loading}
                emptyText={errorMsg || "Belum ada riwayat bukti pelatihan."}
                onRowClick={openDetailModal}
                meta={{
                    current_page: currentPage,
                    last_page: totalPages,
                    per_page: perPage,
                    total: totalItems
                }}
                onPageChange={setCurrentPage}
                onPageSizeChange={(size) => { setPerPage(size); setCurrentPage(1); }}
                onSort={(key, direction) => setSortConfig({ key, direction })}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
                searchActions={
                    <form className="d-flex align-items-center gap-2" onSubmit={(e) => { e.preventDefault(); }}>
                        <div className="input-group input-group-sm" style={{ width: '250px' }}>
                            <input
                                type="search"
                                placeholder="Cari..."
                                className="form-control"
                                value={filter}
                                onChange={handleSearch}
                            />
                            <button type="submit" className="btn btn-primary">
                                <i className="bi bi-search"></i>
                            </button>
                        </div>
                    </form>
                }
                headerActions={
                    canCreate && (
                        <button onClick={() => openManageModal()} className="btn btn-primary btn-sm d-flex align-items-center gap-1">
                            <i className="bi bi-plus-lg"></i> Tambah Bukti
                        </button>
                    )
                }
            />
        </div>
    );
}

export default ListBuktiPelatihan;
