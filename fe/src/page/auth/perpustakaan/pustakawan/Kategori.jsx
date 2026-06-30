import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Plus } from "lucide-react";
import { showPerpustakaanAlert } from "../../../../utils/perpustakaan/sweetalert.js";

import ActionButton from "../../../../components/perpustakaan/ui/ActionButton.jsx";
import KategoriCreateModal from "../../../../components/perpustakaan/pustakawan/kategori/KategoriCreateModal.jsx";
import KategoriTable from "../../../../components/perpustakaan/pustakawan/kategori/KategoriTable.jsx";
import KategoriUpdateModal from "../../../../components/perpustakaan/pustakawan/kategori/KategoriUpdateModal.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import {
    createKategoriBuku,
    deleteKategoriBuku,
    getKategoriBuku,
    updateKategoriBuku,
} from "../../../../api/perpustakaan/kategori-api.js";
import {
    buildKategoriPayload,
    formFromKategoriRow,
    getKategoriValidationMessage,
    initialKategoriForm,
    mapKategoriRow,
} from "../../../../utils/perpustakaan/kategori/kategori.js";

const showKategoriConfirm = showPerpustakaanAlert;

const pageVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.45, ease: "easeOut", staggerChildren: 0.08 },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] },
    },
};

function Kategori() {
    const [filters, setFilters] = useState({
        search: "",
        status: "",
        page: 1,
        per_page: 10,
    });
    const [searchInput, setSearchInput] = useState("");
    const [rows, setRows] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [loadError, setLoadError] = useState("");
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isUpdateOpen, setIsUpdateOpen] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);
    const [form, setForm] = useState(initialKategoriForm);
    const [formError, setFormError] = useState("");
    const [validationErrors, setValidationErrors] = useState({});
    const [isSubmitting, setIsSubmitting] = useState(false);

    const fetchKategori = useCallback(async () => {
        setIsLoading(true);
        setLoadError("");

        try {
            const data = await getKategoriBuku({
                search: filters.search,
                include_inactive: 1,
            });

            setRows(data.map(mapKategoriRow));
        } catch (error) {
            console.error("Gagal mengambil data kategori buku:", error);
            setLoadError(error.message || "Gagal mengambil data kategori buku.");
            setRows([]);
        } finally {
            setIsLoading(false);
        }
    }, [filters.search]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchKategori();
    }, [fetchKategori]);

    const filteredRows = useMemo(() => {
        return rows.filter((row) => {
            if (filters.status === "aktif") return !row.isDelete;
            if (filters.status === "tidak_aktif") return row.isDelete;

            return true;
        });
    }, [filters.status, rows]);

    const resetFormState = () => {
        setForm(initialKategoriForm);
        setFormError("");
        setValidationErrors({});
        setSelectedRow(null);
    };

    const handleFormChange = (field, value) => {
        setFormError("");
        setValidationErrors((current) => ({
            ...current,
            [field]: undefined,
            [field.toUpperCase()]: undefined,
        }));
        setForm((currentForm) => ({
            ...currentForm,
            [field]: value,
        }));
    };

    const handleOpenCreate = () => {
        resetFormState();
        setIsCreateOpen(true);
    };

    const handleOpenUpdate = (row) => {
        setSelectedRow(row);
        setForm(formFromKategoriRow(row));
        setFormError("");
        setValidationErrors({});
        setIsUpdateOpen(true);
    };

    const handleCloseCreate = () => {
        if (isSubmitting) return;

        setIsCreateOpen(false);
        resetFormState();
    };

    const handleCloseUpdate = () => {
        if (isSubmitting) return;

        setIsUpdateOpen(false);
        resetFormState();
    };

    const handleCreateSubmit = async (event) => {
        event.preventDefault();

        const payload = buildKategoriPayload(form);
        const message = getKategoriValidationMessage(payload);

        if (message) {
            setFormError(message);
            return;
        }

        const result = await showKategoriConfirm({
            icon: "question",
            title: "Tambah kategori buku?",
            text: `Kategori ${payload.NO_KATEGORI_BUKU} akan disimpan.`,
            showCancelButton: true,
            confirmButtonText: "Ya, simpan",
            cancelButtonText: "Batal",
            confirmButtonColor: "#2563eb",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        setIsSubmitting(true);
        setFormError("");
        setValidationErrors({});

        try {
            await createKategoriBuku(payload);
            setIsCreateOpen(false);
            resetFormState();
            await fetchKategori();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Kategori buku berhasil ditambahkan.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            setValidationErrors(error.data || {});
            setFormError(error.message || "Gagal menambahkan kategori buku.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdateSubmit = async (event) => {
        event.preventDefault();

        if (!selectedRow?.idRefKoleksi) return;

        const payload = buildKategoriPayload(form);
        const message = getKategoriValidationMessage(payload);

        if (message) {
            setFormError(message);
            return;
        }

        const result = await showKategoriConfirm({
            icon: "question",
            title: "Simpan perubahan?",
            text: `Kategori ${selectedRow.noKategoriBuku} akan diperbarui.`,
            showCancelButton: true,
            confirmButtonText: "Ya, simpan",
            cancelButtonText: "Batal",
            confirmButtonColor: "#2563eb",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        setIsSubmitting(true);
        setFormError("");
        setValidationErrors({});

        try {
            await updateKategoriBuku(selectedRow.idRefKoleksi, payload);
            setIsUpdateOpen(false);
            resetFormState();
            await fetchKategori();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Kategori buku berhasil diperbarui.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            setValidationErrors(error.data || {});
            setFormError(error.message || "Gagal memperbarui kategori buku.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (row) => {
        const result = await showKategoriConfirm({
            icon: "warning",
            title: "Hapus kategori buku?",
            text: `Kategori ${row.noKategoriBuku} akan dihapus permanen.`,
            showCancelButton: true,
            confirmButtonText: "Ya, hapus",
            cancelButtonText: "Batal",
            confirmButtonColor: "#dc2626",
            cancelButtonColor: "#6b7280",
        });

        if (!result.isConfirmed) return;

        try {
            await deleteKategoriBuku(row.idRefKoleksi);
            await fetchKategori();

            await showPerpustakaanAlert({
                icon: "success",
                title: "Berhasil",
                text: "Kategori buku berhasil dihapus.",
                confirmButtonColor: "#2563eb",
            });
        } catch (error) {
            await showPerpustakaanAlert({
                icon: "error",
                title: "Gagal",
                text: error.message || "Gagal menghapus kategori buku.",
                confirmButtonColor: "#dc2626",
            });
        }
    };

    const handleTableAction = (action, row) => {
        if (action === "edit") {
            handleOpenUpdate(row);
            return;
        }

        if (action === "delete") {
            handleDelete(row);
        }
    };

    return (
        <motion.main
            className="flex-1 p-0 font-roboto"
            initial="hidden"
            animate="visible"
            variants={pageVariants}
        >
            {loadError && (
                <motion.div
                    className="mb-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700"
                    variants={itemVariants}
                >
                    {loadError}
                </motion.div>
            )}

            <motion.div variants={itemVariants}>
                <KategoriTable
                    data={filteredRows}
                    isLoading={isLoading}
                    onAction={handleTableAction}
                    title="Data Kategori Buku"
                    searchActions={(
                        <div className="w-full sm:w-64">
                            <SearchInput
                                value={searchInput}
                                onChange={(event) => {
                                    const value = event.target.value;

                                    setSearchInput(value);

                                    if (value === "") {
                                        setFilters((current) => ({
                                            ...current,
                                            search: "",
                                            page: 1,
                                        }));
                                    }
                                }}
                                onSearch={(value) => setFilters((current) => ({
                                    ...current,
                                    search: String(value ?? "").trim(),
                                    page: 1,
                                }))}
                                placeholder="Cari nomor kategori / deskripsi..."
                            />
                        </div>
                    )}
                    headerActions={(
                        <div className="flex w-full flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                        <ActionButton
                            text="Tambah Kategori"
                            icon={Plus}
                            color="blue"
                            onClick={handleOpenCreate}
                            className="!h-9 !min-h-0 !w-full !px-3 !py-0 !text-[12px] sm:!text-[13px] lg:!h-10 lg:!w-auto lg:min-w-[170px] lg:!px-4 lg:!text-[14px]"
                        />

                        <select
                            value={filters.status}
                            onChange={(event) => setFilters((current) => ({
                                ...current,
                                status: event.target.value,
                                page: 1,
                            }))}
                            className="h-9 w-full rounded border border-slate-300 bg-slate-50 px-3 !pr-10 font-roboto text-[13px] text-slate-900 outline-none transition focus:border-[#265F9C] focus:bg-white focus:ring-2 focus:ring-[#265F9C]/20 lg:w-[190px] lg:shrink-0"
                            style={{
                                backgroundPosition: "right 0.75rem center",
                                backgroundSize: "16px 12px",
                                cursor: "pointer",
                            }}
                        >
                            <option value="">Semua Status</option>
                            <option value="aktif">Aktif</option>
                            <option value="tidak_aktif">Tidak Aktif</option>
                        </select>
                        </div>
                    )}
                />
            </motion.div>

            <KategoriCreateModal
                isOpen={isCreateOpen}
                form={form}
                errorMessage={formError}
                validationErrors={validationErrors}
                isSubmitting={isSubmitting}
                onChange={handleFormChange}
                onClose={handleCloseCreate}
                onSubmit={handleCreateSubmit}
            />

            <KategoriUpdateModal
                isOpen={isUpdateOpen}
                form={form}
                errorMessage={formError}
                validationErrors={validationErrors}
                isSubmitting={isSubmitting}
                onChange={handleFormChange}
                onClose={handleCloseUpdate}
                onSubmit={handleUpdateSubmit}
            />
        </motion.main>
    );
}

export default Kategori;
