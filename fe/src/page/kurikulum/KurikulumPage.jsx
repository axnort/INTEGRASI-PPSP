import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import ActionMenu from "../../components/ActionMenu.jsx";
import Badge from "../../components/ui/Badge.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import Modal from "../../components/ui/Modal.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import {
    createKurikulum,
    deleteKurikulum,
    exportKurikulum,
    fetchKurikulum,
    searchKurikulum,
    updateKurikulum,
    validateKurikulum,
} from "../../api/kurikulum/apiKurikulum.js";
import { useMenuAccess } from "../../utils/hasMenuAccess.js";
import { Plus } from "lucide-react";

const initialCreateForm = {
    NAMA_KURIKULUM: "",
    NO_SK_PENETAPAN: "",
    STATUS_KURIKULUM: "Menunggu Verifikasi",
};

const initialEditForm = {
    NAMA_KURIKULUM: "",
    NO_SK_PENETAPAN: "",
    STATUS_KURIKULUM: "Aktif",
};

const STATUS_KURIKULUM_OPTIONS = [
    { value: "Menunggu Verifikasi", label: "Menunggu Verifikasi" },
    { value: "Aktif", label: "Aktif" },
    { value: "Tidak Aktif", label: "Tidak aktif" },
    { value: "Ditolak", label: "Ditolak" },
    { value: "Terverifikasi", label: "Terverifikasi" },
];

const STATUS_MENUNGGU_VERIFIKASI = "Menunggu Verifikasi";
const STATUS_DITOLAK = "Ditolak";
const STATUS_TERVERIFIKASI = "Terverifikasi";
const STATUS_AKTIF = "Aktif";
const STATUS_TIDAK_AKTIF = "Tidak Aktif";

