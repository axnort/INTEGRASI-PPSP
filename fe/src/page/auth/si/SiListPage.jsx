import { useState, useEffect, useMemo, useCallback } from "react";
import { getSi, deleteSi } from "../../../api/si-api.js";
import { useAuth } from "../../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import ActionMenu from "../../../components/ActionMenu.jsx";
import CreateSiModal from "./CreateSiModal.jsx";
import UpdateSiModal from "./UpdateSiModal.jsx";
import { useAlert } from "../../../hooks/useAlert.js";

// Reusable Premium UI Components
import DataTable from "../../../components/ui/DataTable.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import { ButtonAdd } from "../../../components/ui/Buttons.jsx";

function SiListPage() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [sis, setSis] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    
    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    // Modal states
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);

    // Auth Flags
    const userMenus = user && Array.isArray(user.menus) ? user.menus.map(m => m.nama_menu) : [];
    const canCreate = userMenus.includes("si_create");
    const canUpdate = userMenus.includes("si_update");
    const canDelete = userMenus.includes("si_delete");

    const fetchData = useCallback(async (targetPage = page, targetPerPage = perPage, targetFilter = searchQuery) => {
        setIsLoading(true);
        try {
            const res = await getSi(targetPage, targetPerPage, targetFilter);
            let list = [];
            let metaData = null;

            if (res && res.data) {
                if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    metaData = res.data[1] || null;
                } else if (res.data[0] && Array.isArray(res.data[0].data)) {
                    list = res.data[0].data;
                    metaData = res.data[1];
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }
            
            setSis(list.filter(item => item !== null && typeof item === 'object'));
            
            let metaObj = null;
            if (metaData) {
                metaObj = metaData;
            } else if (res?.data?.meta) {
                metaObj = res.data.meta;
            } else if (res?.meta) {
                metaObj = res.meta;
            }

            if (metaObj) {
                setMeta({
                    current_page: metaObj.currentPage || metaObj.current_page || targetPage,
                    per_page: metaObj.perPage || metaObj.per_page || targetPerPage,
                    last_page: metaObj.lastPage || metaObj.last_page || 1,
                    total: metaObj.total || 0
                });
            } else {
                setMeta(null);
            }
        } catch {
            alert.error("Gagal memuat daftar SI.");
        } finally {
            setIsLoading(false);
        }
    }, [page, perPage, searchQuery, alert]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, fetchData]);

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = useCallback((item, key) => {
        const valueMap = {
            row_number: sis.indexOf(item),
            id_si: item.id_si,
            nama_si: item.nama_si,
            deskripsi_si: item.deskripsi_si || ""
        };
        return valueMap[key] ?? "";
    }, [sis]);

    const sortedSis = useMemo(() => {
        if (!sortConfig.key) return sis;
        
        return [...sis].sort((a, b) => {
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
    }, [sis, sortConfig, getSortValue]);

    const getRowNumber = (idx) => {
        const currentPage = meta?.current_page || page;
        const rowsPerPage = meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + idx + 1;
    };

    const handleModalSuccess = (message) => {
        setIsCreateOpen(false);
        setIsEditOpen(false);
        setSelectedItem(null);
        alert.success(message);
        fetchData();
    };

    const handleDelete = async (id) => {
        const confirmed = await alert.confirm({
            title: "Hapus Sistem Informasi",
            message: "Peringatan: Menghapus SI ini juga akan menghapus seluruh menu anak yang terhubung dengannya. Apakah Anda yakin ingin menghapus data SI ini?",
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;
        
        try {
            await deleteSi(id);
            alert.success("SI berhasil dihapus.");
            fetchData();
        } catch (error) {
            alert.error(error.message || "Terjadi kesalahan saat menghapus SI.");
        }
    };

    const openEditModal = (item) => {
        setSelectedItem(item);
        setIsEditOpen(true);
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const columns = [
        {
            key: "row_number",
            label: "#",
            sortable: true,
            align: "center",
            render: (_, item, idx) => getRowNumber(idx)
        },
        {
            key: "id_si",
            label: "ID",
            sortable: true,
            render: (val) => <code className="adminlte-code">{val}</code>
        },
        {
            key: "nama_si",
            label: "Nama SI",
            sortable: true,
            render: (val) => <span style={{ fontWeight: 600 }}>{val}</span>
        },
        {
            key: "deskripsi_si",
            label: "Deskripsi",
            sortable: true,
            render: (val) => <span style={{ whiteSpace: "normal" }}>{val || "-"}</span>
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <ActionMenu actions={[
                        ...(canUpdate ? [{ label: "Edit", onClick: () => openEditModal(item), color: "var(--brand-secondary-500)" }] : []),
                        ...(canDelete ? [{ label: "Hapus", onClick: () => handleDelete(item.id_si), color: "var(--error)" }] : [])
                    ]} />
                </div>
            )
        }
    ];

    return (
        <div style={{ padding: "0" }}>
            <DataTable
                columns={columns}
                data={sortedSis}
                loading={isLoading}
                emptyText="Tidak ada data SI ditemukan."
                title="Kelola Sistem Informasi"
                searchActions={
                    <SearchInput
                        placeholder="Cari nama atau deskripsi..."
                        value={filterInput}
                        onChange={(val) => {
                            setFilterInput(val);
                            if (val === "") {
                                setPage(1);
                                setSearchQuery("");
                            }
                        }}
                        onSearch={() => {
                            setPage(1);
                            setSearchQuery(filterInput);
                        }}
                    />
                }
                headerActions={
                    canCreate && (
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            <ButtonAdd
                                label="Tambah SI"
                                onClick={() => setIsCreateOpen(true)}
                            />
                        </div>
                    )
                }
                meta={meta}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => { setPerPage(newSize); setPage(1); }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            <CreateSiModal 
                isOpen={isCreateOpen} 
                onClose={() => setIsCreateOpen(false)} 
                onSuccess={handleModalSuccess} 
            />

            <UpdateSiModal 
                isOpen={isEditOpen} 
                onClose={() => setIsEditOpen(false)} 
                onSuccess={handleModalSuccess} 
                initialData={selectedItem} 
            />
        </div>
    );
}

export default SiListPage;
