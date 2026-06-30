import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import ActionMenu from "../../components/ActionMenu.jsx";
import Button from "../../components/ui/Button.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import Modal from "../../components/ui/Modal.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import {
    createTingkat,
    deleteTingkat,
    fetchTingkat,
    searchTingkat,
    updateTingkat,
} from "../../api/kurikulum/apiTingkat.js";

const initialForm = {
    NAMA_TINGKATAN: "",
};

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
    } else if (Array.isArray(payload?.items)) {
        list = payload.items;
        metaSource = payload.meta || payload.pagination || null;
    } else if (Array.isArray(payload?.data)) {
        list = payload.data;
        metaSource = payload.meta || payload.pagination || null;
    } else if (Array.isArray(payload)) {
        list = payload;
    }

    const normalizedList = Array.isArray(list)
        ? list.filter((row) => row && typeof row === "object")
        : [];

    return {
        list: normalizedList,
        meta: normalizeMeta(
            metaSource || response?.meta || response?.pagination || null,
            fallbackPage,
            fallbackPerPage,
            normalizedList.length,
        ),
    };
};

const KELAS_COUNT_OPTIONS = [
    { value: "", label: "Semua Kelas" },
    { value: "punya", label: "Punya Kelas" },
    { value: "kosong", label: "Tanpa Kelas" },
];

