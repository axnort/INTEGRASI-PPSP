import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { exportJurnalGuruPdf } from "../../../api/export-api.js";
import ActionMenu from "../../../components/ActionMenu.jsx";
import { Navigate, useSearchParams, useNavigate } from "react-router";
import JurnalGuruFormModal from "./components/JurnalGuruFormModal.jsx";
import JurnalGuruDetailModal from "./components/JurnalGuruDetailModal.jsx";
import JurnalGuruValidasiModal from "./components/JurnalGuruValidasiModal.jsx";
import Swal from "sweetalert2";

// Reusable Primitive UI Components
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import Badge from "../../../components/ui/Badge.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function DaftarJurnalGuru() {
    const { user, loading } = useAuth();
    const navigate = useNavigate();

    const [searchParams] = useSearchParams();
    const [jurnalList, setJurnalList] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [filterStatus, setFilterStatus] = useState("Semua Status");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    // Modals
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [isValidasiOpen, setIsValidasiOpen] = useState(false);
    const [selectedData, setSelectedData] = useState(null);

    // Export
    const [isExporting, setIsExporting] = useState(false);

    // Permission helpers
    const hasAccess = (menuName) => {
        if (!user || !user.menus) return false;
        return user.menus.some(m => m.nama_menu === menuName);
    };

    const canUpdate = hasAccess("jurnal_guru_update");
    const canDelete = hasAccess("jurnal_guru_delete");
    const canValidate = hasAccess("jurnal_guru_validate");
    const canReject = hasAccess("jurnal_guru_reject");
    const canSign = hasAccess("jurnal_guru_sign");
    const canExport = hasAccess("export_jurnal_guru");

    useEffect(() => {
        if (user) {
            fetchData(page, perPage, filterInput, filterStatus);
        }
    }, [user, page, perPage, filterStatus, searchParams]);

    const fetchData = async (overridePage, overridePerPage, overrideFilter, overrideStatus) => {
        setIsLoading(true);
        try {
            const token = localStorage.getItem("token");
            const url = new URL(`${API_URL}/jurnal-guru`);

            const currentPage = overridePage !== undefined ? overridePage : page;
            const currentPerPage = overridePerPage !== undefined ? overridePerPage : perPage;
            const currentFilter = overrideFilter !== undefined ? overrideFilter : filterInput;
            const currentStatus = overrideStatus !== undefined ? overrideStatus : filterStatus;

            url.searchParams.append("page", currentPage);
            url.searchParams.append("per_page", currentPerPage);
            if (currentFilter) url.searchParams.append("filter", currentFilter);
            if (currentStatus && currentStatus !== "Semua Status") {
                url.searchParams.append("status_jurnal_mengajar", currentStatus);
            }

            const res = await fetch(url, {
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            });
            const result = await res.json();

            if (!res.ok || !result.status) throw new Error(result.message || "Gagal mengambil data.");

            const payload = result.data;
            const items = payload.items || [];
            setJurnalList(items);
            setMeta(payload.pagination || null);

            // Handle deep linking from search
            const searchId = searchParams.get("search");
            if (searchId && items.length > 0) {
                const item = items.find(i => String(i.id_jurnal_mengajar) === String(searchId));
                if (item) {
                    setSelectedData(item);
                    setIsDetailOpen(true);
                }
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (item) => {
        const result = await Swal.fire({
            title: "Hapus Jurnal",
            text: `Apakah Anda yakin ingin menghapus jurnal minggu ke-${item.minggu_ke || '?'}? Tindakan ini tidak dapat dibatalkan.`,
            icon: "warning",
            showCancelButton: true,
            confirmButtonColor: "var(--error)",
            cancelButtonColor: "#f59e0b",
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            customClass: {
              confirmButton: "btn btn-danger",
              cancelButton: "btn btn-secondary"
            },
            buttonsStyling: false,
            reverseButtons: true,
        });
        if (!result.isConfirmed) return;

        try {
            const token = localStorage.getItem("token");
            const res = await fetch(`${API_URL}/jurnal-guru/${item.id_jurnal_mengajar}`, {
                method: "DELETE",
                headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
            });
            const data = await res.json();
            if (!res.ok || !data.status) throw new Error(data.message || "Gagal menghapus.");

            Swal.fire({
                icon: "success",
                title: "Berhasil",
                text: "Jurnal berhasil dihapus.",
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
            fetchData(page, perPage, filterInput, filterStatus);
        } catch (err) {
            Swal.fire({
                icon: "error",
                title: "Gagal",
                text: err.message || "Gagal menghapus jurnal.",
            });
        }
    };

    const handleExportPdf = async (id) => {
        Swal.fire({
            title: "Menyiapkan PDF...",
            text: "Mohon tunggu, sedang memproses dokumen.",
            allowOutsideClick: false,
            allowEscapeKey: false,
            didOpen: () => Swal.showLoading(),
        });
        setIsExporting(true);
        try {
            await exportJurnalGuruPdf(id);
            Swal.fire({
                icon: "success",
                title: "Berhasil",
                text: "PDF berhasil diunduh.",
                timer: 2000,
                timerProgressBar: true,
                showConfirmButton: false,
            });
        } catch (err) {
            Swal.fire({
                icon: "error",
                title: "Gagal",
                text: err.message || "Gagal mengunduh PDF.",
            });
        } finally {
            setIsExporting(false);
        }
    };

    const openEdit = (item) => { setSelectedData(item); setIsDetailOpen(false); setIsFormOpen(true); };
    const openDetail = (item) => { setSelectedData(item); setIsDetailOpen(true); };
    const openValidasi = (item) => { setSelectedData(item); setIsValidasiOpen(true); };
    const openRevisi = (item) => {
        // Navigate ke create page dengan parameter from_id
        // window.location.href = `/sdm/jurnal-guru/create?from_id=${item.id_jurnal_mengajar}`;
        navigate(`/sdm/jurnal-guru/create?from_id=${item.id_jurnal_mengajar}`)
    };

    const formatDate = (d) => {
        if (!d) return "-";
        return new Date(d).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    };

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = (item, key) => {
        const valueMap = {
            row_number: jurnalList.indexOf(item),
            nip_karyawan: item.nip_karyawan,
            guru_name: item.guru?.nama_karyawan || "",
            tgl_penyerahan: item.tgl_penyerahan,
            ketugasan_guru: item.ketugasan_guru,
            minggu_ke: item.minggu_ke,
            status: item.status_jurnal_mengajar,
        };
        return valueMap[key] ?? "";
    };

    const sortedJurnal = useMemo(() => {
        if (!sortConfig.key) return jurnalList;

        return [...jurnalList].sort((a, b) => {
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
    }, [jurnalList, sortConfig]);

    const getDrawerActions = (item) => {
        if (!item) return [];
        const status = item.status_jurnal_mengajar || "Menunggu";
        const actions = [];

        if (canExport) actions.push({ label: "Cetak PDF", onClick: () => handleExportPdf(item.id_jurnal_mengajar), className: "btn-secondary", style: { padding: "8px 16px" } });
        if (canUpdate && status === "Menunggu") actions.push({ label: "Edit", onClick: () => openEdit(item), className: "btn-secondary", style: { padding: "8px 16px" } });
        if (canDelete && status === "Menunggu") actions.push({ label: "Hapus", onClick: () => handleDelete(item), className: "btn-danger", style: { padding: "8px 16px" } });
        if ((canValidate || canReject) && status === "Menunggu") actions.push({ label: "Validasi / Tolak", onClick: () => openValidasi(item), className: "btn-primary", style: { padding: "8px 16px" } });
        if (canSign && status === "Sudah Divalidasi") actions.push({ label: "Tandatangan", onClick: () => openValidasi(item), className: "btn-primary", style: { padding: "8px 16px" } });

        return actions;
    };

    const formattedMeta = useMemo(() => {
        if (!meta) return null;
        return {
            current_page: meta.currentPage,
            last_page: meta.lastPage,
            total: meta.total,
            per_page: perPage
        };
    }, [meta, perPage]);

    const columns = useMemo(() => [
        {
            key: "row_number",
            label: "#",
            align: "center",
            headerClassName: "text-center",
            className: "text-center",
            sortable: false,
            render: (val, row, index) => {
                const currentPage = meta?.currentPage || 1;
                const currentPerPage = perPage || 10;
                return (currentPage - 1) * currentPerPage + index + 1;
            }
        },
        {
            key: "nip_karyawan",
            label: "Guru",
            sortable: true,
            render: (val, row) => (
                <div onClick={() => openDetail(row)} className="cursor-pointer" style={{ cursor: "pointer" }}>
                    <div className="text-dark fw-bold">{row.guru?.nama_karyawan || "-"}</div>
                    <small className="text-secondary font-monospace">{row.nip_karyawan || "-"}</small>
                </div>
            )
        },
        {
            key: "tgl_penyerahan",
            label: "Tgl Penyerahan",
            sortable: true,
            render: (val) => formatDate(val)
        },
        {
            key: "ketugasan_guru",
            label: "Ketugasan",
            sortable: true,
            render: (val) => val || "-"
        },
        {
            key: "minggu_ke",
            label: "Minggu Ke",
            sortable: true,
            render: (val) => val || "-"
        },
        {
            key: "status",
            label: "Status",
            sortable: true,
            render: (val, row) => {
                const status = row.status_jurnal_mengajar || "Menunggu";
                const variantMap = {
                    "Menunggu": "warning",
                    "Sudah Divalidasi": "success",
                    "Sudah Ditandatangani": "info",
                    "Ditolak": "danger"
                };
                const variant = variantMap[status] || "secondary";
                return (
                    <Badge variant={variant}>
                        {status}
                    </Badge>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            align: "right",
            headerClassName: "text-end",
            className: "text-end",
            sortable: false,
            render: (val, row) => {
                const status = row.status_jurnal_mengajar || "Menunggu";
                let actions = [
                    { label: "Detail", onClick: () => openDetail(row), color: "var(--brand-primary-500)" },
                ];

                if (canUpdate && status === "Menunggu") {
                    actions.push({ label: "Ubah", onClick: () => openEdit(row), color: "var(--brand-secondary-500)" });
                }
                if (canDelete && status === "Menunggu") {
                    actions.push({ label: "Hapus", onClick: () => handleDelete(row), color: "var(--error)" });
                }
                if (canUpdate && status === "Ditolak") {
                    actions.push({ label: "Perbaiki", onClick: () => openRevisi(row), color: "var(--brand-secondary-500)" });
                }
                if ((canValidate || canReject) && status === "Menunggu") {
                    actions.push({ label: "Validasi / Tolak", onClick: () => openValidasi(row), color: "var(--success)" });
                }
                if (canSign && status === "Sudah Divalidasi") {
                    actions.push({ label: "Tandatangan", onClick: () => openValidasi(row), color: "#1565C0" });
                }
                if (canExport) {
                    actions.push({ label: "Cetak PDF", onClick: () => handleExportPdf(row.id_jurnal_mengajar), color: "var(--brand-primary-500)" });
                }

                return (
                    <div onClick={(e) => e.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            }
        }
    ], [meta, perPage, canUpdate, canDelete, canValidate, canReject, canSign, canExport]);

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    return (
        <div style={{ padding: "0" }}>
            <DataTable
                columns={columns}
                data={sortedJurnal}
                loading={isLoading}
                emptyText="Tidak ada data jurnal ditemukan."
                title="Daftar Jurnal Mengajar"
                searchActions={
                    <SearchInput
                        placeholder="Cari jurnal..."
                        value={filterInput}
                        onChange={(val) => {
                            setFilterInput(val);
                            if (val === "") {
                                setPage(1);
                                fetchData(1, perPage, "", filterStatus);
                            }
                        }}
                        onSearch={(val) => {
                            setPage(1);
                            fetchData(1, perPage, val, filterStatus);
                        }}
                    />
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        <Button
                            onClick={() => navigate("/sdm/jurnal-guru/create")}
                            variant="primary"
                            size="sm"
                        >
                            Tambah Jurnal Mengajar
                        </Button>
                        <FormSelect
                            value={filterStatus}
                            onChange={(e) => {
                                const newStatus = e.target.value;
                                setFilterStatus(newStatus);
                                setPage(1);
                                fetchData(1, perPage, filterInput, newStatus);
                            }}
                            options={[
                                { value: "Semua Status", label: "Semua Status" },
                                { value: "Menunggu", label: "Menunggu" },
                                { value: "Sudah Divalidasi", label: "Sudah Divalidasi" },
                                { value: "Sudah Ditandatangani", label: "Sudah Ditandatangani" },
                                { value: "Ditolak", label: "Ditolak" }
                            ]}
                            placeholder={null}
                            wrapperClassName="mb-0 d-flex align-items-center gap-2"
                            className="form-select-sm"
                            style={{ minWidth: "180px" }}
                        />
                    </div>
                }
                meta={formattedMeta}
                onPageChange={(newPage) => {
                    setPage(newPage);
                    fetchData(newPage, perPage, filterInput, filterStatus);
                }}
                onPageSizeChange={(newSize) => {
                    setPerPage(newSize);
                    setPage(1);
                    fetchData(1, newSize, filterInput, filterStatus);
                }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            {isFormOpen && (
                <JurnalGuruFormModal
                    editData={selectedData}
                    onClose={() => setIsFormOpen(false)}
                    onSuccess={() => { setIsFormOpen(false); fetchData(page, perPage, filterInput, filterStatus); }}
                />
            )}

            {isDetailOpen && (
                <JurnalGuruDetailModal
                    data={selectedData}
                    onClose={() => setIsDetailOpen(false)}
                    actions={getDrawerActions(selectedData)}
                />
            )}

            {isValidasiOpen && (
                <JurnalGuruValidasiModal
                    data={selectedData}
                    canValidate={canValidate}
                    canReject={canReject}
                    canSign={canSign}
                    onClose={() => setIsValidasiOpen(false)}
                    onSuccess={() => { setIsValidasiOpen(false); fetchData(page, perPage, filterInput, filterStatus); }}
                />
            )}

        </div>
    );
}

export default DaftarJurnalGuru;
