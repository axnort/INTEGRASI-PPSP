import { useState, useEffect, useMemo, useCallback } from "react";
import ActionMenu from "../../components/ActionMenu.jsx";
import { getJabatan, createJabatan, updateJabatan, deleteJabatan } from "../../api/jabatan-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";
import Modal from "../../components/ui/Modal.jsx";
import Badge from "../../components/ui/Badge.jsx";

// Reusable Premium UI Components
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import Button from "../../components/ui/Button.jsx";

function ManageJabatan() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [jabatans, setJabatans] = useState([]);
    const [isLoading, setIsLoading] = useState(false);

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const userMenus = user && Array.isArray(user.menus) ? user.menus.map(m => m.nama_menu) : [];
    const canCreate = userMenus.includes("jabatan_create");
    const canUpdate = userMenus.includes("jabatan_update");
    const canDelete = userMenus.includes("jabatan_delete");

    const [formData, setFormData] = useState({
        deskripsi_jabatan: "",
        is_valid_jabatan: true
    });
    const [editingId, setEditingId] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchData = useCallback(async (targetPage = page, targetPerPage = perPage, targetFilter = searchQuery) => {
        setIsLoading(true);
        try {
            const res = await getJabatan(targetPage, targetPerPage, targetFilter);

            let list = [];
            let metaData = null;

            if (res && res.data) {
                if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    metaData = res.data[1] || null;
                } else if (res.data[0] && Array.isArray(res.data[0].jabatan)) {
                    list = res.data[0].jabatan;
                    metaData = res.data[1];
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }

            setJabatans(list);

            let metaObj = null;
            if (metaData) {
                metaObj = metaData;
            } else if (res?.data?.meta) {
                metaObj = res.data.meta;
            } else if (res?.meta) {
                metaObj = res.meta;
            }

            if (metaObj) {
                setMeta({
                    current_page: metaObj.currentPage || metaObj.current_page || targetPage,
                    per_page: metaObj.perPage || metaObj.per_page || targetPerPage,
                    last_page: metaObj.lastPage || metaObj.last_page || 1,
                    total: metaObj.total || 0
                });
            } else {
                setMeta(null);
            }
        } catch {
            alert.error("Gagal memuat data jabatan.");
        } finally {
            setIsLoading(false);
        }
    }, [page, perPage, searchQuery, alert]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [user, fetchData]);

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = useCallback((item, key) => {
        const valueMap = {
            row_number: jabatans.indexOf(item),
            id_jabatan: item.id_jabatan,
            deskripsi_jabatan: item.deskripsi_jabatan,
            is_valid_jabatan: item.is_valid_jabatan ? 1 : 0
        };
        return valueMap[key] ?? "";
    }, [jabatans]);

    const sortedJabatans = useMemo(() => {
        if (!sortConfig.key) return jabatans;

        return [...jabatans].sort((a, b) => {
            let aValue = getSortValue(a, sortConfig.key);
            let bValue = getSortValue(b, sortConfig.key);

            if (aValue === null || aValue === undefined) aValue = "";
            if (bValue === null || bValue === undefined) bValue = "";

            if (typeof aValue === "string") aValue = aValue.toLowerCase();
            if (typeof bValue === "string") bValue = bValue.toLowerCase();

            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [jabatans, sortConfig, getSortValue]);

    const getRowNumber = (idx) => {
        const currentPage = meta?.current_page || page;
        const rowsPerPage = meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + idx + 1;
    };

    const handleChange = (e) => {
        const { name, value, type, checked } = e.target;
        
        let val = value;
        if (name === "is_valid_jabatan") {
            val = value === "true" || value === "1";
        } else if (type === "checkbox") {
            val = checked;
        }

        setFormData(prev => ({
            ...prev,
            [name]: val
        }));
        if (validationErrors[name]) {
            const errors = { ...validationErrors };
            delete errors[name];
            setValidationErrors(errors);
        }
    };

    const handleEdit = (item) => {
        setEditingId(item.id_jabatan);
        setFormData({
            deskripsi_jabatan: item.deskripsi_jabatan || "",
            is_valid_jabatan: !!item.is_valid_jabatan
        });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(true);
    };

    const handleCreateNew = () => {
        setEditingId(null);
        setFormData({
            deskripsi_jabatan: "",
            is_valid_jabatan: true
        });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(true);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setFormData({ deskripsi_jabatan: "", is_valid_jabatan: true });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(false);
    };

    const handleDelete = async (id) => {
        const confirmed = await alert.confirm({
            title: "Hapus Jabatan",
            message: "Apakah Anda yakin ingin menghapus jabatan ini?",
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;

        try {
            await deleteJabatan(id);
            alert.success("Jabatan berhasil dihapus.");
            fetchData();
        } catch (err) {
            const message = err.message || "Gagal menghapus jabatan.";
            alert.error(message);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const actionTitle = editingId ? "Simpan Perubahan" : "Tambah Jabatan Baru";
        const actionMessage = editingId 
            ? "Apakah Anda yakin ingin menyimpan perubahan data jabatan ini?" 
            : "Apakah Anda yakin ingin menyimpan data jabatan baru ini?";

        const confirmed = await alert.confirm({
            title: actionTitle,
            message: actionMessage,
            confirmText: editingId ? "Ya, simpan" : "Ya, simpan",
            cancelText: "Batal",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        setIsSubmitting(true);
        setErrorMsg("");
        setValidationErrors({});

        const payload = {
            deskripsi_jabatan: formData.deskripsi_jabatan,
            is_valid_jabatan: formData.is_valid_jabatan
        };

        try {
            if (editingId) {
                await updateJabatan(editingId, payload);
                alert.success("Jabatan berhasil diperbarui.");
            } else {
                await createJabatan(payload);
                alert.success("Jabatan baru berhasil ditambahkan.");
            }
            handleCancelEdit();
            fetchData();
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            setErrorMsg(error.message || "Terjadi kesalahan sistem.");
            if (!(error.data && error.data.errors)) {
                alert.error(error.message || "Terjadi kesalahan sistem.");
            }
        } finally {
            setIsSubmitting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const columns = [
        {
            key: "row_number",
            label: "#",
            sortable: true,
            align: "center",
            render: (_, item, idx) => getRowNumber(idx)
        },
        {
            key: "id_jabatan",
            label: "ID",
            sortable: true,
            render: (val) => <code className="adminlte-code">{val}</code>
        },
        {
            key: "deskripsi_jabatan",
            label: "Deskripsi Jabatan",
            sortable: true,
            render: (val) => <span style={{ fontWeight: 600 }}>{val}</span>
        },
        {
            key: "is_valid_jabatan",
            label: "Status",
            sortable: true,
            render: (val) => (
                <Badge variant={val ? "success" : "danger"}>
                    {val ? "AKTIF" : "TIDAK AKTIF"}
                </Badge>
            )
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <ActionMenu actions={[
                        ...(canUpdate ? [{ label: "Ubah", onClick: () => handleEdit(item), color: "var(--brand-secondary-500)" }] : []),
                        ...(canDelete && !!item.is_valid_jabatan ? [{ label: "Hapus", onClick: () => handleDelete(item.id_jabatan), color: "var(--error)" }] : [])
                    ]} />
                </div>
            )
        }
    ];

    return (
        <div style={{ padding: "0" }}>
            <DataTable
                columns={columns}
                data={sortedJabatans}
                loading={isLoading}
                emptyText="Tidak ada data jabatan ditemukan."
                title="Kelola Jabatan"
                searchActions={
                    <SearchInput
                        placeholder="Cari deskripsi jabatan..."
                        value={filterInput}
                        onChange={(val) => {
                            setFilterInput(val);
                            if (val === "") {
                                setPage(1);
                                setSearchQuery("");
                            }
                        }}
                        onSearch={() => {
                            setPage(1);
                            setSearchQuery(filterInput);
                        }}
                    />
                }
                headerActions={
                    canCreate && (
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            <ButtonAdd
                                label="Tambah Jabatan"
                                onClick={handleCreateNew}
                            />
                        </div>
                    )
                }
                meta={meta}
                onPageChange={(newPage) => setPage(newPage)}
                onPageSizeChange={(newSize) => { setPerPage(newSize); setPage(1); }}
                onSort={handleSort}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />

            {/* Modal Overlay for Add/Edit */}
            <Modal
                isOpen={isModalOpen}
                onClose={handleCancelEdit}
                title={editingId ? "Edit Jabatan" : "Tambah Jabatan Baru"}
                subtitle={editingId ? "Perbarui informasi jabatan" : "Tambahkan jabatan baru ke sistem"}
                footer={
                    <>
                        <Button type="button" variant="outline" onClick={handleCancelEdit}>
                            Batal
                        </Button>
                        <Button type="submit" form="jabatanForm" disabled={isSubmitting}>
                            {isSubmitting ? "Menyimpan..." : (editingId ? "Update Jabatan" : "Simpan Jabatan")}
                        </Button>
                    </>
                }
            >
                {errorMsg && (
                    <div style={{ color: "var(--error)", padding: "12px 16px", border: "1px solid var(--error)", backgroundColor: "#FCE8E8", marginBottom: "16px", borderRadius: "8px" }} className="text-body-small">
                        {errorMsg}
                    </div>
                )}

                <form id="jabatanForm" onSubmit={handleSubmit}>
                    <FormInput
                        label="Deskripsi Jabatan"
                        required
                        id="deskripsi_jabatan"
                        name="deskripsi_jabatan"
                        placeholder="Contoh: Guru Matematika, Kepala Sekolah"
                        value={formData.deskripsi_jabatan}
                        onChange={handleChange}
                        maxLength="100"
                        error={validationErrors.deskripsi_jabatan}
                    />

                    <FormSelect
                        label="Status Jabatan"
                        required
                        name="is_valid_jabatan"
                        value={String(formData.is_valid_jabatan)}
                        onChange={handleChange}
                        options={[
                            { value: "true", label: "Aktif" },
                            { value: "false", label: "Tidak Aktif" }
                        ]}
                        placeholder={null}
                        error={validationErrors.is_valid_jabatan}
                        helperText="Jabatan aktif dapat digunakan untuk penugasan karyawan"
                    />
                </form>
            </Modal>
        </div>
    );
}

export default ManageJabatan;
