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
    createProgramKeahlian,
    deleteProgramKeahlian,
    fetchProgramKeahlian,
    searchProgramKeahlian,
    updateProgramKeahlian,
} from "../../api/kurikulum/apiProgramKeahlian.js";
import { fetchKurikulum } from "../../api/kurikulum/apiKurikulum.js";

const initialForm = {
    ID_KURIKULUM: "",
    KURIKULUM_AKTIF: "",
    NAMA_PROG_KEAHLIAN: "",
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

const findKurikulumLabel = (row, options, fallback = "-") => {
    const nested = row?.kurikulum?.NAMA_KURIKULUM || row?.kurikulum?.nama_kurikulum;
    const id = pickValue(row, ["ID_KURIKULUM", "id_kurikulum"], "");
    return nested || findOptionLabel(options, id, fallback);
};

const findOptionLabel = (options, value, fallback = "-") => {
    const matched = options.find((option) => String(option.value) === String(value));
    return matched?.label || fallback;
};

function ProgramKeahlianPage() {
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

    const [showCreate, setShowCreate] = useState(false);
    const [showEdit, setShowEdit] = useState(false);
    const [showDetail, setShowDetail] = useState(false);
    const [showDelete, setShowDelete] = useState(false);

    const [selectedRow, setSelectedRow] = useState(null);
    const [createForm, setCreateForm] = useState(initialForm);
    const [editForm, setEditForm] = useState(initialForm);
    const [createErrors, setCreateErrors] = useState({});
    const [editErrors, setEditErrors] = useState({});
    const [kurikulumOptions, setKurikulumOptions] = useState([]);
    const [activeKurikulumLabel, setActiveKurikulumLabel] = useState("");
    const [activeKurikulumId, setActiveKurikulumId] = useState("");

    const userMenus = useMemo(
        () => (Array.isArray(user?.menus) ? user.menus.map((menu) => menu?.nama_menu).filter(Boolean) : []),
        [user],
    );

    const hasMenuAccess = useCallback(
        (...menuNames) => menuNames.some((menuName) => userMenus.includes(menuName)),
        [userMenus],
    );

    const canView = hasMenuAccess("program_keahlian_read", "Lihat Program Keahlian");
    const canCreate = hasMenuAccess("program_keahlian_create", "Tambah Program Keahlian");
    const canEdit = hasMenuAccess("program_keahlian_update", "Ubah Program Keahlian");
    const canDelete = hasMenuAccess("program_keahlian_delete", "Hapus Program Keahlian");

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
                ? await searchProgramKeahlian(targetKeyword.trim(), params)
                : await fetchProgramKeahlian(params);

            const { list, meta: nextMeta } = resolveListResponse(response, targetPage, targetPerPage);
            setItems(list);
            setMeta(nextMeta);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengambil data program keahlian.";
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
        // eslint-disable-next-line react-hooks/set-state-in-effect
        void loadData(page, perPage, appliedKeyword);
    }, [appliedKeyword, canView, loadData, page, perPage, user]);

    useEffect(() => {
        const loadMaster = async () => {
            try {
                const rows = await loadAllPages(fetchKurikulum, {
                    page: 1,
                    per_page: 100,
                    STATUS_KURIKULUM: "Aktif",
                });

                const options = rows.map((item) => ({
                    value: String(item.ID_KURIKULUM || ""),
                    label: item.NAMA_KURIKULUM || "-",
                })).filter((item) => item.value);

                setKurikulumOptions(options);

                const active = options[0] || null;
                setActiveKurikulumId(active?.value || "");
                setActiveKurikulumLabel(active?.label || "");
                setCreateForm((previous) => ({
                    ...previous,
                    ID_KURIKULUM: active?.value || "",
                    KURIKULUM_AKTIF: active?.label || "",
                }));
            } catch {
                setKurikulumOptions([]);
            }
        };

        void loadMaster();
    }, []);

    const resetCreateForm = useCallback(() => {
        setCreateForm(initialForm);
        setCreateErrors({});
        if (activeKurikulumId) {
            setCreateForm({
                ID_KURIKULUM: activeKurikulumId,
                KURIKULUM_AKTIF: activeKurikulumLabel,
                NAMA_PROG_KEAHLIAN: "",
            });
        }
    }, [activeKurikulumId, activeKurikulumLabel]);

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
        const nextKurikulumId = activeKurikulumId || String(pickValue(row, ["ID_KURIKULUM", "id_kurikulum"], ""));
        const nextKurikulumLabel = activeKurikulumLabel || findKurikulumLabel(row, kurikulumOptions, "-");

        setEditForm({
            ID_KURIKULUM: nextKurikulumId,
            KURIKULUM_AKTIF: nextKurikulumLabel,
            NAMA_PROG_KEAHLIAN: pickValue(row, ["NAMA_PROG_KEAHLIAN", "nama_prog_keahlian"], ""),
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
        if (!String(values.ID_KURIKULUM || "").trim()) {
            errors.ID_KURIKULUM = "Kurikulum aktif wajib tersedia.";
        }
        if (!String(values.NAMA_PROG_KEAHLIAN || "").trim()) {
            errors.NAMA_PROG_KEAHLIAN = "Nama Program Keahlian wajib diisi.";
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
            message: "Apakah Anda yakin ingin menambahkan data program keahlian ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await createProgramKeahlian({
                ID_KURIKULUM: createForm.ID_KURIKULUM ? Number(createForm.ID_KURIKULUM) : null,
                NAMA_PROG_KEAHLIAN: createForm.NAMA_PROG_KEAHLIAN.trim(),
            });
            alert.success("Data program keahlian berhasil ditambahkan.");
            setShowCreate(false);
            resetCreateForm();
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menambah data program keahlian.";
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
            message: "Apakah Anda yakin ingin menyimpan perubahan data program keahlian ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        const programId = pickValue(selectedRow, ["ID_PROG_KEAHLIAN", "id_prog_keahlian", "id"], null);
        if (!programId) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await updateProgramKeahlian(programId, {
                ID_KURIKULUM: editForm.ID_KURIKULUM ? Number(editForm.ID_KURIKULUM) : null,
                NAMA_PROG_KEAHLIAN: editForm.NAMA_PROG_KEAHLIAN.trim(),
            });
            alert.success("Data program keahlian berhasil diupdate.");
            setShowEdit(false);
            resetEditForm();
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal mengupdate data program keahlian.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDelete = async () => {
        const programId = pickValue(selectedRow, ["ID_PROG_KEAHLIAN", "id_prog_keahlian", "id"], null);
        if (!programId) return;

        const confirmed = await alert.confirm({
            title: "Hapus Program Keahlian",
            message: `Apakah Anda yakin ingin menghapus program keahlian "${pickValue(selectedRow, ["NAMA_PROG_KEAHLIAN", "nama_prog_keahlian"], "-")}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        setErrorMessage("");

        try {
            await deleteProgramKeahlian(programId);
            alert.success("Data program keahlian berhasil dihapus.");
            setShowDelete(false);
            setSelectedRow(null);
            await loadData(page, perPage, appliedKeyword);
        } catch (error) {
            const message = error?.response?.data?.message || error?.message || "Gagal menghapus data program keahlian.";
            setErrorMessage(message);
            alert.error(message);
        } finally {
            setIsActionLoading(false);
        }
    };

    const tableRows = useMemo(
        () => items.map((row, index) => ({
            id: pickValue(row, ["ID_PROG_KEAHLIAN", "id_prog_keahlian", "id"], `${page}-${index}`),
            no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
            kurikulum: findKurikulumLabel(row, kurikulumOptions),
            namaProgKeahlian: pickValue(row, ["NAMA_PROG_KEAHLIAN", "nama_prog_keahlian"], "-"),
            jumlahKonsentrasi: Number(pickValue(row, ["jumlah_konsentrasi", "JUMLAH_KONSENTRASI"], 0)) || 0,
            jumlahMapel: Number(pickValue(row, ["jumlah_mapel", "JUMLAH_MAPEL"], 0)) || 0,
            raw: row,
        })),
        [items, kurikulumOptions, meta?.current_page, meta?.per_page, page, perPage],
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
        { key: "namaProgKeahlian", label: "Nama Program Keahlian", sortable: true },
        { key: "kurikulum", label: "Kurikulum", align: "center", sortable: true },
        { key: "jumlahKonsentrasi", label: "Jumlah Konsentrasi", align: "center", sortable: true },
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
                title="Kelola Program Keahlian"
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                emptyText="Data program keahlian tidak tersedia."
                searchActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            value={keyword}
                            onChange={setKeyword}
                            onSearch={handleSearch}
                            placeholder="Cari program keahlian..."
                            className="w-auto"
                        />
                    </div>
                }
                headerActions={
                    canCreate ? (
                        <ButtonAdd
                            label="Tambah Program"
                            onClick={openCreate}
                        />
                    ) : null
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
                title="Tambah Program Keahlian"
                subtitle="Masukkan program keahlian baru"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => {
                            setShowCreate(false);
                            resetCreateForm();
                        }}>
                            Batal
                        </Button>
                        <Button type="submit" form="program-create-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan"}
                        </Button>
                    </>
                )}
            >
                <form id="program-create-form" onSubmit={handleCreate}>
                    <FormInput
                        label="Kurikulum Aktif"
                        name="KURIKULUM_AKTIF"
                        value={createForm.KURIKULUM_AKTIF}
                        disabled
                        helperText="Data mengikuti kurikulum aktif saat ini."
                    />
                    <FormInput
                        label="Nama Program Keahlian"
                        name="NAMA_PROG_KEAHLIAN"
                        required
                        value={createForm.NAMA_PROG_KEAHLIAN}
                        onChange={(event) => handleFieldChange(setCreateForm, setCreateErrors, "NAMA_PROG_KEAHLIAN", event.target.value)}
                        placeholder="Contoh: Teknik Komputer dan Jaringan"
                        error={createErrors.NAMA_PROG_KEAHLIAN}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showEdit}
                onClose={() => {
                    setShowEdit(false);
                    resetEditForm();
                }}
                title="Edit Program Keahlian"
                subtitle="Perbarui data program keahlian yang sudah ada"
                footer={(
                    <>
                        <Button type="button" variant="outline" onClick={() => {
                            setShowEdit(false);
                            resetEditForm();
                        }}>
                            Batal
                        </Button>
                        <Button type="submit" form="program-edit-form" disabled={isActionLoading}>
                            {isActionLoading ? "Menyimpan..." : "Simpan Perubahan"}
                        </Button>
                    </>
                )}
            >
                <form id="program-edit-form" onSubmit={handleEdit}>
                    <FormInput
                        label="Kurikulum Aktif"
                        name="KURIKULUM_AKTIF"
                        value={editForm.KURIKULUM_AKTIF}
                        disabled
                    />
                    <FormInput
                        label="Nama Program Keahlian"
                        name="NAMA_PROG_KEAHLIAN"
                        required
                        value={editForm.NAMA_PROG_KEAHLIAN}
                        onChange={(event) => handleFieldChange(setEditForm, setEditErrors, "NAMA_PROG_KEAHLIAN", event.target.value)}
                        placeholder="Contoh: Teknik Komputer dan Jaringan"
                        error={editErrors.NAMA_PROG_KEAHLIAN}
                    />
                </form>
            </Modal>

            <Modal
                isOpen={showDetail}
                onClose={() => {
                    setShowDetail(false);
                    setSelectedRow(null);
                }}
                title="Detail Program Keahlian"
                subtitle="Ringkasan data program keahlian"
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
                            <div className="text-low-emphasis small">Kurikulum</div>
                            <div className="fw-semibold">
                                {findKurikulumLabel(selectedRow, kurikulumOptions)}
                            </div>
                        </div>
                    </div>
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <div className="text-low-emphasis small">Nama Program Keahlian</div>
                            <div className="fw-semibold">{pickValue(selectedRow, ["NAMA_PROG_KEAHLIAN", "nama_prog_keahlian"], "-")}</div>
                        </div>
                    </div>
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <div className="text-low-emphasis small">Jumlah Konsentrasi Keahlian</div>
                            <div className="fw-semibold">{Number(pickValue(selectedRow, ["jumlah_konsentrasi", "JUMLAH_KONSENTRASI"], 0)) || 0}</div>
                        </div>
                    </div>
                    <div className="col-lg-6">
                        <div className="border rounded-3 p-3 h-100">
                            <div className="text-low-emphasis small">Jumlah Mata Pelajaran</div>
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
                    Apakah Anda yakin ingin menghapus program keahlian "{pickValue(selectedRow, ["NAMA_PROG_KEAHLIAN", "nama_prog_keahlian"], "")}"?
                </p>
            </Modal>
        </div>
    );
}

export default ProgramKeahlianPage;
