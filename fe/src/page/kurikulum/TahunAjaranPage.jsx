import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import ActionMenu from "../../components/ActionMenu.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import Modal from "../../components/ui/Modal.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import {
    createTahunAjaran,
    deleteTahunAjaran,
    fetchTahunAjaran,
    searchTahunAjaran,
    updateTahunAjaran,
} from "../../api/kurikulum/apiTahunAjaran.js";

const initialCreateForm = {
    TA: "",
    SEMESTER: "Ganjil",
    STATUS: "Aktif",
};

const initialEditForm = {
    TA: "",
    SEMESTER: "Ganjil",
    STATUS: "Aktif",
};

const SEMESTER_OPTIONS = [
    { value: "Ganjil", label: "1 (Ganjil)" },
    { value: "Genap", label: "2 (Genap)" },
];

const STATUS_OPTIONS = [
    { value: "Aktif", label: "Aktif" },
    { value: "Tidak aktif", label: "Tidak aktif" },
];

const pickValue = (row, keys, fallback = "") => {
    for (const key of keys) {
        const value = row?.[key];
        if (value !== undefined && value !== null && value !== "") {
            return value;
        }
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

const resolveListResponse = (response, fallbackPage, fallbackPerPage) => {
    const payload = response?.data ?? response;

    let list = [];
    let metaSource = null;

    if (Array.isArray(payload?.[0])) {
        list = payload[0];
        metaSource = payload[1] || null;
    } else if (Array.isArray(payload?.data)) {
        list = payload.data;
        metaSource = payload.meta || payload.pagination || null;
    } else if (Array.isArray(payload)) {
        list = payload;
    }

    const normalizedList = Array.isArray(list)
        ? list.filter((row) => row && typeof row === "object")
        : [];

    const normalizedMeta = normalizeMeta(
        metaSource || response?.meta || response?.pagination || null,
        fallbackPage,
        fallbackPerPage,
        normalizedList.length,
    );

    return {
        list: normalizedList,
        meta: normalizedMeta,
    };
};

const getDefaultCreateForm = () => {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Jakarta",
        month: "numeric",
        year: "numeric",
    });
    const parts = formatter.formatToParts(now);
    const month = Number(parts.find((part) => part.type === "month")?.value || now.getMonth() + 1);
    const year = Number(parts.find((part) => part.type === "year")?.value || now.getFullYear());

    const isGanjil = month >= 7;
    const semester = isGanjil ? "Ganjil" : "Genap";
    const ta = isGanjil ? `${year}/${year + 1}` : `${year - 1}/${year}`;

    return {
        TA: ta,
        SEMESTER: semester,
        STATUS: "Aktif",
    };
};

const validateForm = (values) => {
    const nextErrors = {};

    if (!String(values.TA || "").trim()) {
        nextErrors.TA = "Tahun ajaran wajib diisi.";
    }

    if (!String(values.SEMESTER || "").trim()) {
        nextErrors.SEMESTER = "Semester wajib diisi.";
    }

    if (!String(values.STATUS || "").trim()) {
        nextErrors.STATUS = "Status wajib diisi.";
    }

    if (String(values.TA || "").trim() && !/^\d{4}\/\d{4}$/.test(String(values.TA).trim())) {
        nextErrors.TA = "Format tahun ajaran harus YYYY/YYYY.";
    }

    return nextErrors;
};