const CREATE_STATUS_OPTIONS = [
    { value: STATUS_MENUNGGU_VERIFIKASI, label: STATUS_MENUNGGU_VERIFIKASI },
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

const getBadgeVariant = (status, type = "kurikulum") => {
    const normalized = String(status || "").toLowerCase();

    switch (normalized) {
        case "aktif":
        case "terverifikasi":
            return "success";
        case "tidak aktif":
            return "secondary";
        case "ditolak":
            return "danger";
        case "menunggu verifikasi":
            return "warning";
        default:
            return "secondary";
    }
};

const normalizeStatus = (status) => String(status || "").trim().toLowerCase();

const getRowStatus = (row) => pickValue(row, ["STATUS_KURIKULUM", "status_kurikulum"], "");

const isSubmissionEditableStatus = (status) => {
    const normalized = normalizeStatus(status);
    return normalized === "menunggu verifikasi" || normalized === "ditolak";
};

const isActivationStatus = (status) => {
    const normalized = normalizeStatus(status);
    return normalized === "terverifikasi" || normalized === "aktif" || normalized === "tidak aktif";
};

const isWaitingVerificationStatus = (status) => normalizeStatus(status) === "menunggu verifikasi";

const canEditStatus = (status) => isSubmissionEditableStatus(status) || isActivationStatus(status);

const canDownloadStatus = (status) => Boolean(normalizeStatus(status)) && !isSubmissionEditableStatus(status);

const getEditStatusOptions = (status) => {
    if (isActivationStatus(status)) {
        return [
            { value: STATUS_AKTIF, label: STATUS_AKTIF },
            { value: STATUS_TIDAK_AKTIF, label: "Tidak aktif" },
        ];
    }

    return [
        { value: STATUS_MENUNGGU_VERIFIKASI, label: STATUS_MENUNGGU_VERIFIKASI },
    ];
};

const collectRoleNames = (user) => {
    const names = [];

    if (Array.isArray(user?.jabatan_roles)) {
        user.jabatan_roles.forEach((role) => {
            names.push(role?.deskripsi_jabatan, role?.DESKRIPSI_JABATAN, role?.name);
        });
    }

    if (Array.isArray(user?.jabatan)) {
        user.jabatan.forEach((role) => {
            names.push(role?.deskripsi_jabatan, role?.DESKRIPSI_JABATAN, role?.name);
        });
    }

    names.push(
        user?.jabatan_aktif?.deskripsi_jabatan,
        user?.jabatan_aktif?.DESKRIPSI_JABATAN,
        user?.jabatan_fungsional,
        user?.role,
    );

    return names.filter(Boolean).map((name) => String(name).toLowerCase());
};

function KurikulumPage() {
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

    const { hasMenuAccess } = useMenuAccess();

    const canView = hasMenuAccess("kurikulum_read", "Lihat Kurikulum");
    const canCreate = hasMenuAccess("kurikulum_create", "Tambah Kurikulum");
    const canEdit = hasMenuAccess("kurikulum_update", "Ubah Kurikulum");
    const canDelete = hasMenuAccess("kurikulum_delete", "Hapus Kurikulum");
    const canDownload = hasMenuAccess("kurikulum_export", "export_kurikulum", "Unduh Kurikulum");
    const hasValidateAccess = hasMenuAccess("kurikulum_validate", "Validasi Kurikulum", "Verifikasi Kurikulum");
    const isKepsekRole = collectRoleNames(user).some((roleName) => (
        roleName.includes("kepala sekolah") || roleName.includes("kepsek")
    ));
    const canValidate = hasValidateAccess || (isKepsekRole && canView);
    const isValidatorMode = isKepsekRole || (canValidate && !canCreate && !canEdit && !canDelete);
    const canViewPage = canView || canValidate;

    const resolveListResponse = useCallback((response, fallbackPage, fallbackPerPage) => {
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
    }, []);

    const loadData = useCallback(async (targetPage = 1, targetPerPage = 10, targetKeyword = "", targetStatus = "") => {
        if (!canViewPage) return;

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
            };

            if (targetStatus) {
                params.STATUS_KURIKULUM = targetStatus;
            }

            const response = targetKeyword.trim()
                ? await searchKurikulum(targetKeyword.trim(), params)
                : await fetchKurikulum(params);

            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);

            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data kurikulum.";
            setItems([]);
            setMeta(null);
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsLoading(false);
        }
    }, [alert, canViewPage, resolveListResponse]);

    useEffect(() => {
        if (user && canViewPage) {
            let cancelled = false;

            const run = async () => {
                if (cancelled) return;
                await loadData(1, 10, "", "");
            };

            void run();

            return () => {
                cancelled = true;
            };
        }
    }, [canViewPage, loadData, user]);

    const resetCreateForm = useCallback(() => {
        setCreateForm(initialCreateForm);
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
        const status = getRowStatus(row);
        const normalizedStatus = normalizeStatus(status);
        const nextStatus = isActivationStatus(status)
            ? (normalizedStatus === "tidak aktif" ? STATUS_TIDAK_AKTIF : STATUS_AKTIF)
            : STATUS_MENUNGGU_VERIFIKASI;

        setSelectedRow(row);
        setEditForm({
            NAMA_KURIKULUM: pickValue(row, ["NAMA_KURIKULUM", "nama_kurikulum"], ""),
            NO_SK_PENETAPAN: pickValue(row, ["NO_SK_PENETAPAN", "no_sk_penetapan"], ""),
            STATUS_KURIKULUM: nextStatus,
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

    const validateForm = (values, requiredFields) => {
        const nextErrors = {};

        requiredFields.forEach(({ key, label }) => {
            if (!String(values[key] || "").trim()) {
                nextErrors[key] = `${label} wajib diisi.`;
            }
        });

        return nextErrors;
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
        loadData(1, perPage, nextKeyword, statusFilter);
    };

    const handleStatusFilterChange = (value) => {
        setStatusFilter(value);
        setPage(1);
        loadData(1, perPage, appliedFilter, value);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
        loadData(1, nextPerPage, appliedFilter, statusFilter);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
        loadData(nextPage, perPage, appliedFilter, statusFilter);
    };

    const handleCreateSubmit = async (event) => {
        event.preventDefault();

        const nextErrors = validateForm(createForm, [
            { key: "NAMA_KURIKULUM", label: "Nama kurikulum" },
            { key: "NO_SK_PENETAPAN", label: "No SK penetapan" },
        ]);

        if (Object.keys(nextErrors).length > 0) {
            setCreateErrors(nextErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Tambah",
            message: "Apakah Anda yakin ingin menambahkan data kurikulum ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await createKurikulum({
                NAMA_KURIKULUM: createForm.NAMA_KURIKULUM.trim(),
                NO_SK_PENETAPAN: createForm.NO_SK_PENETAPAN.trim(),
                STATUS_KURIKULUM: STATUS_MENUNGGU_VERIFIKASI,
            });

            alert.success("Data kurikulum berhasil ditambahkan.");
            closeCreateModal();
            loadData(page, perPage, appliedFilter, statusFilter);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menambah data kurikulum.";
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

        const nextErrors = validateForm(editForm, [
            { key: "NAMA_KURIKULUM", label: "Nama kurikulum" },
            { key: "NO_SK_PENETAPAN", label: "No SK penetapan" },
            { key: "STATUS_KURIKULUM", label: "Status kurikulum" },
        ]);

        if (Object.keys(nextErrors).length > 0) {
            setEditErrors(nextErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Simpan",
            message: "Apakah Anda yakin ingin menyimpan perubahan data kurikulum ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        const kurikulumId = pickValue(selectedRow, ["ID_KURIKULUM", "id_kurikulum", "id"], null);
        if (!kurikulumId) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await updateKurikulum(kurikulumId, {
                NAMA_KURIKULUM: editForm.NAMA_KURIKULUM.trim(),
                NO_SK_PENETAPAN: editForm.NO_SK_PENETAPAN.trim(),
                STATUS_KURIKULUM: editForm.STATUS_KURIKULUM,
            });

            alert.success("Data kurikulum berhasil diupdate.");
            closeEditModal();
            loadData(page, perPage, appliedFilter, statusFilter);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengupdate data kurikulum.";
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
        const kurikulumId = pickValue(row, ["ID_KURIKULUM", "id_kurikulum", "id"], null);
        if (!kurikulumId) return;

        const confirmed = await alert.confirm({
            title: "Hapus Kurikulum",
            message: `Apakah Anda yakin ingin menghapus data kurikulum "${pickValue(row, ["NAMA_KURIKULUM", "nama_kurikulum"], "-")}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteKurikulum(kurikulumId);
            alert.success("Data kurikulum berhasil dihapus.");
            if (showDetailModal) {
                closeDetailModal();
            }
            loadData(page, perPage, appliedFilter, statusFilter);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menghapus data kurikulum.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleValidate = async (row, action) => {
        if (!canValidate) {
            alert.warning("Anda tidak memiliki akses untuk memvalidasi kurikulum.");
            return;
        }

        const kurikulumId = pickValue(row, ["ID_KURIKULUM", "id_kurikulum", "id"], null);
        if (!kurikulumId) return;

        const isReject = action === "reject";
        const confirmed = await alert.confirm({
            title: isReject ? "Tolak Kurikulum" : "Verifikasi Kurikulum",
            message: isReject
                ? `Apakah Anda yakin ingin menolak kurikulum "${pickValue(row, ["NAMA_KURIKULUM", "nama_kurikulum"], "-")}"?`
                : `Apakah Anda yakin ingin memverifikasi kurikulum "${pickValue(row, ["NAMA_KURIKULUM", "nama_kurikulum"], "-")}"?`,
            confirmText: isReject ? "Ya, tolak" : "Ya, verifikasi",
            confirmClassName: isReject ? "btn-danger" : "btn-primary",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await validateKurikulum(kurikulumId, {
                STATUS_KURIKULUM: isReject ? STATUS_DITOLAK : STATUS_TERVERIFIKASI,
            });

            alert.success(isReject ? "Kurikulum berhasil ditolak." : "Kurikulum berhasil diverifikasi.");
            if (showDetailModal) {
                closeDetailModal();
            }
            loadData(page, perPage, appliedFilter, statusFilter);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal memvalidasi kurikulum.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleExport = async (row) => {
        if (!canDownload) {
            alert.warning("Anda tidak memiliki akses untuk mengunduh kurikulum.");
            return;
        }

        const kurikulumId = pickValue(row, ["ID_KURIKULUM", "id_kurikulum", "id"], null);
        const kurikulumName = pickValue(row, ["NAMA_KURIKULUM", "nama_kurikulum"], "export");

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            const response = await exportKurikulum({
                ID_KURIKULUM: kurikulumId,
                NAMA_KURIKULUM: kurikulumName,
                STATUS_KURIKULUM: pickValue(row, ["STATUS_KURIKULUM", "status_kurikulum"], ""),
            });

            const contentDisposition = response.headers.get("content-disposition") || "";
            const utf8Match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);
            const plainMatch = contentDisposition.match(/filename="?([^"]+)"?/i);
            const serverFilename = utf8Match?.[1] || plainMatch?.[1];
            const decodedFilename = serverFilename ? decodeURIComponent(serverFilename) : null;
            const fallbackName = `kurikulum_${String(kurikulumName).trim().replace(/\s+/g, "_")}.xlsx`;
            const filename = decodedFilename || fallbackName;

            const blob = await response.blob();
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", filename);
            document.body.appendChild(link);
            link.click();
            link.remove();
            URL.revokeObjectURL(url);

            alert.success("File Excel kurikulum berhasil diunduh.");
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengunduh file Excel kurikulum.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const tableRows = useMemo(
        () => items.map((row, index) => ({
            id: pickValue(row, ["ID_KURIKULUM", "id_kurikulum", "id"], `${page}-${index}`),
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            namaKurikulum: pickValue(row, ["NAMA_KURIKULUM", "nama_kurikulum"], "-"),
            noSkPenetapan: pickValue(row, ["NO_SK_PENETAPAN", "no_sk_penetapan"], "-"),
            statusKurikulum: pickValue(row, ["STATUS_KURIKULUM", "status_kurikulum"], "-"),
            jumlahProgram: Number(pickValue(row, ["jumlah_program_keahlian", "JUMLAH_PROGRAM_KEAHLIAN"], 0)) || 0,
            jumlahMapel: Number(pickValue(row, ["jumlah_mapel", "JUMLAH_MAPEL"], 0)) || 0,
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
            key: "namaKurikulum",
            label: "Nama Kurikulum",
            sortable: true,
            render: (value) => value || "-",
        },
        {
            key: "noSkPenetapan",
            label: "No SK Penetapan",
            sortable: true,
            render: (value) => value || "-",
        },
        {
            key: "statusKurikulum",
            label: "Status Kurikulum",
            align: "center",
            sortable: true,
            render: (value) => (
                <Badge variant={getBadgeVariant(value, "kurikulum")}>
                    {value || "-"}
                </Badge>
            ),
        },
        {
            key: "jumlahProgram",
            label: "Jumlah Program",
            align: "center",
            sortable: true,
        },
        {
            key: "jumlahMapel",
            label: "Jumlah Mapel",
            align: "center",
            sortable: true,
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const canValidateRow = isValidatorMode && canValidate && isWaitingVerificationStatus(row.statusKurikulum);
                const canEditRow = !isValidatorMode && canEdit && canEditStatus(row.statusKurikulum);
                const canDeleteRow = !isValidatorMode && canDelete && isSubmissionEditableStatus(row.statusKurikulum);
                const canDownloadRow = !isValidatorMode && canDownload && canDownloadStatus(row.statusKurikulum);
                const actions = [
                    {
                        label: "Detail",
                        onClick: () => openDetailModal(row.raw),
                        color: "var(--brand-primary-500)",
                    },
                    ...(canValidateRow
                        ? [{
                            label: "Verifikasi",
                            onClick: () => openDetailModal(row.raw),
                            color: "var(--text-positive)",
                        }]
                        : []),
                    ...(canEditRow
                        ? [{
                            label: "Ubah",
                            onClick: () => openEditModal(row.raw),
                            color: "var(--brand-secondary-500)",
                        }]
                        : []),
                    ...(canDeleteRow
                        ? [{
                            label: "Hapus",
                            onClick: () => handleDelete(row.raw),
                            color: "var(--text-alert)",
                        }]
                        : []),
                    ...(canDownloadRow
                        ? [{
                            label: "Unduh",
                            onClick: () => handleExport(row.raw),
                            color: "var(--text-positive)",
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

    if (!canViewPage) {
        return <Navigate to="/403" replace />;
    }

    const selectedStatus = getRowStatus(selectedRow);
    const selectedCanValidate = isValidatorMode && canValidate && isWaitingVerificationStatus(selectedStatus);
    const selectedCanEdit = !isValidatorMode && canEdit && selectedRow && canEditStatus(selectedStatus);
    const selectedCanDelete = !isValidatorMode && canDelete && selectedRow && isSubmissionEditableStatus(selectedStatus);
    const selectedCanDownload = !isValidatorMode && canDownload && selectedRow && canDownloadStatus(selectedStatus);
    const editStatusOnly = selectedRow && isActivationStatus(getRowStatus(selectedRow));

    return (
        <div className="p-0">
            <DataTable
                title={isValidatorMode ? "Validasi Kurikulum" : "Kelola Kurikulum"}
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                emptyText="Data kurikulum tidak tersedia."
                searchActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={filterInput}
                            onChange={setFilterInput}
                            onSearch={handleSearch}
                            placeholder="Cari kurikulum..."
                            className="w-auto"
                        />
                    </div>
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                        {canCreate && !isValidatorMode ? (
                            <Button type="button" size="sm" variant="primary" onClick={openCreateModal}>
                                <span className="d-inline-flex align-items-center">
                                    <Plus size={16} className="me-2" />
                                    Tambah Kurikulum
                                </span>
                            </Button>
                        ) : null}
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                            <FormSelect
                                label={null}
                                value={statusFilter}
                                onChange={(event) => handleStatusFilterChange(event.target.value)}
                                options={STATUS_KURIKULUM_OPTIONS}
                                placeholder="Status Kurikulum"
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
                title="Tambah Kurikulum"
                subtitle="Masukkan data kurikulum baru dan set status awalnya"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={closeCreateModal}>
                            Batal
                        </Button>
                        <Button type="submit" form="kurikulum-create-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </>
                )}
            >
                <form id="kurikulum-create-form" onSubmit={handleCreateSubmit}>
                    <FormInput
                        label="Nama Kurikulum"
                        name="NAMA_KURIKULUM"
                        required
                        value={createForm.NAMA_KURIKULUM}
                        onChange={(event) => handleCreateFieldChange("NAMA_KURIKULUM", event.target.value)}
                        placeholder="Contoh: Kurikulum Merdeka"
                        error={createErrors.NAMA_KURIKULUM}
                    />
                    <FormInput
                        label="No SK Penetapan"
                        name="NO_SK_PENETAPAN"
                        required
                        value={createForm.NO_SK_PENETAPAN}
                        onChange={(event) => handleCreateFieldChange("NO_SK_PENETAPAN", event.target.value)}
                        placeholder="Contoh: 421/2026"
                        error={createErrors.NO_SK_PENETAPAN}
                    />
                    <FormSelect
                        label="Status Kurikulum"
                        name="STATUS_KURIKULUM"
                        required
                        value={createForm.STATUS_KURIKULUM}
                        onChange={(event) => handleCreateFieldChange("STATUS_KURIKULUM", event.target.value)}
                        options={CREATE_STATUS_OPTIONS}
                        error={createErrors.STATUS_KURIKULUM}
                        disabled
                        helperText="Status awal kurikulum otomatis menunggu verifikasi kepala sekolah."
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showEditModal}
                onClose={closeEditModal}
                title="Edit Kurikulum"
                subtitle="Perbarui data kurikulum yang sudah ada"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={closeEditModal}>
                            Batal
                        </Button>
                        <Button type="submit" form="kurikulum-edit-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </>
                )}
            >
                <form id="kurikulum-edit-form" onSubmit={handleEditSubmit}>
                    <FormInput
                        label="Nama Kurikulum"
                        name="NAMA_KURIKULUM"
                        required
                        value={editForm.NAMA_KURIKULUM}
                        onChange={(event) => handleEditFieldChange("NAMA_KURIKULUM", event.target.value)}
                        placeholder="Contoh: Kurikulum Merdeka"
                        error={editErrors.NAMA_KURIKULUM}
                        disabled={editStatusOnly}
                    />
                    <FormInput
                        label="No SK Penetapan"
                        name="NO_SK_PENETAPAN"
                        required
                        value={editForm.NO_SK_PENETAPAN}
                        onChange={(event) => handleEditFieldChange("NO_SK_PENETAPAN", event.target.value)}
                        placeholder="Contoh: 421/2026"
                        error={editErrors.NO_SK_PENETAPAN}
                        disabled={editStatusOnly}
                    />
                    <FormSelect
                        label="Status Kurikulum"
                        name="STATUS_KURIKULUM"
                        required
                        value={editForm.STATUS_KURIKULUM}
                        onChange={(event) => handleEditFieldChange("STATUS_KURIKULUM", event.target.value)}
                        options={getEditStatusOptions(selectedStatus)}
                        error={editErrors.STATUS_KURIKULUM}
                        helperText={editStatusOnly
                            ? "Kurikulum terverifikasi hanya dapat diubah menjadi aktif atau tidak aktif."
                            : "Perubahan data akan dikirim kembali untuk verifikasi kepala sekolah."}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showDetailModal}
                onClose={closeDetailModal}
                title="Detail Kurikulum"
                subtitle="Ringkasan data dan status proses kurikulum"
                size="lg"
                footer={(
                    <>
                        {selectedCanValidate ? (
                            <>
                                <Button type="button" variant="danger" onClick={() => handleValidate(selectedRow, "reject")} disabled={isActionLoading}>
                                    Tolak
                                </Button>
                                <Button type="button" onClick={() => handleValidate(selectedRow, "verify")} disabled={isActionLoading}>
                                    Verifikasi
                                </Button>
                            </>
                        ) : null}
                        {selectedCanDelete ? (
                            <Button type="button" variant="danger" onClick={() => handleDelete(selectedRow)}>
                                Hapus
                            </Button>
                        ) : null}
                        {selectedCanEdit ? (
                            <Button type="button" onClick={() => {
                                const row = selectedRow;
                                closeDetailModal();
                                openEditModal(row);
                            }}>
                                Ubah
                            </Button>
                        ) : null}
                        {selectedCanDownload ? (
                            <Button type="button" variant="outline" onClick={() => handleExport(selectedRow)}>
                                Unduh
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
                                    <div className="text-low-emphasis small">Nama Kurikulum</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["NAMA_KURIKULUM", "nama_kurikulum"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">No SK Penetapan</div>
                                    <div className="fw-semibold">{pickValue(selectedRow, ["NO_SK_PENETAPAN", "no_sk_penetapan"], "-")}</div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Status Kurikulum</div>
                                    <Badge variant={getBadgeVariant(pickValue(selectedRow, ["STATUS_KURIKULUM", "status_kurikulum"], "-"), "kurikulum")}>
                                        {pickValue(selectedRow, ["STATUS_KURIKULUM", "status_kurikulum"], "-")}
                                    </Badge>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <h6 className="mb-3">Ringkasan Data</h6>
                            <div className="d-grid gap-2">
                                <div>
                                    <div className="text-low-emphasis small">Jumlah Program Keahlian</div>
                                    <div className="fw-semibold">
                                        {pickValue(selectedRow, ["jumlah_program_keahlian", "JUMLAH_PROGRAM_KEAHLIAN"], 0)}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-low-emphasis small">Jumlah Mapel</div>
                                    <div className="fw-semibold">
                                        {pickValue(selectedRow, ["jumlah_mapel", "JUMLAH_MAPEL"], 0)}
                                    </div>
                                </div>
                                <div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="alert alert-info mt-3 mb-0">
                    Status <strong>Ditolak</strong> atau <strong>Menunggu Verifikasi</strong> dapat diperbaiki,
                    sedangkan status <strong>Terverifikasi</strong> dapat diubah menjadi aktif atau tidak aktif.
                </div>
            </Modal>
        </div>
    );
}

export default KurikulumPage;
