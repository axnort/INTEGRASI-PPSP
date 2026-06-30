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
    createKonsentrasiKeahlian,
    deleteKonsentrasiKeahlian,
    fetchKonsentrasiKeahlian,
    searchKonsentrasiKeahlian,
    updateKonsentrasiKeahlian,
} from "../../api/kurikulum/apiKonsentrasiKeahlian.js";
import { fetchProgramKeahlian } from "../../api/kurikulum/apiProgramKeahlian.js";

const initialForm = {
    ID_PROG_KEAHLIAN: "",
    NAMA_KONSENTRASI_KEAHLIAN: "",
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

const loadAllPages = async (fetchPage, params = {}) => {
    const first = await fetchPage(params);
    const firstRows = Array.isArray(first?.data) ? first.data : [];
    const lastPage = Number(first?.meta?.last_page || first?.meta?.pages || 1);

    if (lastPage <= 1) {
        return firstRows;
    }

    const requests = [];
    for (let page = 2; page <= lastPage; page += 1) {
        requests.push(fetchPage({ ...params, page }));
    }

    const responses = await Promise.all(requests);
    const nextRows = responses.flatMap((response) =>
        Array.isArray(response?.data) ? response.data : [],
    );

    return [...firstRows, ...nextRows];
};

function KonsentrasiKeahlianPage() {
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
    const [programFilter, setProgramFilter] = useState("");

    const [showCreate, setShowCreate] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showDetail, setShowDetail] = useState(false);
    const [showDelete, setShowDelete] = useState(false);

    const [selectedRow, setSelectedRow] = useState(null);
    const [createForm, setCreateForm] = useState(initialForm);
    const [editForm, setEditForm] = useState(initialForm);
    const [createErrors, setCreateErrors] = useState({});
    const [editErrors, setEditErrors] = useState({});
    const [programOptions, setProgramOptions] = useState([]);

    const userMenus = useMemo(
        () => (Array.isArray(user?.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
        [user],
    );

    const hasMenuAccess = useCallback(
        (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
        [userMenus],
    );

    const canView = hasMenuAccess("konsentrasi_keahlian_read", "Lihat Konsentrasi Keahlian");
    const canCreate = hasMenuAccess("konsentrasi_keahlian_create", "Tambah Konsentrasi");
    const canEdit = hasMenuAccess("konsentrasi_keahlian_update", "Ubah Konsentrasi");
    const canDelete = hasMenuAccess("konsentrasi_keahlian_delete", "Hapus Konsentrasi");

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
                ? await searchKonsentrasiKeahlian(targetKeyword.trim(), params)
                : await fetchKonsentrasiKeahlian(params);

            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);
            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data konsentrasi keahlian.";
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

    useEffect(() => {
        const loadMaster = async () => {
            try {
                const rows = await loadAllPages(fetchProgramKeahlian, { page: 1, per_page: 100 });
                setProgramOptions(
                    rows
                        .map((item) => ({
                            value: String(item.ID_PROG_KEAHLIAN || ""),
                            label: item.NAMA_PROG_KEAHLIAN || `Program #${item.ID_PROG_KEAHLIAN}`,
                        }))
                        .filter((item) => item.value),
                );
            } catch {
                setProgramOptions([]);
            }
        };

        void loadMaster();
    }, []);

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
            ID_PROG_KEAHLIAN: String(pickValue(row, ["ID_PROG_KEAHLIAN", "id_prog_keahlian"], "")),
            NAMA_KONSENTRASI_KEAHLIAN: pickValue(row, ["NAMA_KONSENTRASI_KEAHLIAN", "nama_konsentrasi_keahlian"], ""),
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
        if (!String(values.ID_PROG_KEAHLIAN || "").trim()) {
            errors.ID_PROG_KEAHLIAN = "Program Keahlian wajib diisi.";
        }
        if (!String(values.NAMA_KONSENTRASI_KEAHLIAN || "").trim()) {
            errors.NAMA_KONSENTRASI_KEAHLIAN = "Nama Konsentrasi Keahlian wajib diisi.";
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
            message: "Apakah Anda yakin ingin menambahkan data konsentrasi keahlian ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await createKonsentrasiKeahlian({
                ID_PROG_KEAHLIAN: createForm.ID_PROG_KEAHLIAN ? Number(createForm.ID_PROG_KEAHLIAN) : null,
                NAMA_KONSENTRASI_KEAHLIAN: createForm.NAMA_KONSENTRASI_KEAHLIAN.trim(),
            });
            alert.success("Data konsentrasi keahlian berhasil ditambahkan.");
            setShowCreate(false);
            resetCreateForm();
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menambah data konsentrasi keahlian.";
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
            message: "Apakah Anda yakin ingin menyimpan perubahan data konsentrasi keahlian ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        const itemId = pickValue(selectedRow, ["ID_KONSENTRASI_KEAHLIAN", "id_konsentrasi_keahlian", "id"], null);
        if (!itemId) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await updateKonsentrasiKeahlian(itemId, {
                ID_PROG_KEAHLIAN: editForm.ID_PROG_KEAHLIAN ? Number(editForm.ID_PROG_KEAHLIAN) : null,
                NAMA_KONSENTRASI_KEAHLIAN: editForm.NAMA_KONSENTRASI_KEAHLIAN.trim(),
            });
            alert.success("Data konsentrasi keahlian berhasil diupdate.");
            setShowEdit(false);
            resetEditForm();
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengupdate data konsentrasi keahlian.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDelete = async () => {
        const itemId = pickValue(selectedRow, ["ID_KONSENTRASI_KEAHLIAN", "id_konsentrasi_keahlian", "id"], null);
        if (!itemId) return;

        const confirmed = await alert.confirm({
            title: "Hapus Konsentrasi Keahlian",
            message: `Apakah Anda yakin ingin menghapus konsentrasi keahlian "${pickValue(selectedRow, ["NAMA_KONSENTRASI_KEAHLIAN", "nama_konsentrasi_keahlian"], "-")}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteKonsentrasiKeahlian(itemId);
            alert.success("Data konsentrasi keahlian berhasil dihapus.");
            setShowDelete(false);
            setSelectedRow(null);
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menghapus data konsentrasi keahlian.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const tableRows = useMemo(
        () => items
            .filter((row) => {
                if (!programFilter) return true;
                return String(pickValue(row, ["ID_PROG_KEAHLIAN", "id_prog_keahlian"], "")) === String(programFilter);
            })
            .map((row, index) => ({
                id: pickValue(row, ["ID_KONSENTRASI_KEAHLIAN", "id_konsentrasi_keahlian", "id"], `${page}-${index}`),
                no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
                namaKonsentrasi: pickValue(row, ["NAMA_KONSENTRASI_KEAHLIAN", "nama_konsentrasi_keahlian"], "-"),
                programKeahlian:
                    row?.programKeahlian?.NAMA_PROG_KEAHLIAN ||
                    row?.program_keahlian?.NAMA_PROG_KEAHLIAN ||
                    pickValue(row, ["ID_PROG_KEAHLIAN", "id_prog_keahlian"], "-"),
                jumlahMapel: Number(pickValue(row, ["jumlah_mapel", "JUMLAH_MAPEL"], 0)) || 0,
                raw: row,
            })),
        [items, meta?.current_page, meta?.per_page, page, perPage, programFilter],
    );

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
        { key: "namaKonsentrasi", label: "Nama Konsentrasi", sortable: true },
        { key: "programKeahlian", label: "Program Keahlian", align: "center", sortable: true },
        { key: "jumlahMapel", label: "Jumlah Mapel", align: "center", sortable: true },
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
                title="Kelola Konsentrasi Keahlian"
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                emptyText="Data konsentrasi keahlian tidak tersedia."
                searchActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={keyword}
                            onChange={setKeyword}
                            onSearch={handleSearch}
                            placeholder="Cari konsentrasi keahlian..."
                            className="w-auto"
                        />
                    </div>
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            {canCreate ? (
                                <ButtonAdd
                                    label="Tambah Konsentrasi"
                                    onClick={openCreate}
                                />
                            ) : null}
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                        <FormSelect
                            label={null}
                            value={programFilter}
                            onChange={(event) => {
                                setProgramFilter(event.target.value);
                                setPage(1);
                            }}
                            options={[
                                { value: "", label: "Semua Program" },
                                ...programOptions,
                            ]}
                            placeholder="Semua Program"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ minWidth: "190px" }}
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
                title="Tambah Konsentrasi Keahlian"
                subtitle="Masukkan konsentrasi keahlian baru"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => {
                            setShowCreate(false);
                            resetCreateForm();
                        }}>
                            Batal
                        </Button>
                        <Button type="submit" form="konsentrasi-create-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </>
                )}
            >
                <form id="konsentrasi-create-form" onSubmit={handleCreate}>
                    <FormSelect
                        label="Program Keahlian"
                        name="ID_PROG_KEAHLIAN"
                        required
                        value={createForm.ID_PROG_KEAHLIAN}
                        onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "ID_PROG_KEAHLIAN", event.target.value)}
                        options={programOptions}
                        placeholder="Pilih Program Keahlian"
                        error={createErrors.ID_PROG_KEAHLIAN}
                    />
                    <FormInput
                        label="Nama Konsentrasi Keahlian"
                        name="NAMA_KONSENTRASI_KEAHLIAN"
                        required
                        value={createForm.NAMA_KONSENTRASI_KEAHLIAN}
                        onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "NAMA_KONSENTRASI_KEAHLIAN", event.target.value)}
                        placeholder="Contoh: Teknik Jaringan Komputer"
                        error={createErrors.NAMA_KONSENTRASI_KEAHLIAN}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showEdit}
                onClose={() => {
                    setShowEdit(false);
                    resetEditForm();
                }}
                title="Edit Konsentrasi Keahlian"
                subtitle="Perbarui data konsentrasi keahlian yang sudah ada"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => {
                            setShowEdit(false);
                            resetEditForm();
                        }}>
                            Batal
                        </Button>
                        <Button type="submit" form="konsentrasi-edit-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </>
                )}
            >
                <form id="konsentrasi-edit-form" onSubmit={handleEdit}>
                    <FormSelect
                        label="Program Keahlian"
                        name="ID_PROG_KEAHLIAN"
                        required
                        value={editForm.ID_PROG_KEAHLIAN}
                        onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "ID_PROG_KEAHLIAN", event.target.value)}
                        options={programOptions}
                        placeholder="Pilih Program Keahlian"
                        error={editErrors.ID_PROG_KEAHLIAN}
                    />
                    <FormInput
                        label="Nama Konsentrasi Keahlian"
                        name="NAMA_KONSENTRASI_KEAHLIAN"
                        required
                        value={editForm.NAMA_KONSENTRASI_KEAHLIAN}
                        onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "NAMA_KONSENTRASI_KEAHLIAN", event.target.value)}
                        placeholder="Contoh: Teknik Jaringan Komputer"
                        error={editErrors.NAMA_KONSENTRASI_KEAHLIAN}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showDetail}
                onClose={() => {
                    setShowDetail(false);
                    setSelectedRow(null);
                }}
                title="Detail Konsentrasi Keahlian"
                subtitle="Ringkasan data konsentrasi keahlian"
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
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <div className="text-low-emphasis small">Program Keahlian</div>
                            <div className="fw-semibold">
                                {rowProgramLabel(selectedRow, programOptions)}
                            </div>
                        </div>
                    </div>
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <div className="text-low-emphasis small">Nama Konsentrasi</div>
                            <div className="fw-semibold">{pickValue(selectedRow, ["NAMA_KONSENTRASI_KEAHLIAN", "nama_konsentrasi_keahlian"], "-")}</div>
                        </div>
                    </div>
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <div className="text-low-emphasis small">Jumlah Mapel</div>
                            <div className="fw-semibold">{Number(pickValue(selectedRow, ["jumlah_mapel", "JUMLAH_MAPEL"], 0)) || 0}</div>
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
                    Apakah Anda yakin ingin menghapus konsentrasi keahlian "{pickValue(selectedRow, ["NAMA_KONSENTRASI_KEAHLIAN", "nama_konsentrasi_keahlian"], "")}"?
                </p>
            </Modal>
        </div>
    );
}

const rowProgramLabel = (row, programOptions) => {
    const id = String(pickValue(row, ["ID_PROG_KEAHLIAN", "id_prog_keahlian"], ""));
    const matched = programOptions.find((option) => String(option.value) === id);
    return matched?.label || row?.programKeahlian?.NAMA_PROG_KEAHLIAN || row?.program_keahlian?.NAMA_PROG_KEAHLIAN || id || "-";
};

export default KonsentrasiKeahlianPage;