function TahunAjaranPage() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("");

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showDetailModal, setShowDetailModal] = useState(false);

    const [selectedRow, setSelectedRow] = useState(null);
    const [createForm, setCreateForm] = useState(initialCreateForm);
    const [editForm, setEditForm] = useState(initialEditForm);
    const [createErrors, setCreateErrors] = useState({});
    const [editErrors, setEditErrors] = useState({});

    const userMenus = useMemo(
        () => (Array.isArray(user?.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
        [user],
    );

    const hasMenuAccess = useCallback(
        (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
        [userMenus],
    );

    const canView = hasMenuAccess("ta_read", "Lihat TA", "Lihat Tahun Ajaran");
    const canCreate = hasMenuAccess("ta_create", "Tambah TA");
    const canEdit = hasMenuAccess("ta_update", "Ubah TA");
    const canDelete = hasMenuAccess("ta_delete", "Hapus TA");

    const loadData = useCallback(async (targetPage = 1, targetPerPage = 10, targetKeyword = "", targetStatus = "") => {
        if (!canView) return;

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
            };

            if (targetStatus) {
                params.IS_CURRENT = targetStatus === "Aktif" ? 1 : 0;
            }

            const response = targetKeyword.trim()
                ? await searchTahunAjaran(targetKeyword.trim(), params)
                : await fetchTahunAjaran(params);

            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);

            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data tahun ajaran.";
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [alert, canView]);

    useEffect(() => {
        if (!user || !canView) return;

        const timer = window.setTimeout(() => {
            void loadData(page, perPage, appliedFilter, statusFilter);
        }, 0);

        return () => window.clearTimeout(timer);
    }, [appliedFilter, canView, loadData, page, perPage, statusFilter, user]);

    const resetCreateForm = useCallback(() => {
        setCreateForm(getDefaultCreateForm());
        setCreateErrors({});
    }, []);

    const resetEditForm = useCallback(() => {
        setEditForm(initialEditForm);
        setEditErrors({});
    }, []);

    const openCreateModal = () => {
        resetCreateForm();
        setShowCreateModal(true);
    };

    const openDetailModal = (row) => {
        setSelectedRow(row);
        setShowDetailModal(true);
    };

    const openEditModal = (row) => {
        setSelectedRow(row);
        setEditForm({
            TA: String(pickValue(row, ["TA", "tahun_ajaran", "tahunAjaran"], "")),
            SEMESTER: String(pickValue(row, ["SEMESTER", "semester"], "Ganjil")),
            STATUS: String(
                pickValue(
                    row,
                    ["STATUS", "status", "IS_CURRENT"],
                    pickValue(row, ["IS_CURRENT"], false) ? "Aktif" : "Tidak aktif",
                ),
            ) === "true"
                ? "Aktif"
                : (pickValue(row, ["IS_CURRENT"], false) ? "Aktif" : String(pickValue(row, ["STATUS", "status"], "Tidak aktif"))),
        });
        setEditErrors({});
        setShowEditModal(true);
    };

    const closeCreateModal = () => {
        setShowCreateModal(false);
        resetCreateForm();
    };

    const closeEditModal = () => {
        setShowEditModal(false);
        resetEditForm();
    };

    const closeDetailModal = () => {
        setShowDetailModal(false);
        setSelectedRow(null);
    };

    const handleCreateFieldChange = (field, value) => {
        setCreateForm((prev) => ({ ...prev, [field]: value }));
        if (createErrors[field]) {
            setCreateErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const handleEditFieldChange = (field, value) => {
        setEditForm((prev) => ({ ...prev, [field]: value }));
        if (editErrors[field]) {
            setEditErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const handleSearch = () => {
        const nextKeyword = filterInput.trim();
        setPage(1);
        setAppliedFilter(nextKeyword);
    };

    const handleStatusFilterChange = (value) => {
        setStatusFilter(value);
        setPage(1);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
    };

    const reloadCurrentPage = useCallback(async () => {
        await loadData(page, perPage, appliedFilter, statusFilter);
    }, [appliedFilter, loadData, page, perPage, statusFilter]);

    const handleCreateSubmit = async (event) => {
        event.preventDefault();

        const nextErrors = validateForm(createForm);
        if (Object.keys(nextErrors).length > 0) {
            setCreateErrors(nextErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Tambah",
            message: "Apakah Anda yakin ingin menambahkan data tahun ajaran ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await createTahunAjaran({
                TA: createForm.TA.trim(),
                SEMESTER: createForm.SEMESTER,
                IS_CURRENT: createForm.STATUS === "Aktif",
            });

            alert.success("Data tahun ajaran berhasil ditambahkan.");
            closeCreateModal();
            await reloadCurrentPage();
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menambah data tahun ajaran.";
            if (error?.data?.errors) {
                setCreateErrors(error.data.errors);
            }
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleEditSubmit = async (event) => {
        event.preventDefault();

        if (!selectedRow) return;

        const nextErrors = validateForm(editForm);
        if (Object.keys(nextErrors).length > 0) {
            setEditErrors(nextErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Simpan",
            message: "Apakah Anda yakin ingin menyimpan perubahan data tahun ajaran ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        const tahunAjaranId = pickValue(selectedRow, ["KODE_TA", "kode_ta", "id"], null);
        if (!tahunAjaranId) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await updateTahunAjaran(tahunAjaranId, {
                TA: editForm.TA.trim(),
                SEMESTER: editForm.SEMESTER,
                IS_CURRENT: editForm.STATUS === "Aktif",
            });

            alert.success("Data tahun ajaran berhasil diupdate.");
            closeEditModal();
            await reloadCurrentPage();
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengupdate data tahun ajaran.";
            if (error?.data?.errors) {
                setEditErrors(error.data.errors);
            }
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDelete = async (row) => {
        const tahunAjaranId = pickValue(row, ["KODE_TA", "kode_ta", "id"], null);
        if (!tahunAjaranId) return;

        const confirmed = await alert.confirm({
            title: "Hapus Tahun Ajaran",
            message: `Apakah Anda yakin ingin menghapus tahun ajaran "${pickValue(row, ["TA", "tahun_ajaran", "tahunAjaran"], "-")}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteTahunAjaran(tahunAjaranId);
            alert.success("Data tahun ajaran berhasil dihapus.");
            if (showDetailModal) {
                closeDetailModal();
            }
            await reloadCurrentPage();
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menghapus data tahun ajaran.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const tableRows = useMemo(
        () => items.map((row, index) => ({
            id: pickValue(row, ["KODE_TA", "kode_ta", "id"], `${page}-${index}`),
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            tahunAjaran: pickValue(row, ["TA", "tahun_ajaran", "tahunAjaran"], "-"),
            semester: pickValue(row, ["SEMESTER", "semester"], "-"),
            status: pickValue(row, ["STATUS", "status"], pickValue(row, ["IS_CURRENT"], false) ? "Aktif" : "Tidak aktif"),
            raw: row,
        })),
        [items, meta?.current_page, meta?.per_page, page, perPage],
    );

    const tableColumns = [
        {
            key: "no",
            label: "No",
            align: "center",
            sortable: false,
        },
        {
            key: "tahunAjaran",
            label: "Tahun Ajaran",
            sortable: true,
            render: (value) => value || "-",
        },
        {
            key: "semester",
            label: "Semester",
            align: "center",
            sortable: true,
            render: (value) => value || "-",
        },
        {
            key: "status",
            label: "Status",
            align: "center",
            sortable: true,
            render: (value) => (
                <Badge variant={String(value || "").toLowerCase() === "aktif" ? "success" : "secondary"}>
                    {value || "-"}
                </Badge>
            ),
        },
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
                    ...(canEdit
                        ? [{
                            label: "Ubah",
                            onClick: () => openEditModal(row.raw),
                            color: "var(--brand-secondary-500)",
                        }]
                        : []),
                    ...(canDelete
                        ? [{
                            label: "Hapus",
                            onClick: () => handleDelete(row.raw),
                            color: "var(--text-alert)",
                        }]
                        : []),
                ];

                return (
                    <div onClick={(event) => event.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        },
    ];

    if (loading) {
        return <div className="p-8 text-center text-muted">Memuat...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!canView) {
        return <Navigate to="/403" replace />;
    }

    return (
        <div className="p-0">
            <DataTable
                title="Kelola Tahun Ajaran"
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                emptyText="Data tahun ajaran tidak tersedia."
                searchActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={filterInput}
                            onChange={setFilterInput}
                            onSearch={handleSearch}
                            placeholder="Cari tahun ajaran..."
                            className="w-auto"
                        />
                    </div>
                )}
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            {canCreate ? (
                                <ButtonAdd
                                    label="Tambah Tahun Ajaran"
                                    onClick={openCreateModal}
                                />
                            ) : null}
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                        <FormSelect
                            label={null}
                            value={statusFilter}
                            onChange={(event) => handleStatusFilterChange(event.target.value)}
                            options={STATUS_OPTIONS}
                            placeholder="Semua Status"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ minWidth: "180px" }}
                        />
                    </div>
                    </div>
                }
                meta={meta}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePerPageChange}
            />

            {errorMessage ? (
                <div className="alert alert-danger mt-3 mb-0" role="alert">
                    {errorMessage}
                </div>
            ) : null}

            <Modal
                isOpen={showCreateModal}
                onClose={closeCreateModal}
                title="Tambah Tahun Ajaran"
                subtitle="Masukkan data tahun ajaran baru"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={closeCreateModal}>
                            Batal
                        </Button>
                        <Button type="submit" form="tahun-ajaran-create-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </>
                )}
            >
                <form id="tahun-ajaran-create-form" onSubmit={handleCreateSubmit}>
                    <FormInput
                        label="Tahun Ajaran"
                        name="TA"
                        required
                        value={createForm.TA}
                        onChange={(event) => handleCreateFieldChange("TA", event.target.value.replace(/[^0-9/ ]/g, ""))}
                        placeholder="Contoh: 2025/2026"
                        error={createErrors.TA}
                    />
                    <FormSelect
                        label="Semester"
                        name="SEMESTER"
                        required
                        value={createForm.SEMESTER}
                        onChange={(event) => handleCreateFieldChange("SEMESTER", event.target.value)}
                        options={SEMESTER_OPTIONS}
                        error={createErrors.SEMESTER}
                    />
                    <FormSelect
                        label="Status"
                        name="STATUS"
                        required
                        value={createForm.STATUS}
                        onChange={(event) => handleCreateFieldChange("STATUS", event.target.value)}
                        options={STATUS_OPTIONS}
                        error={createErrors.STATUS}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showEditModal}
                onClose={closeEditModal}
                title="Edit Tahun Ajaran"
                subtitle="Perbarui data tahun ajaran yang sudah ada"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={closeEditModal}>
                            Batal
                        </Button>
                        <Button type="submit" form="tahun-ajaran-edit-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </>
                )}
            >
                <form id="tahun-ajaran-edit-form" onSubmit={handleEditSubmit}>
                    <FormInput
                        label="Tahun Ajaran"
                        name="TA"
                        required
                        value={editForm.TA}
                        onChange={(event) => handleEditFieldChange("TA", event.target.value.replace(/[^0-9/ ]/g, ""))}
                        placeholder="Contoh: 2025/2026"
                        error={editErrors.TA}
                    />
                    <FormSelect
                        label="Semester"
                        name="SEMESTER"
                        required
                        value={editForm.SEMESTER}
                        onChange={(event) => handleEditFieldChange("SEMESTER", event.target.value)}
                        options={SEMESTER_OPTIONS}
                        error={editErrors.SEMESTER}
                    />
                    <FormSelect
                        label="Status"
                        name="STATUS"
                        required
                        value={editForm.STATUS}
                        onChange={(event) => handleEditFieldChange("STATUS", event.target.value)}
                        options={STATUS_OPTIONS}
                        error={editErrors.STATUS}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showDetailModal}
                onClose={closeDetailModal}
                title="Detail Tahun Ajaran"
                subtitle="Ringkasan data tahun ajaran"
                footer={(
                    <>
                        {canDelete && selectedRow ? (
                            <Button type="button" variant="danger" onClick={() => handleDelete(selectedRow)}>
                                Hapus
                            </Button>
                        ) : null}
                        {canEdit && selectedRow ? (
                            <Button
                                type="button"
                                onClick={() => {
                                    const row = selectedRow;
                                    closeDetailModal();
                                    openEditModal(row);
                                }}
                            >
                                Ubah
                            </Button>
                        ) : null}
                        <Button type="button" variant="outline" onClick={closeDetailModal}>
                            Tutup
                        </Button>
                    </>
                )}
            >
                <div className="row g-3">
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <h6 className="mb-3">Informasi Dasar</h6>
                            <div className="d-grid gap-2">
                                <div>
                                    <div className="text-low-emphasis small">Tahun Ajaran</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["TA", "tahun_ajaran", "tahunAjaran"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Semester</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["SEMESTER", "semester"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Status</div>
                                    <Badge variant={String(pickValue(selectedRow, ["STATUS", "status"], pickValue(selectedRow, ["IS_CURRENT"], false) ? "Aktif" : "Tidak aktif")).toLowerCase() === "aktif" ? "success" : "secondary"}>
                                        {pickValue(selectedRow, ["STATUS", "status"], pickValue(selectedRow, ["IS_CURRENT"], false) ? "Aktif" : "Tidak aktif")}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Modal>
        </div>
    );
}

export default TahunAjaranPage;
