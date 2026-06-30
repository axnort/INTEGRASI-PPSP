import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import ActionMenu from "../../components/ActionMenu.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import {
    deleteKategoriPelanggaran,
    getKategoriPelanggaran,
} from "../../api/kesiswaan/kategori-pelanggaran-api.js";
import KategoriPelanggaranFormModal from "../../components/kesiswaan/KategoriPelanggaranFormModal.jsx";

const KategoriPelanggaranPage = () => {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [rows, setRows] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);

    const userMenus = user && Array.isArray(user.menus) ? user.menus.map((menu) => menu.nama_menu) : [];
    const canCreate = userMenus.includes("kategori_pelanggaran_create");
    const canUpdate = userMenus.includes("kategori_pelanggaran_update");
    const canDelete = userMenus.includes("kategori_pelanggaran_delete");

    const fetchData = useCallback(async (
        targetPage = page,
        targetPerPage = perPage,
        targetFilter = searchQuery,
    ) => {
        setIsLoading(true);

        try {
            const response = await getKategoriPelanggaran({
                page: targetPage,
                per_page: targetPerPage,
                filter: targetFilter,
            });

            setRows(response.data);
            setMeta(response.meta);
        } catch (error) {
            alert.error(error.message || "Gagal memuat kategori pelanggaran.");
        } finally {
            setIsLoading(false);
        }
    }, [alert, page, perPage, searchQuery]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [fetchData, user]);

    const sortedRows = useMemo(() => {
        if (!sortConfig.key) return rows;

        return [...rows].sort((a, b) => {
            let aValue = sortConfig.key === "row_number" ? rows.indexOf(a) : a[sortConfig.key];
            let bValue = sortConfig.key === "row_number" ? rows.indexOf(b) : b[sortConfig.key];

            if (aValue === null || aValue === undefined) aValue = "";
            if (bValue === null || bValue === undefined) bValue = "";

            if (typeof aValue === "string") aValue = aValue.toLowerCase();
            if (typeof bValue === "string") bValue = bValue.toLowerCase();

            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [rows, sortConfig]);

    const getRowNumber = (index) => {
        const currentPage = meta?.current_page || page;
        const rowsPerPage = meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + index + 1;
    };

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const handleSearch = () => {
        setPage(1);
        setSearchQuery(filterInput);
    };

    const handleOpenCreate = () => {
        setSelectedItem(null);
        setIsFormOpen(true);
    };

    const handleOpenEdit = (item) => {
        setSelectedItem(item);
        setIsFormOpen(true);
    };

    const handleCloseForm = () => {
        setIsFormOpen(false);
        setSelectedItem(null);
    };

    const handleFormSuccess = (message) => {
        handleCloseForm();
        alert.success(message);
        fetchData();
    };

    const handleDelete = async (item) => {
        const confirmed = await alert.confirm({
            title: "Hapus Kategori Pelanggaran",
            message: `Apakah Anda yakin ingin menghapus kategori "${item.jenis_pelanggaran}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        try {
            const response = await deleteKategoriPelanggaran(item.id_kategori_pelanggaran);
            alert.success(response.message || "Kategori pelanggaran berhasil dihapus.");
            fetchData();
        } catch (error) {
            alert.error(error.message || "Gagal menghapus kategori pelanggaran.");
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const columns = [
        {
            key: "row_number",
            label: "#",
            align: "center",
            render: (_, __, index) => getRowNumber(index),
        },
        {
            key: "jenis_pelanggaran",
            label: "Jenis Pelanggaran",
            render: (value) => <span className="fw-semibold">{value}</span>,
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <div onClick={(event) => event.stopPropagation()}>
                    <ActionMenu
                        actions={[
                            ...(canUpdate ? [{ label: "Ubah", onClick: () => handleOpenEdit(item), color: "var(--brand-secondary-500)" }] : []),
                            ...(canDelete ? [{ label: "Hapus", onClick: () => handleDelete(item), color: "var(--error)" }] : []),
                        ]}
                    />
                </div>
            ),
        },
    ];

    return (
        <>
            <DataTable
                columns={columns}
                data={sortedRows}
                loading={isLoading}
                emptyText="Tidak ada kategori pelanggaran ditemukan."
                title="Kategori Pelanggaran"
                searchActions={(
                    <SearchInput
                        placeholder="Cari jenis pelanggaran..."
                        value={filterInput}
                        onChange={(value) => {
                            setFilterInput(value);
                            if (value === "") {
                                setPage(1);
                                setSearchQuery("");
                            }
                        }}
                        onSearch={handleSearch}
                    />
                )}
                headerActions={canCreate && (
                    <ButtonAdd
                        label="Tambah Kategori"
                        onClick={handleOpenCreate}
                    />
                )}
                meta={meta}
                onPageChange={(nextPage) => setPage(nextPage)}
                onPageSizeChange={(nextSize) => {
                    setPerPage(nextSize);
                    setPage(1);
                }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            <KategoriPelanggaranFormModal
                isOpen={isFormOpen}
                onClose={handleCloseForm}
                onSuccess={handleFormSuccess}
                initialData={selectedItem}
            />
        </>
    );
};

export default KategoriPelanggaranPage;
