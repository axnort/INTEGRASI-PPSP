import { useState, useEffect, useMemo, useCallback } from "react";
import ActionMenu from "../../components/ActionMenu.jsx";
import { getSiMenu, createSiMenu, updateSiMenu, deleteSiMenu } from "../../api/simenu-api.js";
import { getSi } from "../../api/si-api.js";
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

function ManageSiMenu() {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [menus, setMenus] = useState([]);
    const [siList, setSiList] = useState([]);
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
    const canCreate = userMenus.includes("si_menu_create");
    const canUpdate = userMenus.includes("si_menu_update");
    const canDelete = userMenus.includes("si_menu_delete");

    // Form state
    const [formData, setFormData] = useState({
        id_si: "",
        nama_menu: "",
        deskripsi_menu: ""
    });
    const [editingId, setEditingId] = useState(null);
    const [validationErrors, setValidationErrors] = useState({});
    const [errorMsg, setErrorMsg] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchSiList = useCallback(async () => {
        try {
            const res = await getSi(null, null);
            let list = [];
            if (res && res.data) {
                if (res.data[0] && Array.isArray(res.data[0].data)) {
                    list = res.data[0].data;
                } else if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }
            setSiList(list.filter(si => si !== null && typeof si === 'object'));
        } catch (error) {
            console.error("Gagal memuat data SI", error);
        }
    }, []);

    const fetchData = useCallback(async (targetPage = page, targetPerPage = perPage, targetFilter = searchQuery) => {
        setIsLoading(true);
        try {
            const res = await getSiMenu(targetPage, targetPerPage, targetFilter);

            let list = [];
            let metaData = null;

            if (res && res.data) {
                if (Array.isArray(res.data[0])) {
                    list = res.data[0];
                    metaData = res.data[1] || null;
                } else if (res.data[0] && Array.isArray(res.data[0].data)) {
                    list = res.data[0].data;
                    metaData = res.data[1];
                } else if (res.data.data && Array.isArray(res.data.data)) {
                    list = res.data.data;
                } else if (Array.isArray(res.data)) {
                    list = res.data;
                }
            } else if (Array.isArray(res)) {
                list = res;
            }

            setMenus(list);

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
        } catch {
            alert.error("Gagal memuat data SI-Menu.");
        } finally {
            setIsLoading(false);
        }
    }, [page, perPage, searchQuery, alert]);

    useEffect(() => {
        if (user) {
            fetchData();
            fetchSiList();
        }
    }, [user, fetchData, fetchSiList]);

    const handleSort = (key, direction) => {
        setSortConfig({ key, direction });
    };

    const getSortValue = useCallback((item, key) => {
        const valueMap = {
            row_number: menus.indexOf(item),
            id_si_role_menu: item.id_si_role_menu,
            nama_menu: item.nama_menu,
            deskripsi_menu: item.deskripsi_menu,
            nama_si: item.si?.nama_si || item.nama_si || siList.find(si => si.id_si === item.id_si)?.nama_si || `ID: ${item.id_si}`
        };
        return valueMap[key] ?? "";
    }, [menus, siList]);

    const sortedMenus = useMemo(() => {
        if (!sortConfig.key) return menus;

        return [...menus].sort((a, b) => {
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
    }, [menus, sortConfig, getSortValue]);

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
        setEditingId(item.id_si_role_menu);
        setFormData({
            id_si: item.id_si || "",
            nama_menu: item.nama_menu || "",
            deskripsi_menu: item.deskripsi_menu || ""
        });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(true);
    };

    const handleCreateNew = () => {
        setEditingId(null);
        setFormData({
            id_si: "",
            nama_menu: "",
            deskripsi_menu: ""
        });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(true);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setFormData({ id_si: "", nama_menu: "", deskripsi_menu: "" });
        setValidationErrors({});
        setErrorMsg("");
        setIsModalOpen(false);
    };

    const handleDelete = async (id) => {
        const confirmed = await alert.confirm({
            title: "Hapus Menu",
            message: "Apakah Anda yakin ingin menghapus menu ini?",
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });
        if (!confirmed) return;

        try {
            await deleteSiMenu(id);
            alert.success("Menu berhasil dihapus.");
            fetchData();
        } catch (err) {
            const message = err.message || "Gagal menghapus menu.";
            alert.error(message);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        const actionTitle = editingId ? "Simpan Perubahan" : "Tambah Menu Baru";
        const actionMessage = editingId 
            ? "Apakah Anda yakin ingin menyimpan perubahan data menu ini?" 
            : "Apakah Anda yakin ingin menyimpan data menu baru ini?";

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

        try {
            if (editingId) {
                const updatePayload = {
                    id_si: formData.id_si,
                    deskripsi_menu: formData.deskripsi_menu
                };
                await updateSiMenu(editingId, updatePayload);
                alert.success("Menu berhasil diperbarui.");
            } else {
                await createSiMenu({ ...formData });
                alert.success("Menu baru berhasil ditambahkan.");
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
            key: "id_si_role_menu",
            label: "ID Menu",
            sortable: true,
            render: (val) => <code className="adminlte-code">{val}</code>
        },
        {
            key: "nama_menu",
            label: "Nama Menu",
            sortable: true,
            render: (val) => <span style={{ fontWeight: 600 }}>{val}</span>
        },
        {
            key: "deskripsi_menu",
            label: "Deskripsi",
            sortable: true,
            render: (val) => <span style={{ whiteSpace: "normal" }}>{val}</span>
        },
        {
            key: "nama_si",
            label: "Sistem Informasi",
            sortable: true,
            render: (_, item) => {
                const name = item.si?.nama_si || item.nama_si || siList.find(si => si.id_si === item.id_si)?.nama_si || `ID: ${item.id_si}`;
                return (
                    <Badge variant="info">
                        {name}
                    </Badge>
                );
            }
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <ActionMenu actions={[
                        ...(canUpdate ? [{ label: "Edit", onClick: () => handleEdit(item), color: "var(--brand-secondary-500)" }] : []),
                        ...(canDelete ? [{ label: "Hapus", onClick: () => handleDelete(item.id_si_role_menu), color: "var(--error)" }] : [])
                    ]} />
                </div>
            )
        }
    ];

    return (
        <div style={{ padding: "0" }}>
            <DataTable
                columns={columns}
                data={sortedMenus}
                loading={isLoading}
                emptyText="Tidak ada data SI-Menu ditemukan."
                title="Kelola SI Menu"
                searchActions={
                    <SearchInput
                        placeholder="Cari nama atau deskripsi..."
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
                                label="Tambah Menu"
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
                title={editingId ? "Edit Menu" : "Tambah Menu Baru"}
                subtitle={editingId ? "Perbarui informasi menu" : "Tambahkan menu baru ke sistem informasi"}
                footer={
                    <>
                        <Button type="button" variant="outline" onClick={handleCancelEdit}>
                            Batal
                        </Button>
                        <Button type="submit" form="menuForm" disabled={isSubmitting}>
                            {isSubmitting ? "Menyimpan..." : (editingId ? "Update Menu" : "Simpan Menu")}
                        </Button>
                    </>
                }
            >
                {errorMsg && (
                    <div style={{ color: "var(--error)", padding: "12px 16px", border: "1px solid var(--error)", backgroundColor: "#FCE8E8", marginBottom: "16px", borderRadius: "8px" }} className="text-body-small">
                        {errorMsg}
                    </div>
                )}

                <form id="menuForm" onSubmit={handleSubmit}>
                    <FormSelect
                        label="Sistem Informasi (SI)"
                        required
                        name="id_si"
                        value={formData.id_si}
                        onChange={handleChange}
                        options={siList.map(si => ({
                            value: String(si.id_si),
                            label: `${si.nama_si} (${si.id_si})`
                        }))}
                        placeholder="-- Pilih Sistem Informasi --"
                        error={validationErrors.id_si}
                    />

                    <FormInput
                        label={`Nama Menu ${editingId ? "(Tidak dapat diubah)" : ""}`}
                        required={!editingId}
                        id="nama_menu"
                        name="nama_menu"
                        placeholder="Contoh: read, create, update, delete"
                        value={formData.nama_menu}
                        onChange={handleChange}
                        disabled={editingId !== null}
                        maxLength="25"
                        error={validationErrors.nama_menu}
                    />

                    <FormInput
                        label="Deskripsi Menu"
                        required
                        id="deskripsi_menu"
                        name="deskripsi_menu"
                        placeholder="Contoh: Membaca data karyawan"
                        value={formData.deskripsi_menu}
                        onChange={handleChange}
                        maxLength="100"
                        error={validationErrors.deskripsi_menu}
                    />
                </form>
            </Modal>
        </div>
    );
}

export default ManageSiMenu;
