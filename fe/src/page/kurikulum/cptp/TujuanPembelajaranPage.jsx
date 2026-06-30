import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, Plus } from "lucide-react";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import FormTextarea from "../../../components/ui/FormTextarea.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import {
    fetchCapaianPembelajaran,
} from "../../../api/kurikulum/apiCapaianPembelajaran.js";
import {
    createTujuanPembelajaran,
    deleteTujuanPembelajaran,
    exportTujuanPembelajaran,
    fetchTujuanPembelajaran,
    searchTujuanPembelajaran,
    updateTujuanPembelajaran,
} from "../../../api/kurikulum/apiTujuanPembelajaran.js";

const initialForm = {
    ID_CAP_PEMB: "",
    DESKRIPSI_TUJUAN_PEMB: "",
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

const getCapaian = (row) => row?.capaianPembelajaran || row?.capaian_pembelajaran || {};

const getCpLabel = (row) => {
    const cp = getCapaian(row);
    const elemen = cp?.ELEMEN_CAP_PEMB || row?.ELEMEN_CAP_PEMB || "";
    const deskripsi = cp?.DESKRIPSI_CAP_PEMB || row?.DESKRIPSI_CAP_PEMB || "";

    if (elemen && deskripsi) return `${elemen} - ${deskripsi}`;
    if (elemen) return elemen;
    if (deskripsi) return deskripsi;
    return row?.ID_CAP_PEMB ? `CP #${row.ID_CAP_PEMB}` : "-";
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

function TujuanPembelajaranPage() {
    const alert = useAlert();
    const { hasMenuAccess } = useMenuAccess();

    const canView = hasMenuAccess("tp_read");
    const canCreate = hasMenuAccess("tp_create");
    const canUpdate = hasMenuAccess("tp_update");
    const canDelete = hasMenuAccess("tp_delete");
    const canExport = hasMenuAccess("tp_export");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [cpOptions, setCpOptions] = useState([]);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [isOptionsLoading, setIsOptionsLoading] = useState(false);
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
                ? await searchTujuanPembelajaran(keyword.trim(), params)
                : await fetchTujuanPembelajaran(params);
            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);

            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.data?.message || error?.message || "Gagal mengambil data tujuan pembelajaran.";
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [alert, canView, resolveListResponse]);

    const loadCpOptions = useCallback(async () => {
        setIsOptionsLoading(true);

        try {
            const response = await fetchCapaianPembelajaran({ page: 1, per_page: 100 });
            const rows = Array.isArray(response?.data) ? response.data : [];

            setCpOptions(rows.map((item) => ({
                value: String(item.ID_CAP_PEMB),
                label: `${item.ELEMEN_CAP_PEMB || "CP"} - ${item.DESKRIPSI_CAP_PEMB || "-"}`,
            })));
        } catch {
            setCpOptions([]);
        } finally {
            setIsOptionsLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadData(1, 10, "");
    }, [loadData]);

    useEffect(() => {
        void loadCpOptions();
    }, [loadCpOptions]);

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
            ID_CAP_PEMB: pickValue(row, ["ID_CAP_PEMB"], "") ? String(pickValue(row, ["ID_CAP_PEMB"], "")) : "",
            DESKRIPSI_TUJUAN_PEMB: pickValue(row, ["DESKRIPSI_TUJUAN_PEMB"], ""),
        });
        setFormErrors({});
        setModalMode("edit");
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.ID_CAP_PEMB) {
            errors.ID_CAP_PEMB = "Capaian Pembelajaran wajib dipilih.";
        }

        if (!formData.DESKRIPSI_TUJUAN_PEMB.trim()) {
            errors.DESKRIPSI_TUJUAN_PEMB = "Deskripsi TP wajib diisi.";
        }

        setFormErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        if (!validateForm()) return;

        const isEdit = modalMode === "edit";
        const id = pickValue(selectedRow, ["ID_TUJUAN_PEMB", "id"], null);

        if (isEdit && !id) return;

        const payload = {
            ID_CAP_PEMB: formData.ID_CAP_PEMB,
            DESKRIPSI_TUJUAN_PEMB: formData.DESKRIPSI_TUJUAN_PEMB,
        };

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            if (isEdit) {
                await updateTujuanPembelajaran(id, payload);
                alert.success("Data TP berhasil diupdate.");
            } else {
                await createTujuanPembelajaran(payload);
                alert.success("Data TP berhasil ditambahkan.");
            }

            closeModal();
            loadData(isEdit ? page : 1, perPage, appliedFilter);
            if (!isEdit) setPage(1);
        } catch (error) {
            const message = error?.data?.message || error?.message || "Gagal menyimpan data TP.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDelete = async (row) => {
        const id = pickValue(row, ["ID_TUJUAN_PEMB", "id"], null);
        const label = pickValue(row, ["DESKRIPSI_TUJUAN_PEMB"], "data ini");
        if (!id) return;

        const confirmed = await alert.confirm({
            title: "Hapus TP",
            message: `Apakah Anda yakin ingin menghapus "${label}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteTujuanPembelajaran(id);
            alert.success("Data TP berhasil dihapus.");
            if (modalMode === "detail") {
                closeModal();
            }
            loadData(page, perPage, appliedFilter);
        } catch (error) {
            const message = error?.data?.message || error?.message || "Gagal menghapus data TP.";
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
            const response = await exportTujuanPembelajaran({
                keyword: appliedFilter || undefined,
            });
            await downloadResponse(response, "Tujuan_Pembelajaran.xlsx");
        } catch (error) {
            const message = error?.message || "Gagal mengunduh data TP.";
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
        id: pickValue(row, ["ID_TUJUAN_PEMB", "id"], `${page}-${index}`),
        no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
        capaianPembelajaran: getCpLabel(row),
        deskripsi: pickValue(row, ["DESKRIPSI_TUJUAN_PEMB"], "-"),
        raw: row,
    })), [items, meta?.current_page, meta?.per_page, page, perPage]);

    const tableColumns = [
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "capaianPembelajaran", label: "Capaian Pembelajaran", sortable: true, render: (value) => value || "-" },
        { key: "deskripsi", label: "Deskripsi TP", sortable: true, render: (value) => value || "-" },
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
                Anda tidak memiliki akses untuk melihat Tujuan Pembelajaran.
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
                title="Tujuan Pembelajaran"
                emptyText="Data tujuan pembelajaran tidak tersedia."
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
                            placeholder="Cari TP..."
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
                                        Tambah TP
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
                title={isFormModal ? (modalMode === "edit" ? "Edit TP" : "Tambah TP") : "Detail TP"}
                subtitle="Kelola tujuan pembelajaran"
                size="lg"
                footer={isFormModal ? (
                    <>
                        <Button type="button" variant="outline" onClick={closeModal} disabled={isActionLoading}>
                            Batal
                        </Button>
                        <Button type="submit" form="tp-form" disabled={isActionLoading || isOptionsLoading}>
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
                    <form id="tp-form" onSubmit={handleSubmit}>
                        <FormSelect
                            label="Capaian Pembelajaran"
                            value={formData.ID_CAP_PEMB}
                            onChange={(event) => setFormData((prev) => ({ ...prev, ID_CAP_PEMB: event.target.value }))}
                            options={cpOptions}
                            placeholder={isOptionsLoading ? "Memuat CP..." : "Pilih capaian pembelajaran"}
                            error={formErrors.ID_CAP_PEMB}
                            disabled={isOptionsLoading}
                            required
                        />
                        <FormTextarea
                            label="Deskripsi TP"
                            value={formData.DESKRIPSI_TUJUAN_PEMB}
                            onChange={(event) => setFormData((prev) => ({ ...prev, DESKRIPSI_TUJUAN_PEMB: event.target.value }))}
                            placeholder="Masukkan deskripsi tujuan pembelajaran"
                            error={formErrors.DESKRIPSI_TUJUAN_PEMB}
                            required
                            rows={5}
                        />
                    </form>
                ) : (
                    <div className="border rounded-3 p-3">
                        <div className="mb-3">
                            <div className="text-low-emphasis small">Capaian Pembelajaran</div>
                            <div className="fw-semibold">{selectedRow ? getCpLabel(selectedRow) : "-"}</div>
                        </div>
                        <div>
                            <div className="text-low-emphasis small">Deskripsi TP</div>
                            <div className="fw-semibold">{pickValue(selectedRow, ["DESKRIPSI_TUJUAN_PEMB"], "-")}</div>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    );
}

export default TujuanPembelajaranPage;
