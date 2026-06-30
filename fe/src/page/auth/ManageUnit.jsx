import { useState, useEffect, useMemo, useCallback } from "react";
import ActionMenu from "../../components/ActionMenu.jsx";
import { getUnit, createUnit, updateUnit, deleteUnit } from "../../api/unit-api.js";
import { useAuth } from "../../context/AuthContext.jsx";
import { Navigate } from "react-router";
import { useAlert } from "../../hooks/useAlert.js";

// Reusable Premium UI Components
import DataTable from "../../components/ui/DataTable.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonAdd } from "../../components/ui/Buttons.jsx";
import Button from "../../components/ui/Button.jsx";
import Modal from "../../components/ui/Modal.jsx";

function ManageUnit() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [units, setUnits] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    
    // Pagination & Search
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });
    
    // Authorization flags
    const userMenus = user && Array.isArray(user.menus) ? user.menus.map(m => m.nama_menu) : [];
    const canCreate = userMenus.includes("unit_create");
    const canUpdate = userMenus.includes("unit_update");
    const canDelete = userMenus.includes("unit_delete");
    
    // Form state
    const [formData, setFormData] = useState({
        kode_unit: "",
        nama_unit: ""
    });
    const [editingId, setEditingId] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchData = useCallback(async (targetPage = page, targetPerPage = perPage, targetFilter = searchQuery) => {
        setIsLoading(true);
        setErrorMsg("");
        try {
            const res = await getUnit(targetPage, targetPerPage, targetFilter);
            
            let list = [];
            let metaData = null;

            if (res && res.data) {
                if (res.data[0] && Array.isArray(res.data[0].data)) {
                    list = res.data[0].data;
                    metaData = res.data[1] || null;
                } else if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    metaData = res.data[1] || null;
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }
            
            setUnits(list.filter(item => item !== null && typeof item === "object"));
            
            let metaObj = null;
            if (metaData) {
                metaObj = metaData;
            } else if (res && res.data && res.data.meta) {
                metaObj = res.data.meta;
            } else if (res && res.meta) {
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
        } catch (error) {
            setErrorMsg("Gagal memuat data unit.");
            alert.error("Gagal memuat data unit.");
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
            row_number: units.indexOf(item),
            id_unit: item.id_unit,
            kode_unit: item.kode_unit,
            nama_unit: item.nama_unit
        };
        return valueMap[key] ?? "";
    }, [units]);

    const sortedUnits = useMemo(() => {
        if (!sortConfig.key) return units;

        return [...units].sort((a, b) => {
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
    }, [units, sortConfig, getSortValue]);

    const getRowNumber = (idx) => {
        const currentPage = meta?.current_page || page;
        const rowsPerPage = meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + idx + 1;
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (validationErrors[name]) {
            const errors = { ...validationErrors };
            delete errors[name];
            setValidationErrors(errors);
        }
    };

    const handleEdit = (item) => {
        setEditingId(item.id_unit);
        setFormData({
            kode_unit: item.kode_unit || "",
            nama_unit: item.nama_unit || ""
        });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(true);
    };

    const handleCreateNew = () => {
        setEditingId(null);
        setFormData({
            kode_unit: "",
            nama_unit: ""
        });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(true);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setFormData({ kode_unit: "", nama_unit: "" });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(false);
    };

    const handleDelete = async (id) => {
        const confirmed = await alert.confirm({
            title: "Hapus Unit",
            message: "Apakah Anda yakin ingin menghapus unit ini?",
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;
        
        try {
            await deleteUnit(id);
            alert.success("Unit berhasil dihapus.");
            fetchData();
        } catch (err) {
            const message = err.message || "Gagal menghapus unit.";
            alert.error(message);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const actionTitle = editingId ? "Simpan Perubahan" : "Tambah Unit Baru";
        const actionMessage = editingId 
            ? "Apakah Anda yakin ingin menyimpan perubahan data unit ini?" 
            : "Apakah Anda yakin ingin menyimpan data unit baru ini?";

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
            kode_unit: formData.kode_unit,
            nama_unit: formData.nama_unit
        };

        try {
            if (editingId) {
                await updateUnit(editingId, payload);
                alert.success("Unit berhasil diperbarui.");
            } else {
                await createUnit(payload);
                alert.success("Unit baru berhasil ditambahkan.");
            }
            handleCancelEdit();
            fetchData();
        } catch (error) {
            if (error.data && error.data.errors) {
                setValidationErrors(error.data.errors);
            }
            setErrorMsg(error.message || "Terjadi kesalahan sistem saat menyimpan data.");
            if (!(error.data && error.data.errors)) {
                alert.error(error.message || "Terjadi kesalahan sistem saat menyimpan data.");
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
            key: "id_unit",
            label: "ID",
            sortable: true,
            render: (val) => <code className="adminlte-code">{val}</code>
        },
        {
            key: "kode_unit",
            label: "Kode Unit",
            sortable: true,
            render: (val) => <span style={{ fontWeight: 600 }}>{val}</span>
        },
        {
            key: "nama_unit",
            label: "Nama Unit",
            sortable: true,
            render: (val) => <span>{val}</span>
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
                        ...(canDelete ? [{ label: "Hapus", onClick: () => handleDelete(item.id_unit), color: "var(--error)" }] : [])
                    ]} />
                </div>
            )
        }
    ];

    return (
        <div style={{ padding: "0" }}>
            <DataTable
                columns={columns}
                data={sortedUnits}
                loading={isLoading}
                emptyText="Tidak ada data unit ditemukan."
                title="Kelola Unit"
                searchActions={
                    <SearchInput
                        placeholder="Cari unit..."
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
                                label="Tambah Unit"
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

            {/* Modal Overlay */}
            <Modal
                isOpen={isModalOpen}
                onClose={handleCancelEdit}
                title={editingId ? "Edit Unit" : "Tambah Unit Baru"}
                subtitle={editingId ? "Perbarui informasi unit" : "Tambahkan unit baru ke sistem"}
                footer={
                    <>
                        <Button type="button" variant="outline" onClick={handleCancelEdit}>
                            Batal
                        </Button>
                        <Button type="submit" form="unitForm" disabled={isSubmitting}>
                            {isSubmitting ? "Menyimpan..." : (editingId ? "Update Unit" : "Simpan Unit")}
                        </Button>
                    </>
                }
            >
                {errorMsg && (
                    <div style={{ color: "var(--error)", padding: "12px 16px", border: "1px solid var(--error)", backgroundColor: "#FCE8E8", marginBottom: "16px", borderRadius: "8px" }} className="text-body-small">
                        {errorMsg}
                    </div>
                )}

                <form id="unitForm" onSubmit={handleSubmit}>
                    <FormInput
                        label="Kode Unit"
                        required
                        id="kode_unit"
                        name="kode_unit"
                        placeholder="Contoh: RPL, KUR, MNG"
                        value={formData.kode_unit}
                        onChange={handleChange}
                        maxLength="50"
                        error={validationErrors.kode_unit}
                    />

                    <FormInput
                        label="Nama Unit"
                        required
                        id="nama_unit"
                        name="nama_unit"
                        placeholder="Contoh: Guru RPL, Kurikulum, Manajemen"
                        value={formData.nama_unit}
                        onChange={handleChange}
                        maxLength="100"
                        error={validationErrors.nama_unit}
                    />
                </form>
            </Modal>
        </div>
    );
}

export default ManageUnit;
