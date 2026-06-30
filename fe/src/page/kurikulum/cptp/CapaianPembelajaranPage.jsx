import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Plus } from "lucide-react";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormInput from "../../../components/ui/FormInput.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import {
    createCapaianPembelajaran,
    deleteCapaianPembelajaran,
    exportCapaianPembelajaran,
    fetchCapaianPembelajaran,
    searchCapaianPembelajaran,
    updateCapaianPembelajaran,
} from "../../../api/kurikulum/apiCapaianPembelajaran.js";

const initialForm = {
    ELEMEN_CAP_PEMB: "",
    DESKRIPSI_CAP_PEMB: "",
};

const pickValue = (row, keys, fallback = "") => {
    for (const key of keys) {
        const value = row?.[key];
        if (value !== undefined && value !== null && value !== "") return value;
    }
    return fallback;
};

const normalizeMeta = (meta, fallbackPage, fallbackPerPage, totalFallback) => {
    if (!meta) return null;

    return {
        current_page: meta.current_page ?? meta.currentPage ?? meta.page ?? fallbackPage,
        per_page: meta.per_page ?? meta.perPage ?? fallbackPerPage,
        last_page: meta.last_page ?? meta.lastPage ?? meta.pages ?? 1,
        total: meta.total ?? totalFallback ?? 0,
    };
};

