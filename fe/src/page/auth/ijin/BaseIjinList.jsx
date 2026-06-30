import { useState, useEffect, useCallback, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import IjinFormModal from "./components/IjinFormModal.jsx";
import IjinReviewModal from "./components/IjinReviewModal.jsx";
import IjinDetailModal from "./components/IjinDetailModal.jsx";

// Import new UI components
import DataTable from "../../../components/ui/DataTable.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import Button from "../../../components/ui/Button.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function BaseIjinList({ mode, kategori, title }) {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [ijinList, setIjinList] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    
    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [meta, setMeta] = useState(null);

    // Modals state
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isReviewOpen, setIsReviewOpen] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedData, setSelectedData] = useState(null);
    const [isRevisionMode, setIsRevisionMode] = useState(false);

    const fetchData = useCallback(async (targetPage = page) => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("token");
            // If validasi, fetch from global, else fetch from /saya
            const endpoint = mode === "validasi" ? "/presensi/ijin" : "/presensi/ijin/saya";

            const url = new URL(`${API_URL}${endpoint}?kategori=${kategori.toLowerCase()}`);
            // Always request page 1 with a large per_page limit to fetch all items for client-side pagination
            url.searchParams.append("page", 1);
            url.searchParams.append("per_page", 10000);
            if (filterInput) {
                url.searchParams.append("filter", filterInput);
            }

            const response = await fetch(url, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });

            const result = await response.json();

            if (!response.ok || !result.status) {
                throw new Error(result.message || "Gagal mengambil data.");
            }

            let [listPayload] = result.data;
            let rawList = (listPayload && listPayload.data) ? listPayload.data : (listPayload || []);

            // Filter by kategori (Guru / Karyawan) if provided
            if (kategori) {
                rawList = rawList.filter(item => item.jenis_ijin === kategori);
            }

            if (filterInput) {
                const lower = filterInput.toLowerCase();
                rawList = rawList.filter(item => 
                    (item.keterangan_ijin_cuti && item.keterangan_ijin_cuti.toLowerCase().includes(lower)) ||
                    (item.status_ijin && item.status_ijin.toLowerCase().includes(lower)) ||
                    (item.karyawan?.nama_karyawan && item.karyawan.nama_karyawan.toLowerCase().includes(lower))
                );
            }

            const total = rawList.length;
            const start = (targetPage - 1) * perPage;
            const pagedList = rawList.slice(start, start + perPage);

            setIjinList(pagedList);
            setMeta({
                current_page: targetPage,
                last_page: Math.max(1, Math.ceil(total / perPage)),
                per_page: perPage,
                total: total
            });
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    }, [filterInput, kategori, mode, page, perPage]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, fetchData]);

    const handleSearch = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setPage(1);
        fetchData(1);
    };

    const handleDelete = async (item) => {
        const confirmed = await alert.confirm({
            title: "Hapus Pengajuan",
            message: "Apakah Anda yakin ingin menghapus data ini?",
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;

        try {
            const token = localStorage.getItem("token");
            const routeType = item.jenis_ijin ? item.jenis_ijin.toLowerCase() : "karyawan";
            const response = await fetch(`${API_URL}/presensi/ijin/${routeType}/delete/${item.id_tr_ic}`, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });

            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal menghapus data.");
            }

            alert.success("Berhasil dihapus.");
            fetchData();
        } catch (error) {
            alert.error(error.message);
        }
    };

    const openCreate = () => {
        setSelectedData(null);
        setIsFormOpen(true);
    };

    const openEdit = (item) => {
        setSelectedData(item);
        setIsFormOpen(true);
    };

    const openReview = (item) => {
        setSelectedData(item);
        setIsReviewOpen(true);
    };

    const openDetail = (item) => {
        setSelectedData(item);
        setIsDetailOpen(true);
    };

    const openRevision = (item) => {
        setSelectedData(item);
        setIsRevisionMode(true);
        setIsFormOpen(true);
    };

    const formatDate = (dateString) => {
        if (!dateString) return "-";
        return new Date(dateString).toLocaleDateString("id-ID", {
            day: 'numeric', month: 'short', year: 'numeric'
        });
    };

    const extractKeterangan = (keterangan) => {
        if (!keterangan) return "-";
        // Strip legacy [Jenis] prefix if present
        const match = keterangan.match(/^\[(.*?)\]\s*(.*)/);
        return match ? match[2] || match[1] : keterangan;
    };

    const getStatusUI = (status) => {
        if (status === "Disetujui") {
            return { variant: "primary", icon: "check-circle-fill" };
        }
        if (status === "Ditolak") {
            return { variant: "danger", icon: "x-circle-fill" };
        }
        return { variant: "warning", icon: "exclamation-triangle-fill" }; // Menunggu Review
    };

    const getRowNumber = (idx) => {
        const currentPage = meta?.current_page || page;
        return (currentPage - 1) * perPage + idx + 1;
    };

    // Columns Definition for DataTable
    const columns = useMemo(() => [
        {
            key: "idx",
            label: "#",
            align: "center",
            className: "text-center",
            headerClassName: "text-center",
            sortable: false,
            render: (_, __, idx) => getRowNumber(idx)
        },
        {
            key: "tgl_awal",
            label: "Tanggal Mulai",
            render: (val) => formatDate(val)
        },
        {
            key: "keterangan_ijin_cuti",
            label: "Keterangan",
            render: (val) => extractKeterangan(val)
        },
        ...(mode === "saya" ? [{
            key: "jenis_ijin",
            label: "Kategori"
        }] : []),
        {
            key: "status_ijin",
            label: "Status",
            render: (_, item) => {
                const status = item.status_ijin || "Menunggu Review";
                const { variant, icon } = getStatusUI(status);
                return (
                    <Badge variant={variant} icon={icon}>
                        {status}
                    </Badge>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            className: "text-center",
            headerClassName: "text-center",
            sortable: false,
            render: (_, item) => {
                const status = item.status_ijin || "Menunggu Review";
                const isRejected = status === "Ditolak";

                let actions = [
                    {
                        label: "Detail",
                        onClick: () => mode === "validasi" ? openReview(item) : openDetail(item),
                        color: "var(--brand-primary-500)"
                    }
                ];

                if (mode === "pengajuan" || mode === "saya") {
                    if (status === "Menunggu Review" || !item.status_ijin) {
                        actions.push({ label: "Ubah", onClick: () => openEdit(item), color: "var(--brand-secondary-500)" });
                        actions.push({ label: "Hapus", onClick: () => handleDelete(item), color: "var(--error)" });
                    }
                    if (isRejected) {
                        actions.push({ label: "Perbaikan", onClick: () => openRevision(item), color: "var(--brand-secondary-500)" });
                    }
                }

                return actions.length > 0 ? (
                    <div onClick={(e) => e.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                ) : (
                    <span style={{ color: "var(--text-disabled)", fontSize: "14px" }}>-</span>
                );
            }
        }
    ], [mode, meta, page, perPage]);

    if (loading) return <div style={{ padding: "24px", textAlign: "center" }}>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const formattedTitle = (
        <span>
            {title}
        </span>
    );

    return (
        <div style={{ paddingBottom: "48px" }}>
            <DataTable
                title={formattedTitle}
                columns={columns}
                data={ijinList}
                loading={isLoading}
                emptyText="Tidak ada data izin/cuti."
                searchActions={
                    <SearchInput
                        value={filterInput}
                        onChange={(val) => setFilterInput(val)}
                        onSearch={() => handleSearch()}
                        placeholder="Cari keterangan atau status..."
                    />
                }
                headerActions={
                    mode === "pengajuan" && (
                        <Button
                            variant="primary"
                            size="sm"
                            onClick={openCreate}
                        >
                            <i className="bi bi-plus-lg me-1"></i>
                            Tambah Pengajuan
                        </Button>
                    )
                }
                meta={meta}
                onPageChange={(p) => setPage(p)}
                onPageSizeChange={(size) => { setPerPage(size); setPage(1); }}
                onRowClick={(item) => mode === "validasi" ? openReview(item) : openDetail(item)}
            />

            {isFormOpen && (
                <IjinFormModal 
                    kategoriDefault={kategori}
                    editData={selectedData}
                    isRevisionMode={isRevisionMode}
                    onClose={() => { setIsFormOpen(false); setIsRevisionMode(false); }} 
                    onSuccess={() => { setIsFormOpen(false); setIsRevisionMode(false); fetchData(); }} 
                />
            )}
            
            {isReviewOpen && (
                <IjinReviewModal 
                    reviewData={selectedData} 
                    onClose={() => setIsReviewOpen(false)} 
                    onSuccess={() => { setIsReviewOpen(false); fetchData(); }} 
                />
            )}

            {isDetailOpen && (
                <IjinDetailModal
                    data={selectedData}
                    onClose={() => setIsDetailOpen(false)}
                />
            )}
        </div>
    );
}

export default BaseIjinList;
