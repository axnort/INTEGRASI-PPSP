import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import DataTable from "../../components/ui/DataTable.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import FormTextarea from "../../components/ui/FormTextarea.jsx";
import Modal from "../../components/ui/Modal.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Button from "../../components/ui/Button.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import DetailPkg from "../../components/DetailPkg.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function PkgHistory() {
    const { user, loading } = useAuth();
    const alert = useAlert();
    const token = localStorage.getItem("token");
    const headers = { Authorization: `Bearer ${token}`, Accept: "application/json" };

    // === LIST STATE ===
    const [pkgList, setPkgList] = useState([]);
    const [loadingList, setLoadingList] = useState(true);
    const [filter, setFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    // === DETAIL MODAL STATE ===
    const [showDetailModal, setShowDetailModal] = useState(false);
    const [selectedPkg, setSelectedPkg] = useState(null);

    useEffect(() => {
        if (user) {
            fetchPkgList();
        }
    }, [user]);

    const fetchPkgList = async (search = "") => {
        setLoadingList(true);
        try {
            const url = new URL(`${API_URL}/pkg/my-history`);
            if (search) url.searchParams.append("filter", search);
            const response = await fetch(url, { headers });
            const data = await response.json();
            if (!response.ok || !data.status) throw new Error(data.message || "Gagal memuat daftar riwayat PKG.");
            setPkgList(Array.isArray(data.data) ? data.data : []);
        } catch (error) {
            alert.error(error.message || "Gagal memuat data riwayat PKG.");
        } finally {
            setLoadingList(false);
        }
    };

    const openDetail = (item) => {
        setSelectedPkg(item);
        setShowDetailModal(true);
    };

    const handleRetract = async (id_tr_pkg) => {
        const confirmRetract = await alert.confirm({
            title: "Tarik Kembali Penilaian",
            message: "Apakah Anda yakin ingin menarik kembali penilaian ini ke status Menunggu? Data detail nilai akan terhapus dan tugas akan muncul kembali di halaman pembuatan PKG.",
            confirmText: "Ya, Tarik",
        });
        if (!confirmRetract) return;
        
        try {
            const response = await fetch(`${API_URL}/pkg/retract/${id_tr_pkg}`, {
                method: "PUT",
                headers,
            });
            const data = await response.json();
            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal menarik kembali penilaian.");
            }
            await alert.success(data.message || "Penilaian berhasil ditarik kembali.");
            fetchPkgList();
        } catch (error) {
            alert.error(error.message);
        }
    };

    const getStatusStyle = (status) => {
        switch (status) {
            case "validated": return { bg: "#D1FAE5", color: "#059669", label: "Tervalidasi" };
            case "Ditandatangani": return { bg: "#D1FAE5", color: "#059669", label: "Ditandatangani" };
            case "Diajukan": return { bg: "#EFF6FF", color: "#1E40AF", label: "Diajukan" };
            case "Ditolak":  return { bg: "#FEE2E2", color: "#DC2626", label: "Ditolak" };
            case "Menunggu": return { bg: "#FEF3C7", color: "#D97706", label: "Menunggu Penilaian" };
            default: return { bg: "#E0E7FF", color: "#4338CA", label: "Draft" };
        }
    };


    if (loading) return <div className="p-4 text-center">Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const historyColumns = [
        {
            key: "id_tr_pkg",
            label: "ID",
            render: (val) => `#${val}`
        },
        {
            key: "nama_karyawan",
            label: "Guru Dinilai",
            render: (val, row) => (
                <div>
                    <div className="fw-bold">{row.nama_karyawan || "-"}</div>
                    <div className="text-muted small">{row.nip_karyawan}</div>
                </div>
            )
        },
        {
            key: "tgl_tr_pkg",
            label: "Tanggal",
            render: (val) => val ? new Date(val).toLocaleDateString("id-ID") : "-"
        },
        {
            key: "nilai_akhir_pkg",
            label: "Nilai Akhir",
            render: (val) => val != null ? (
                <span className="badge bg-info text-dark" style={{ fontSize: "12px", padding: "4px 8px" }}>
                    {Number(val).toFixed(1)}
                </span>
            ) : "-"
        },
        {
            key: "status_tr_pkg",
            label: "Status",
            render: (val) => {
                const statusUI = getStatusStyle(val);
                return (
                    <span className="badge" style={{ backgroundColor: statusUI.bg, color: statusUI.color, padding: "5px 10px", borderRadius: "999px" }}>
                        {statusUI.label}
                    </span>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            render: (val, row) => {
                const actions = [
                    {
                        label: "Detail",
                        onClick: () => openDetail(row),
                        color: "var(--brand-primary-500)",
                    }
                ];
                if (row.status_tr_pkg === "Diajukan") {
                    actions.push({
                        label: "Tarik Kembali",
                        onClick: () => handleRetract(row.id_tr_pkg),
                        color: "var(--error)",
                    });
                }
                return <ActionMenu actions={actions} />;
            }
        }
    ];

    // Filter list on frontend
    const filteredHistoryList = pkgList.filter((item) => {
        if (statusFilter) {
            return item.status_tr_pkg === statusFilter;
        }
        return true;
    });

    return (
        <div style={{ padding: "0" }}>
            {/* Header */}
            {/* <div className="d-flex align-items-center justify-content-between mb-4">
                <div>
                    <h2 className="mb-0" style={{ fontWeight: 700 }}>Riwayat Penilaian PKG</h2>
                    <p className="text-muted mb-0">Daftar riwayat seluruh penilaian PKG yang pernah diajukan.</p>
                </div>
            </div> */}

            {/* Riwayat Table */}
            <div>
                <DataTable
                    title="Riwayat Penilaian PKG"
                    columns={historyColumns}
                    data={filteredHistoryList}
                    loading={loadingList}
                    emptyText="Belum ada riwayat penilaian PKG."
                    searchActions={
                        <SearchInput
                            value={filter}
                            onChange={(val) => {
                                setFilter(val);
                                fetchPkgList(val);
                            }}
                            onSearch={fetchPkgList}
                            placeholder="Cari berdasarkan nama/NIP..."
                        />
                    }
                    headerActions={
                        <FormSelect
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                            options={[
                                { value: "Diajukan", label: "Diajukan" },
                                { value: "Divalidasi", label: "Divalidasi" },
                                { value: "Ditandatangani", label: "Ditandatangani" },
                                { value: "Ditolak", label: "Ditolak" }
                            ]}
                            placeholder="Semua Status"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ minWidth: "150px" }}
                        />
                    }
                />
            </div>

            {/* Detail Modal */}
            <DetailPkg
                isOpen={showDetailModal}
                onClose={() => {
                    setShowDetailModal(false);
                    setSelectedPkg(null);
                }}
                idTrPkg={selectedPkg?.id_tr_pkg}
                namaKaryawan={selectedPkg?.nama_karyawan}
                nipKaryawan={selectedPkg?.nip_karyawan}
            />
        </div>
    );
}

export default PkgHistory;