const downloadResponse = async (response, filename) => {
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

function CapaianPembelajaranPage() {
    const alert = useAlert();
    const { hasMenuAccess } = useMenuAccess();

    const canView = hasMenuAccess("cp_read");
    const canCreate = hasMenuAccess("cp_create");
    const canUpdate = hasMenuAccess("cp_update");
    const canDelete = hasMenuAccess("cp_delete");
    const canExport = hasMenuAccess("cp_export");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [filterInput, setFilterInput] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");

    const [modalMode, setModalMode] = useState(null);
    const [selectedRow, setSelectedRow] = useState(null);
    const [formData, setFormData] = useState(initialForm);
    const [formErrors, setFormErrors] = useState({});

    const resolveListResponse = useCallback((response, fallbackPage, fallbackPerPage) => {
        const list = Array.isArray(response?.data) ? response.data : [];

        return {
            list,
            meta: normalizeMeta(response?.meta || response?.pagination || null, fallbackPage, fallbackPerPage, list.length),
        };
    }, []);

    const loadData = useCallback(async (targetPage = 1, targetPerPage = 10, keyword = "") => {
        if (!canView) return;

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = { page: targetPage, per_page: targetPerPage };
            const response = keyword.trim()
                ? await searchCapaianPembelajaran(keyword.trim(), params)
                : await fetchCapaianPembelajaran(params);
            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);

            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.data?.message || error?.message || "Gagal mengambil data capaian pembelajaran.";
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [alert, canView, resolveListResponse]);

    useEffect(() => {
        void loadData(1, 10, "");
    }, [loadData]);

    const resetForm = () => {
        setFormData(initialForm);
        setFormErrors({});
    };

    const closeModal = () => {
        setModalMode(null);
        setSelectedRow(null);
        resetForm();
    };

    const openCreateModal = () => {
        setSelectedRow(null);
        resetForm();
        setModalMode("create");
    };

    const openDetailModal = (row) => {
        setSelectedRow(row);
        setModalMode("detail");
    };

    const openEditModal = (row) => {
        setSelectedRow(row);
        setFormData({
            ELEMEN_CAP_PEMB: pickValue(row, ["ELEMEN_CAP_PEMB"], ""),
            DESKRIPSI_CAP_PEMB: pickValue(row, ["DESKRIPSI_CAP_PEMB"], ""),
        });
        setFormErrors({});
        setModalMode("edit");
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.ELEMEN_CAP_PEMB.trim()) {
            errors.ELEMEN_CAP_PEMB = "Elemen CP wajib diisi.";
        }

        if (!formData.DESKRIPSI_CAP_PEMB.trim()) {
            errors.DESKRIPSI_CAP_PEMB = "Deskripsi CP wajib diisi.";
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!validateForm()) return;

        const isEdit = modalMode === "edit";
        const id = pickValue(selectedRow, ["ID_CAP_PEMB", "id"], null);

        if (isEdit && !id) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            if (isEdit) {
                await updateCapaianPembelajaran(id, formData);
                alert.success("Data CP berhasil diupdate.");
            } else {
                await createCapaianPembelajaran(formData);
                alert.success("Data CP berhasil ditambahkan.");
            }

            closeModal();
            loadData(isEdit ? page : 1, perPage, appliedFilter);
            if (!isEdit) setPage(1);
        } catch (error) {
            const message = error?.data?.message || error?.message || "Gagal menyimpan data CP.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDelete = async (row) => {
        const id = pickValue(row, ["ID_CAP_PEMB", "id"], null);
        const label = pickValue(row, ["ELEMEN_CAP_PEMB"], "data ini");
        if (!id) return;

        const confirmed = await alert.confirm({
            title: "Hapus CP",
            message: `Apakah Anda yakin ingin menghapus "${label}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteCapaianPembelajaran(id);
            alert.success("Data CP berhasil dihapus.");
            if (modalMode === "detail") {
                closeModal();
            }
            loadData(page, perPage, appliedFilter);
        } catch (error) {
            const message = error?.data?.message || error?.message || "Gagal menghapus data CP.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleExport = async () => {
        if (!canExport) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            const response = await exportCapaianPembelajaran({
                keyword: appliedFilter || undefined,
            });
            await downloadResponse(response, "Capaian_Pembelajaran.xlsx");
        } catch (error) {
            const message = error?.message || "Gagal mengunduh data CP.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleSearch = () => {
        const keyword = filterInput.trim();
        setPage(1);
        setAppliedFilter(keyword);
        loadData(1, perPage, keyword);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
        loadData(nextPage, perPage, appliedFilter);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
        loadData(1, nextPerPage, appliedFilter);
    };

    const tableRows = useMemo(() => items.map((row, index) => ({
        id: pickValue(row, ["ID_CAP_PEMB", "id"], `${page}-${index}`),
        no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
        elemen: pickValue(row, ["ELEMEN_CAP_PEMB"], "-"),
        deskripsi: pickValue(row, ["DESKRIPSI_CAP_PEMB"], "-"),
        raw: row,
    })), [items, meta?.current_page, meta?.per_page, page, perPage]);

    const tableColumns = [
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "elemen", label: "Elemen CP", sortable: true, render: (value) => value || "-" },
        { key: "deskripsi", label: "Deskripsi CP", sortable: true, render: (value) => value || "-" },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const actions = [
                    {
                        label: "Detail",
                        onClick: () => openDetailModal(row.raw),
                        color: "var(--brand-primary-500)",
                    },
                    ...(canUpdate ? [{
                        label: "Edit",
                        onClick: () => openEditModal(row.raw),
                        color: "var(--brand-secondary-500)",
                    }] : []),
                    ...(canDelete ? [{
                        label: "Hapus",
                        onClick: () => handleDelete(row.raw),
                        color: "var(--error)",
                    }] : []),
                ];

                return (
                    <div onClick={(event) => event.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        },
    ];

    if (!canView) {
        return (
            <div className="alert alert-danger mb-0">
                Anda tidak memiliki akses untuk melihat Capaian Pembelajaran.
            </div>
        );
    }

    const isFormModal = modalMode === "create" || modalMode === "edit";

    return (
        <div className="p-0">
            <DataTable
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                title="Capaian Pembelajaran"
                emptyText="Data capaian pembelajaran tidak tersedia."
                searchActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={filterInput}
                            onChange={(value) => {
                                setFilterInput(value);
                                if (value === "") {
                                    setPage(1);
                                    setAppliedFilter("");
                                    loadData(1, perPage, "");
                                }
                            }}
                            onSearch={handleSearch}
                            placeholder="Cari CP..."
                            className="w-auto"
                        />
                    </div>
                )}
                headerActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            {canExport ? (
                                <Button type="button" variant="outline" size="sm" onClick={handleExport} disabled={isActionLoading}>
                                    <span className="d-inline-flex align-items-center">
                                        <Download size={16} className="me-2" />
                                        Unduh
                                    </span>
                                </Button>
                            ) : null}
                            {canCreate ? (
                                <Button type="button" variant="primary" size="sm" onClick={openCreateModal}>
                                    <span className="d-inline-flex align-items-center">
                                        <Plus size={16} className="me-2" />
                                        Tambah CP
                                    </span>
                                </Button>
                            ) : null}
                        </div>
                    </div>
                )}
                meta={meta}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePerPageChange}
                onRowClick={(row) => openDetailModal(row.raw)}
            />

            {errorMessage ? (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {errorMessage}
                </div>
            ) : null}

            <Modal
                isOpen={Boolean(modalMode)}
                onClose={closeModal}
                title={isFormModal ? (modalMode === "edit" ? "Edit CP" : "Tambah CP") : "Detail CP"}
                subtitle="Kelola capaian pembelajaran"
                size="lg"
                footer={isFormModal ? (
                    <>
                        <Button type="button" variant="outline" onClick={closeModal} disabled={isActionLoading}>
                            Batal
                        </Button>
                        <Button type="submit" form="cp-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </>
                ) : (
                    <>
                        {canDelete && selectedRow ? (
                            <Button type="button" variant="danger" onClick={() => handleDelete(selectedRow)} disabled={isActionLoading}>
                                Hapus
                            </Button>
                        ) : null}
                        {canUpdate && selectedRow ? (
                            <Button type="button" onClick={() => openEditModal(selectedRow)} disabled={isActionLoading}>
                                Ubah
                            </Button>
                        ) : null}
                        <Button type="button" variant="outline" onClick={closeModal} disabled={isActionLoading}>
                            Tutup
                        </Button>
                    </>
                )}
            >
                {isFormModal ? (
                    <form id="cp-form" onSubmit={handleSubmit}>
                        <FormInput
                            label="Elemen CP"
                            value={formData.ELEMEN_CAP_PEMB}
                            onChange={(event) => setFormData((prev) => ({ ...prev, ELEMEN_CAP_PEMB: event.target.value }))}
                            placeholder="Masukkan elemen capaian pembelajaran"
                            error={formErrors.ELEMEN_CAP_PEMB}
                            required
                            maxLength={254}
                        />
                        <FormTextarea
                            label="Deskripsi CP"
                            value={formData.DESKRIPSI_CAP_PEMB}
                            onChange={(event) => setFormData((prev) => ({ ...prev, DESKRIPSI_CAP_PEMB: event.target.value }))}
                            placeholder="Masukkan deskripsi capaian pembelajaran"
                            error={formErrors.DESKRIPSI_CAP_PEMB}
                            required
                            rows={5}
                        />
                    </form>
                ) : (
                    <div className="border rounded-3 p-3">
                        <div className="mb-3">
                            <div className="text-low-emphasis small">Elemen CP</div>
                            <div className="fw-semibold">{pickValue(selectedRow, ["ELEMEN_CAP_PEMB"], "-")}</div>
                        </div>
                        <div>
                            <div className="text-low-emphasis small">Deskripsi CP</div>
                            <div className="fw-semibold">{pickValue(selectedRow, ["DESKRIPSI_CAP_PEMB"], "-")}</div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default CapaianPembelajaranPage;
