import { useState, useEffect, useCallback, useMemo } from "react";
import ActionMenu from "../../components/ActionMenu.jsx";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import Modal from "../../components/ui/Modal.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function ListMstEvaluasiMandiri() {
    const user = useAuth();
    const alert = useAlert();

    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");

    const [filter, setFilter] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");

    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(10);

    const [meta, setMeta] = useState(null);

    const [showCreateModal, setShowCreateModal] = useState(false);

    const [formData, setFormData] = useState({
        nama_kompetensi_evaluasi: "",
        is_valid_eval: true,
    });

    const [errorMessage, setErrorMessage] = useState({});

    const [showManageModal, setShowManageModal] = useState(false);
    const [manageId, setManageId] = useState(null);

    const userMenus =
        user && Array.isArray(user.user.menus)
            ? user.user.menus.map((m) => m.nama_menu)
            : [];

    const canUpdate =
        userMenus.includes(
            "mst_evaluasi_mandiri_update"
        );

    const canDelete =
        userMenus.includes(
            "mst_evaluasi_mandiri_delete"
        );

    const canCreate = userMenus.includes("mst_evaluasi_mandiri_create");

    const getHeaders = (isJson = true) => {
        const headers = {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            Accept: "application/json",
        };

        if (isJson) {
            headers["Content-Type"] = "application/json";
        }

        return headers;
    };

    const fetchData = useCallback(
        async (page = 1, searchQuery = appliedFilter) => {
            setLoading(true);
            setErrorMsg("");

            try {
                const url = new URL(
                    `${API_URL}/mst-evaluasi-mandiri`
                );

                url.searchParams.append("page", page);
                url.searchParams.append("per_page", perPage);

                if (searchQuery) {
                    url.searchParams.append(
                        "filter",
                        searchQuery
                    );
                }

                const response = await fetch(url, {
                    headers: getHeaders(false),
                });

                const responseBody = await response.json();

                if (
                    !response.ok ||
                    !responseBody.status
                ) {
                    throw new Error(
                        responseBody.message ||
                            "Gagal mengambil data."
                    );
                }

                const [listPayload, paginationData] =
                    responseBody.data;

                const rawData =
                    listPayload?.data ??
                    listPayload ??
                    [];

                setData(rawData);

                if (paginationData) {
                    setMeta(paginationData);
                } else {
                    setMeta(null);
                }
            } catch (error) {
                setErrorMsg(error.message);
                alert.error(error.message);
            } finally {
                setLoading(false);
            }
        },
        [appliedFilter, perPage]
    );

    useEffect(() => {
        fetchData(currentPage, appliedFilter);
    }, [currentPage, appliedFilter, fetchData]);

    const handleSearch = () => {
        setAppliedFilter(filter.trim());
        setCurrentPage(1);
    };

    const getRowNumber = (idx) => {
        const currPage =
            meta?.current_page || currentPage;

        return (
            (currPage - 1) * perPage +
            idx +
            1
        );
    };

    const openManageModal = (item) => {
        setManageId(item);

        setFormData({
            nama_kompetensi_evaluasi:
                item.nama_kompetensi_evaluasi || "",
            is_valid_eval:
                Boolean(item.is_valid_eval),
        });

        setErrorMessage({});
        setShowManageModal(true);
    };

    const columns = useMemo(
        () => [
            {
                key: "idx",
                label: "#",
                align: "center",
                className: "text-center",
                headerClassName: "text-center",
                sortable: false,
                render: (_, __, idx) =>
                    getRowNumber(idx),
            },
            {
                key: "nama_kompetensi_evaluasi",
                label: "Nama Kompetensi",
                render: (val) => val || "-",
            },
            {
                key: "is_valid_eval",
                label: "Status",
                render: (val) => (
                    <span
                        className={`badge ${
                            val
                                ? "bg-success"
                                : "bg-danger"
                        }`}
                    >
                        {val
                            ? "Aktif"
                            : "Nonaktif"}
                    </span>
                ),
            },
            {
                key: "actions",
                label: "Aksi",
                sortable: false,
                align: "center",
                render: (_, item) => (
                    <ActionMenu
                        actions={[
                            ...(canUpdate
                                ? [{
                                    label: "Ubah",
                                    onClick: () =>
                                        openManageModal(item),
                                    color:
                                        "var(--brand-primary-500)",
                                }]
                                : []),

                            ...(canDelete
                                ? [{
                                    label: "Hapus",
                                    onClick: () =>
                                        handleDelete(item),
                                    color:
                                        "var(--text-alert)",
                                }]
                                : []),
                        ]}
                    />
                ),
            },
        ],
        [meta, currentPage, perPage]
    );

    // CREATE METHODS
    const handleFormChange = (e) => {
    const { name, value, type, checked } = e.target;
        setFormData((prev) => ({
            ...prev,
            [name]:
                type === "checkbox"
                    ? checked
                    : value,
        }));
    };

    const handleCreate = async (e) => {
        e.preventDefault();

        const confirmed = await alert.confirm({
            title: "Simpan Kompetensi",
            message:
                "Apakah Anda yakin ingin menyimpan kompetensi ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        try {
            setErrorMessage({});

            const response = await fetch(
                `${API_URL}/mst-evaluasi-mandiri/create`,
                {
                    method: "POST",
                    headers: getHeaders(),
                    body: JSON.stringify({
                        nama_kompetensi_evaluasi:
                            formData.nama_kompetensi_evaluasi,
                        is_valid_eval:
                            formData.is_valid_eval ? 1 : 0,
                    }),
                }
            );

            const responseBody =
                await response.json();

            if (response.ok) {
                alert.success(
                    responseBody.message ||
                        "Data berhasil disimpan."
                );

                fetchData(
                    currentPage,
                    appliedFilter
                );

                setShowCreateModal(false);

                setFormData({
                    nama_kompetensi_evaluasi: "",
                    is_valid_eval: true,
                });

                return;
            }

            if (response.status === 422) {
                setErrorMessage(
                    responseBody.errors || {}
                );
            }

            alert.error(
                responseBody.message ||
                    "Gagal menyimpan data."
            );
        } catch (error) {
            alert.error(
                error.message ||
                    "Terjadi kesalahan sistem."
            );
        }
    };

    // UPDATE METHOD
    const handleUpdate = async (e) => {
        e.preventDefault();

        const confirmed = await alert.confirm({
            title: "Ubah Kompetensi",
            message:
                "Apakah Anda yakin ingin mengubah kompetensi ini?",
            confirmText: "Ya, ubah",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        try {
            setErrorMessage({});

            const response = await fetch(
                `${API_URL}/mst-evaluasi-mandiri/update/${manageId.id_mst_evaluasi_mandiri}`,
                {
                    method: "PUT",
                    headers: getHeaders(),
                    body: JSON.stringify({
                        nama_kompetensi_evaluasi:
                            formData.nama_kompetensi_evaluasi,
                        is_valid_eval:
                            Boolean(formData.is_valid_eval),
                    }),
                }
            );

            const responseBody =
                await response.json();

            if (response.ok) {
                alert.success(
                    responseBody.message ||
                        "Data berhasil diperbarui."
                );

                fetchData(
                    currentPage,
                    appliedFilter
                );

                setShowManageModal(false);

                return;
            }

            if (response.status === 422) {
                setErrorMessage(
                    responseBody.errors || {}
                );
            }

            alert.error(
                responseBody.message ||
                    "Gagal memperbarui data."
            );
        } catch (error) {
            alert.error(
                error.message ||
                    "Terjadi kesalahan sistem."
            );
        }
    };

    // DELETE METHODS
    const handleDelete = async (item) => {
        const confirmed = await alert.confirm({
            title: "Hapus Kompetensi",
            message: `Apakah Anda yakin ingin menghapus "${item.nama_kompetensi_evaluasi}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        try {
            const response = await fetch(
                `${API_URL}/mst-evaluasi-mandiri/${item.id_mst_evaluasi_mandiri}`,
                {
                    method: "DELETE",
                    headers: getHeaders(false),
                }
            );

            const responseBody = await response.json();

            if (response.ok) {
                alert.success(
                    responseBody.message ||
                    "Data berhasil dihapus."
                );

                fetchData(
                    currentPage,
                    appliedFilter
                );

                return;
            }

            alert.error(
                responseBody.message ||
                "Gagal menghapus data."
            );
        } catch (error) {
            alert.error(
                error.message ||
                "Terjadi kesalahan sistem."
            );
        }
    };

    return (
        <div>
            <DataTable
                title="Kelola Item Evaluasi Mandiri"
                columns={columns}
                data={data}
                loading={loading}
                meta={meta}
                error={errorMsg}
                searchActions={
                    <SearchInput
                        value={filter}
                        onChange={(val) =>
                            setFilter(val)
                        }
                        onSearch={handleSearch}
                        placeholder="Cari kompetensi..."
                    />
                }
                headerActions={
                    canCreate ? <Button
                        size="sm"
                        onClick={() =>
                            setShowCreateModal(true)
                        }
                    >
                        Tambah Kompetensi
                    </Button> : null
                }
                onPageChange={(page) =>
                    setCurrentPage(page)
                }
                onPageSizeChange={(size) => {
                    setPerPage(size);
                    setCurrentPage(1);
                }}
            />

            {/* CREATE MODAL */}
            <Modal
                isOpen={showCreateModal}
                onClose={() =>
                    setShowCreateModal(false)
                }
                title="Tambah Kompetensi"
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() =>
                                setShowCreateModal(false)
                            }
                        >
                            Tutup
                        </Button>

                        <Button
                            type="submit"
                            form="form-create"
                            variant="primary"
                        >
                            Simpan
                        </Button>
                    </>
                }
            >
                <form
                    id="form-create"
                    onSubmit={handleCreate}
                >
                    <FormInput
                        label="Nama Kompetensi"
                        name="nama_kompetensi_evaluasi"
                        // value={
                        //     formData.nama_kompetensi_evaluasi
                        // }
                        onChange={handleFormChange}
                        error={
                            errorMessage
                                .nama_kompetensi_evaluasi
                        }
                    />

                    <div className="mb-3">
                        <label className="form-label">
                            Status Aktif
                        </label>

                        <div className="form-check">
                            <input
                                type="checkbox"
                                className="form-check-input"
                                id="is_valid_eval"
                                name="is_valid_eval"
                                // checked={
                                //     formData.is_valid_eval
                                // }
                                checked={true}
                                onChange={
                                    handleFormChange
                                }
                            />

                            <label
                                htmlFor="is_valid_eval"
                                className="form-check-label"
                            >
                                Aktif
                            </label>
                        </div>
                    </div>
                </form>
            </Modal>

            {/* EDIT MODAL */}
            <Modal
                isOpen={showManageModal}
                onClose={() =>
                    setShowManageModal(false)
                }
                title="Ubah Kompetensi"
                footer={
                    <>
                        <Button
                            variant="outline"
                            onClick={() =>
                                setShowManageModal(false)
                            }
                        >
                            Batal
                        </Button>

                        <Button
                            type="submit"
                            form="form-update"
                            variant="primary"
                        >
                            Simpan
                        </Button>
                    </>
                }
            >
                <form
                    id="form-update"
                    onSubmit={handleUpdate}
                >
                    <FormInput
                        label="Nama Kompetensi"
                        name="nama_kompetensi_evaluasi"
                        value={
                            formData.nama_kompetensi_evaluasi
                        }
                        onChange={handleFormChange}
                        error={
                            errorMessage
                                .nama_kompetensi_evaluasi
                        }
                    />

                    <div className="mb-3">
                        <label className="form-label">
                            Status Aktif
                        </label>

                        <div className="form-check">
                            <input
                                type="checkbox"
                                className="form-check-input"
                                id="edit_is_valid_eval"
                                name="is_valid_eval"
                                checked={
                                    formData.is_valid_eval
                                }
                                onChange={
                                    handleFormChange
                                }
                            />

                            <label
                                htmlFor="edit_is_valid_eval"
                                className="form-check-label"
                            >
                                Aktif
                            </label>
                        </div>
                    </div>
                </form>
            </Modal>
        </div>
    );
}

export default ListMstEvaluasiMandiri;