function TingkatPage() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [keyword, setKeyword] = useState("");
    const [appliedKeyword, setAppliedKeyword] = useState("");
    const [kelasCountFilter, setKelasCountFilter] = useState("");

    const [showCreate, setShowCreate] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showDetail, setShowDetail] = useState(false);
    const [showDelete, setShowDelete] = useState(false);

    const [selectedRow, setSelectedRow] = useState(null);
    const [createForm, setCreateForm] = useState(initialForm);
    const [editForm, setEditForm] = useState(initialForm);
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

    const canView = hasMenuAccess("tingkat_read", "Lihat Tingkat");
    const canCreate = hasMenuAccess("tingkat_create", "Tambah Tingkat");
    const canEdit = hasMenuAccess("tingkat_update", "Ubah Tingkat");
    const canDelete = hasMenuAccess("tingkat_delete", "Hapus Tingkat");

    const loadData = useCallback(async (targetPage = 1, targetPerPage = 10, targetKeyword = "") => {
        if (!canView) {
            setItems([]);
            setMeta(null);
            return;
        }

        setIsLoading(true);
        setErrorMessage("");

        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
            };

            const response = targetKeyword.trim()
                ? await searchTingkat(targetKeyword.trim(), params)
                : await fetchTingkat(params);

            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);
            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data tingkat.";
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
        void loadData(page, perPage, appliedKeyword);
    }, [appliedKeyword, canView, loadData, page, perPage, user]);

    const resetCreateForm = useCallback(() => {
        setCreateForm(initialForm);
        setCreateErrors({});
    }, []);

    const resetEditForm = useCallback(() => {
        setEditForm(initialForm);
        setEditErrors({});
    }, []);

    const openCreate = () => {
        resetCreateForm();
        setShowCreate(true);
    };

    const openDetail = (row) => {
        setSelectedRow(row);
        setShowDetail(true);
    };

    const openEdit = (row) => {
        setSelectedRow(row);
        setEditForm({
            NAMA_TINGKATAN: pickValue(row, ["NAMA_TINGKATAN", "nama_tingkatan"], ""),
        });
        setShowEdit(true);
    };

    const openDelete = (row) => {
        setSelectedRow(row);
        setShowDelete(true);
    };

    const handleFieldChange = (setter, errorsSetter, field, value) => {
        setter((prev) => ({ ...prev, [field]: value }));
        errorsSetter((prev) => {
            if (!prev[field]) return prev;
            const next = { ...prev };
            delete next[field];
            return next;
        });
    };

    const validate = (values) => {
        const errors = {};
        if (!String(values.NAMA_TINGKATAN || "").trim()) {
            errors.NAMA_TINGKATAN = "Nama Tingkatan wajib diisi.";
        }
        return errors;
    };

    const handleCreate = async (event) => {
        event.preventDefault();
        const nextErrors = validate(createForm);
        if (Object.keys(nextErrors).length > 0) {
            setCreateErrors(nextErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Tambah",
            message: "Apakah Anda yakin ingin menambahkan data tingkat ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await createTingkat({
                NAMA_TINGKATAN: createForm.NAMA_TINGKATAN.trim(),
            });
            alert.success("Data tingkat berhasil ditambahkan.");
            setShowCreate(false);
            resetCreateForm();
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menambah data tingkat.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleEdit = async (event) => {
        event.preventDefault();
        const nextErrors = validate(editForm);
        if (Object.keys(nextErrors).length > 0) {
            setEditErrors(nextErrors);
            return;
        }

        const confirmed = await alert.confirm({
            title: "Konfirmasi Simpan",
            message: "Apakah Anda yakin ingin menyimpan perubahan data tingkat ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        const tingkatId = pickValue(selectedRow, ["ID_TINGKAT", "id_tingkat", "id"], null);
        if (!tingkatId) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await updateTingkat(tingkatId, {
                NAMA_TINGKATAN: editForm.NAMA_TINGKATAN.trim(),
            });
            alert.success("Data tingkat berhasil diupdate.");
            setShowEdit(false);
            resetEditForm();
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengupdate data tingkat.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDelete = async () => {
        const tingkatId = pickValue(selectedRow, ["ID_TINGKAT", "id_tingkat", "id"], null);
        if (!tingkatId) return;

        const confirmed = await alert.confirm({
            title: "Hapus Tingkat",
            message: `Apakah Anda yakin ingin menghapus tingkat "${pickValue(selectedRow, ["NAMA_TINGKATAN", "nama_tingkatan"], "-")}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteTingkat(tingkatId);
            alert.success("Data tingkat berhasil dihapus.");
            setShowDelete(false);
            setSelectedRow(null);
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menghapus data tingkat.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const tableRows = useMemo(() => {
        const filtered = items.filter((row) => {
            if (!kelasCountFilter) return true;
            const count = Array.isArray(row.kelas) ? row.kelas.length : 0;
            if (kelasCountFilter === "punya") return count > 0;
            if (kelasCountFilter === "kosong") return count === 0;
            return true;
        });

        return filtered.map((row, index) => ({
            id: pickValue(row, ["ID_TINGKAT", "id_tingkat", "id"], `${page}-${index}`),
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            namaTingkatan: pickValue(row, ["NAMA_TINGKATAN", "nama_tingkatan"], "-"),
            jumlahKelas: Array.isArray(row.kelas) ? row.kelas.length : 0,
            raw: row,
        }));
    }, [items, kelasCountFilter, meta?.current_page, meta?.per_page, page, perPage]);

    const handleSearch = () => {
        const nextKeyword = keyword.trim();
        setPage(1);
        setAppliedKeyword(nextKeyword);
    };

    const handlePerPageChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
        void loadData(1, nextPerPage, appliedKeyword);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
        void loadData(nextPage, perPage, appliedKeyword);
    };

    const tableColumns = [
        { key: "no", label: "No", align: "center", sortable: false },
        { key: "namaTingkatan", label: "Nama Tingkatan", sortable: true },
        { key: "jumlahKelas", label: "Jumlah Kelas", align: "center", sortable: true },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const actions = [
                    { label: "Detail", onClick: () => openDetail(row.raw), color: "var(--brand-primary-500)" },
                    ...(canEdit ? [{ label: "Ubah", onClick: () => openEdit(row.raw), color: "var(--brand-secondary-500)" }] : []),
                    ...(canDelete ? [{ label: "Hapus", onClick: () => openDelete(row.raw), color: "var(--text-alert)" }] : []),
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
                title="Kelola Tingkat"
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                emptyText="Data tingkat tidak tersedia."
                searchActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={keyword}
                            onChange={setKeyword}
                            onSearch={handleSearch}
                            placeholder="Cari tingkat..."
                            className="w-auto"
                        />
                    </div>
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            {canCreate ? (
                                <ButtonAdd
                                    label="Tambah Tingkat"
                                    onClick={openCreate}
                                />
                            ) : null}
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                        <FormSelect
                            label={null}
                            value={kelasCountFilter}
                            onChange={(event) => {
                                const value = event.target.value;
                                setKelasCountFilter(value);
                                setPage(1);
                            }}
                            options={KELAS_COUNT_OPTIONS}
                            placeholder="Semua Kelas"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ minWidth: "170px" }}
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
                isOpen={showCreate}
                onClose={() => {
                    setShowCreate(false);
                    resetCreateForm();
                }}
                title="Tambah Tingkat"
                subtitle="Masukkan nama tingkatan baru"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => {
                            setShowCreate(false);
                            resetCreateForm();
                        }}>
                            Batal
                        </Button>
                        <Button type="submit" form="tingkat-create-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </>
                )}
            >
                <form id="tingkat-create-form" onSubmit={handleCreate}>
                    <FormInput
                        label="Nama Tingkatan"
                        name="NAMA_TINGKATAN"
                        required
                        value={createForm.NAMA_TINGKATAN}
                        onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "NAMA_TINGKATAN", event.target.value)}
                        placeholder="Contoh: Kelas X"
                        error={createErrors.NAMA_TINGKATAN}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showEdit}
                onClose={() => {
                    setShowEdit(false);
                    resetEditForm();
                }}
                title="Edit Tingkat"
                subtitle="Perbarui data tingkat yang sudah ada"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => {
                            setShowEdit(false);
                            resetEditForm();
                        }}>
                            Batal
                        </Button>
                        <Button type="submit" form="tingkat-edit-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </>
                )}
            >
                <form id="tingkat-edit-form" onSubmit={handleEdit}>
                    <FormInput
                        label="Nama Tingkatan"
                        name="NAMA_TINGKATAN"
                        required
                        value={editForm.NAMA_TINGKATAN}
                        onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "NAMA_TINGKATAN", event.target.value)}
                        placeholder="Contoh: Kelas X"
                        error={editErrors.NAMA_TINGKATAN}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showDetail}
                onClose={() => {
                    setShowDetail(false);
                    setSelectedRow(null);
                }}
                title="Detail Tingkat"
                subtitle="Ringkasan data tingkat"
                footer={(
                    <>
                        {canDelete ? (
                            <Button type="button" variant="danger" onClick={async () => {
                                setShowDetail(false);
                                await handleDelete();
                            }}>
                                Hapus
                            </Button>
                        ) : null}
                        {canEdit ? (
                            <Button type="button" onClick={() => {
                                const row = selectedRow;
                                setShowDetail(false);
                                if (row) openEdit(row);
                            }}>
                                Ubah
                            </Button>
                        ) : null}
                        <Button type="button" variant="outline" onClick={() => {
                            setShowDetail(false);
                            setSelectedRow(null);
                        }}>
                            Tutup
                        </Button>
                    </>
                )}
            >
                <div className="row g-3">
                    <div className="col-12">
                        <div className="border rounded-3 p-3">
                            <div className="text-low-emphasis small">Nama Tingkatan</div>
                            <div className="fw-semibold">{pickValue(selectedRow, ["NAMA_TINGKATAN", "nama_tingkatan"], "-")}</div>
                        </div>
                    </div>
                    <div className="col-12">
                        <div className="border rounded-3 p-3">
                            <div className="text-low-emphasis small">Jumlah Kelas</div>
                            <div className="fw-semibold">{Array.isArray(selectedRow?.kelas) ? selectedRow.kelas.length : 0}</div>
                        </div>
                    </div>
                </div>
            </Modal>

            <Modal
                isOpen={showDelete}
                onClose={() => setShowDelete(false)}
                title="Konfirmasi Hapus"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => setShowDelete(false)}>
                            Batal
                        </Button>
                        <Button type="button" variant="danger" onClick={handleDelete} disabled={isActionLoading}>
                            {isActionLoading ? "Menghapus..." : "Hapus"}
                        </Button>
                    </>
                )}
            >
                <p className="mb-0 text-start">
                    Apakah Anda yakin ingin menghapus tingkat "{pickValue(selectedRow, ["NAMA_TINGKATAN", "nama_tingkatan"], "")}"?
                </p>
            </Modal>
        </div>
    );
}

export default TingkatPage;
