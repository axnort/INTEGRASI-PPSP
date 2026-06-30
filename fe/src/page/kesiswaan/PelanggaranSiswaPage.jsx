import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import ActionMenu from "../../components/ActionMenu.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import {
    deletePelanggaranSiswa,
    getPelanggaranSiswa,
    getPelanggaranSiswaDetail,
} from "../../api/kesiswaan/pelanggaran-siswa-api.js";
import PelanggaranSiswaFormModal from "../../components/kesiswaan/PelanggaranSiswaFormModal.jsx";
import PelanggaranSiswaDetailModal from "../../components/kesiswaan/PelanggaranSiswaDetailModal.jsx";

const PelanggaranSiswaPage = () => {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [rows, setRows] = useState([]);
    const [filters, setFilters] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [kategoriId, setKategoriId] = useState("");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    const [selectedDetail, setSelectedDetail] = useState(null);
    const [isDetailLoading, setIsDetailLoading] = useState(false);

    const userMenus = user && Array.isArray(user.menus) ? user.menus.map((menu) => menu.nama_menu) : [];
    const canCreate = userMenus.includes("pelanggaran_siswa_create");
    const canDelete = userMenus.includes("pelanggaran_siswa_delete");

    const fetchData = useCallback(async (
        targetPage = page,
        targetPerPage = perPage,
        targetSearch = searchQuery,
        targetKategoriId = kategoriId,
    ) => {
        setIsLoading(true);

        try {
            const response = await getPelanggaranSiswa({
                page: targetPage,
                per_page: targetPerPage,
                search: targetSearch,
                kategori_pelanggaran_id: targetKategoriId,
            });

            setRows(response.data);
            setMeta(response.meta);
            setFilters(response.filters);
        } catch (error) {
            alert.error(error.message || "Gagal memuat pelanggaran siswa.");
        } finally {
            setIsLoading(false);
        }
    }, [alert, kategoriId, page, perPage, searchQuery]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [fetchData, user]);

    const sortedRows = useMemo(() => {
        if (!sortConfig.key) return rows;

        return [...rows].sort((a, b) => {
            const resolveSortValue = (item) => {
                if (sortConfig.key === "row_number") return rows.indexOf(item);
                if (sortConfig.key === "kelas") return item.kelas?.KODE_KELAS || "";
                if (sortConfig.key === "rekomendasi_surat") return item.rekomendasi_surat?.label || "";
                return item[sortConfig.key];
            };

            let aValue = resolveSortValue(a);
            let bValue = resolveSortValue(b);

            if (aValue === null || aValue === undefined) aValue = "";
            if (bValue === null || bValue === undefined) bValue = "";
            if (typeof aValue === "string") aValue = aValue.toLowerCase();
            if (typeof bValue === "string") bValue = bValue.toLowerCase();

            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [rows, sortConfig]);

    const kategoriOptions = (filters.kategori_pelanggaran || []).map((item) => ({
        value: String(item.ID_KATEGORI_PELANGGARAN),
        label: item.JENIS_PELANGGARAN,
    }));

    const getRowNumber = (index) => {
        const currentPage = meta?.current_page || page;
        const rowsPerPage = meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + index + 1;
    };

    const handleSearch = () => {
        setPage(1);
        setSearchQuery(filterInput);
    };

    const handleKategoriChange = (event) => {
        setKategoriId(event.target.value);
        setPage(1);
    };

    const handleFormSuccess = (message) => {
        setIsFormOpen(false);
        alert.success(message);
        fetchData();
    };

    const handleOpenDetail = async (item) => {
        setIsDetailOpen(true);
        setSelectedDetail(item);
        setIsDetailLoading(true);

        try {
            const response = await getPelanggaranSiswaDetail(item.ID_SISWA_TETAP, {
                kategori_pelanggaran_id: kategoriId,
            });
            setSelectedDetail(response.data?.data || item);
        } catch (error) {
            alert.error(error.message || "Gagal memuat detail pelanggaran siswa.");
        } finally {
            setIsDetailLoading(false);
        }
    };

    const handleDeleteHistory = async (item) => {
        const confirmed = await alert.confirm({
            title: "Hapus Poin Pelanggaran",
            message: `Apakah Anda yakin ingin menghapus riwayat "${item.NAMA_PELANGGARAN_SISWA}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        try {
            const response = await deletePelanggaranSiswa(item.ID_PRESTASI_PELANGGARAN_SISWA);
            alert.success(response.message || "Poin pelanggaran siswa berhasil dihapus.");
            if (selectedDetail?.ID_SISWA_TETAP) {
                await handleOpenDetail(selectedDetail);
            }
            fetchData();
        } catch (error) {
            alert.error(error.message || "Gagal menghapus poin pelanggaran siswa.");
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
            key: "NAMA_SISWA_TETAP",
            label: "Siswa",
            render: (value, item) => (
                <div>
                    <div className="fw-semibold">{value}</div>
                    <div className="small text-muted">NISN {item.NISN_SISWA || "-"}</div>
                </div>
            ),
        },
        {
            key: "kelas",
            label: "Kelas",
            render: (value) => value?.KODE_KELAS || "-",
        },
        {
            key: "JURUSAN",
            label: "Jurusan",
            render: (value) => value || "-",
        },
        {
            key: "total_data_pelanggaran",
            label: "Data Pelanggaran",
            align: "center",
            render: (value) => <span className="badge text-bg-primary">{value || 0}</span>,
        },
        {
            key: "total_poin_pelanggaran",
            label: "Poin Pelanggaran",
            align: "center",
            render: (value) => <span className="badge text-bg-danger">{value || 0}</span>,
        },
        {
            key: "sisa_poin_pelanggaran",
            label: "Poin SP",
            align: "center",
            render: (value) => <span className="badge text-bg-warning">{value || 0}</span>,
        },
        {
            key: "rekomendasi_surat",
            label: "SP",
            align: "center",
            render: (value) => value?.label
                ? <span className="badge text-bg-danger">{value.label}</span>
                : "-",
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
                            { label: "Detail", onClick: () => handleOpenDetail(item), color: "var(--brand-primary-500)" },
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
                emptyText="Belum ada data pelanggaran siswa."
                title="Pelanggaran Siswa"
                searchActions={(
                    <SearchInput
                        placeholder="Cari nama atau NISN..."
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
                headerActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {canCreate && (
                            <ButtonAdd
                                label="Tambah Pelanggaran"
                                onClick={() => setIsFormOpen(true)}
                            />
                        )}
                        <FormSelect
                            value={kategoriId}
                            onChange={handleKategoriChange}
                            options={kategoriOptions}
                            placeholder="Semua kategori"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ width: "12rem" }}
                        />
                    </div>
                )}
                meta={meta}
                onPageChange={(nextPage) => setPage(nextPage)}
                onPageSizeChange={(nextSize) => {
                    setPerPage(nextSize);
                    setPage(1);
                }}
                onSort={(key, direction) => setSortConfig({ key, direction })}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            <PelanggaranSiswaFormModal
                isOpen={isFormOpen}
                onClose={() => setIsFormOpen(false)}
                onSuccess={handleFormSuccess}
            />

            <PelanggaranSiswaDetailModal
                isOpen={isDetailOpen}
                onClose={() => {
                    setIsDetailOpen(false);
                    setSelectedDetail(null);
                }}
                data={selectedDetail}
                loading={isDetailLoading}
                canDelete={canDelete}
                onDeleteHistory={handleDeleteHistory}
            />
        </>
    );
};

export default PelanggaranSiswaPage;
