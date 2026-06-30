import { useState, useEffect, useCallback, useMemo } from "react";
import ManageMstPkg from "./ManageMstPkg.jsx";
import ActionMenu from "../../components/ActionMenu.jsx";
import Pagination from "../../components/Pagination.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import { writeCachedPkgItems } from "../../helper/pkg-item-cache.js";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import Modal from "../../components/ui/Modal.jsx";
import Button from "../../components/ui/Button.jsx";
import FormInput from "../../components/ui/FormInput.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import { createPkg } from "../../api/pkg-api.js";
import { useAuth } from "../../context/AuthContext.jsx";

const API_URL = import.meta.env.VITE_API_URL || import.meta.env.API_URL || "http://127.0.0.1:8000/api";

function ListMstPkg() {
    const alert = useAlert();
    const user = useAuth();
    const [itemList, setItemList] = useState([]);
    const [loading, setLoading] = useState(true);
    const [errorMsg, setErrorMsg] = useState("");
    const [filter, setFilter] = useState("");
    const [appliedFilter, setAppliedFilter] = useState("");
    const [currentPage, setCurrentPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [totalItems, setTotalItems] = useState(0);
    const [perPage, setPerPage] = useState(10);
    const [showManageModal, setShowManageModal] = useState(false);
    const [manageId, setManageId] = useState(null);
    const [meta, setMeta] = useState(null);
    const [formData, setFormData] = useState({})
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [errorMessage, setErrorMessage] = useState({});

    const userMenus = user && Array.isArray(user.user.menus) ? user.user.menus.map(m => m.nama_menu) : [];
    const canUpdate = userMenus.includes('mst_pkg_update');
    const canDelete = userMenus.includes('mst_pkg_delete');
    const canCreate = userMenus.includes('mst_pkg_create');

    console.log(userMenus);

    const getHeaders = (isJson = true) => {
        const headers = {
            'Authorization': `Bearer ${localStorage.getItem("token")}`,
            'Accept': 'application/json'
        };
        if (isJson) headers['Content-Type'] = 'application/json';
        return headers;
    };

    const openManageModal = (id = null) => {
        setManageId(id);
        setShowManageModal(true);
        setFormData(id);
        console.log(id);
    };

    const closeManageModal = () => {
        setShowManageModal(false);
        setManageId(null);
    };

    const fetchItems = useCallback(async (page = 1, searchQuery = appliedFilter) => {
        setLoading(true);
        setErrorMsg("");
        try {
            const token = localStorage.getItem("token");
            const url = new URL(`${API_URL}/mst-pkg`);
            url.searchParams.append("page", page);
            url.searchParams.append("per_page", perPage);
            url.searchParams.append("include_inactive", "1");
            if (searchQuery) {
                url.searchParams.append("filter", searchQuery);
            }

            const response = await fetch(url, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                },
            });
            const data = await response.json();

            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal mengambil data item PKG.");
            }

            const [listPayload, paginationData] = data.data;
            const rawList = (listPayload && listPayload.data) ? listPayload.data : (listPayload || []);
            setItemList(rawList);
            writeCachedPkgItems(rawList);

            if (paginationData) {
                setCurrentPage(paginationData.current_page);
                setTotalPages(paginationData.last_page);
                setTotalItems(paginationData.total);
                setMeta(paginationData);
            } else {
                setTotalPages(1);
                setTotalItems(rawList.length);
                setMeta(null);
            }
        } catch (error) {
            setErrorMsg(error.message);
        } finally {
            setLoading(false);
        }
    }, [appliedFilter, perPage]);

    useEffect(() => {
        fetchItems(currentPage, appliedFilter);
    }, [currentPage, fetchItems, appliedFilter]);

    const handleManageSuccess = () => {
        closeManageModal();
        fetchItems(currentPage, appliedFilter);
    };

    const handleSearch = (event) => {
        // event.preventDefault();
        setAppliedFilter(filter.trim());
        setCurrentPage(1);
        fetchItems(1);
    };

    const handleToggleStatus = async (item) => {
        const activating = Boolean(item.is_delete);
        const confirmed = await alert.confirm({
            title: "Konfirmasi Status",
            message: `Apakah Anda yakin ingin ${activating ? "mengaktifkan" : "menonaktifkan"} kompetensi "${item.nama_kompetensi_pkg}"?${activating ? " Item akan kembali tersedia untuk guru." : " Item nonaktif tidak akan muncul di tampilan guru."}`,
            confirmText: activating ? "Ya, aktifkan" : "Ya, nonaktifkan",
            confirmClassName: "btn-primary",
        });
        if (!confirmed) return;

        try {
            const token = localStorage.getItem("token");
            const response = await fetch(`${API_URL}/mst-pkg/update/${item.id_mst_pkg}`, {
                method: "PUT",
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ is_delete: item.is_delete ? 0 : 1 }),
            });
            const data = await response.json();

            if (!response.ok || !data.status) {
                throw new Error(data.message || "Gagal memperbarui status item PKG.");
            }

            fetchItems(currentPage, appliedFilter);
            alert.success(`Kompetensi berhasil ${activating ? "diaktifkan" : "dinonaktifkan"}.`);
        } catch (error) {
            alert.error(error.message);
        }
    };

    const getRowNumber = (idx) => {
        const currPage = meta?.current_page || currentPage;
        return (currPage - 1) * perPage + idx + 1;
    }

    // Columns Definition for DataTable
    const columns = useMemo(() => [
        {
            key: "idx",
            label: "#",
            align: "center",
            className: "text-center",
            headerClassName: "text-center",
            sortable: false,
            render: (_, __, idx) => getRowNumber(idx)
        },
        {
            key: "nama_kompetensi_pkg",
            label: "Nama Kompetensi",
            render: (val) => val || '-'
        },
        {
            key: "jenis_kompetensi_pkg",
            label: "Jenis",
            render: (val) => val || '-'
        },
        {
            key: "bobot_kompetensi_pkg",
            label: "Bobot",
            render: (val) => val || '-'
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_, item) => (
                <div onClick={(e) => e.stopPropagation()}>
                    <ActionMenu
                        actions={[
                            ...(canUpdate
                                ? [{
                                    label: "Ubah",
                                    onClick: () => openManageModal(item),
                                    color: "var(--brand-primary-500)"
                                }]
                                : []),

                            ...(canDelete
                                ? [{
                                    label: "Hapus",
                                    onClick: () => handleToggleStatus(item),
                                    color: "var(--text-alert)"
                                }]
                                : [])
                        ]}
                    />
                </div>
            )
        }
    ], [meta, currentPage, perPage]);


    /*
     *
     * CREATE METHODS
     *  
     */
    const handleCreate = async (e) => {
        e.preventDefault();

        const confirmed = await alert.confirm({
            title: "Simpan Item PKG",
            message: "Apakah Anda yakin ingin menyimpan item PKG ini?",
            confirmText: "Ya, simpan",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        const data = formData;

        console.log(data);

        const response = await fetch(`${API_URL}/mst-pkg/create`, {
            method: "POST",
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        const responseBody = await response.json();
        
        if (response.ok) {
            alert.success(responseBody.message);
            fetchItems(currentPage, filter);
            setShowCreateModal(false);
        } else if (response.status === 422) {
            setErrorMessage(responseBody.errors);
            alert.error(responseBody.message);
        } else {
            alert.error(responseBody.message);
        }
    }
    
    /*
     *
     * EDITING METHODS
     *  
     */

    const handleSubmit = async (e) => { 
        e.preventDefault();

        const confirmed = await alert.confirm({
            title: "Ubah Item PKG",
            message: "Apakah Anda yakin ingin mengubah item PKG ini?",
            confirmText: "Ya, ubah",
            confirmClassName: "btn-primary",
        });

        if (!confirmed) return;

        const data = formData;

        console.log(data);

        const response = await fetch(`${API_URL}/mst-pkg/update/${manageId.id_mst_pkg}`, {
            method: "PUT",
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        const responseBody = await response.json();
        
        if (response.ok) {
            alert.success(responseBody.message);
            fetchItems(currentPage, filter);
            setShowManageModal(false);
        } else if (response.status === 422) {
            setErrorMessage(responseBody.errors);
            alert.error(responseBody.message);
        } else {
            alert.error(responseBody.message);
        }
    }

    const handleFormChange = (e) => {
        const {name, value} = e.target;
        setFormData(prev => {
            return { ...prev, [name]: value };
        });
        console.log(formData);
    }
    

    return (
        <div>
            <DataTable
                title="Kelola PKG"
                columns={columns}
                data={itemList}
                loading={loading}
                headerActions={
                    canCreate ? <Button
                                size="sm"
                                onClick={() => setShowCreateModal(true)}
                            >
                                Tambah Item PKG
                            </Button> : null
                }
                searchActions={
                    <SearchInput
                        value={filter}
                        onChange={(val) => setFilter(val)}
                        onSearch={() => handleSearch()}
                        placeholder="Cari izin..."
                    />
                }
                meta={meta}
                onPageChange={(newPage) => setCurrentPage(newPage)}
                onPageSizeChange={(newSize) => { setPerPage(newSize); setCurrentPage(1); }}
                // onSort={handleSort}
                // sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            >

            </DataTable>

            {/* Create Modal */}
            <Modal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                title="Tambah Item PKG"
                footer={
                    <>
                        <Button variant="outline" onClick={() => setShowCreateModal(false)}>Tutup</Button>
                        <Button type="submit" form="submit-form" variant="primary">Simpan</Button> 
                    </>
                }
            >
                <form id="submit-form" onSubmit={handleCreate}>
                    <FormInput 
                        label="Nama Kompetensi"
                        name="nama_kompetensi_pkg"
                        onChange={handleFormChange}
                        error={errorMessage.nama_kompetensi_pkg}
                    />
                    <FormSelect 
                        label="Jenis Kompetensi"
                        name="jenis_kompetensi_pkg"
                        options={["Pedagogik", "Kepribadian", "Sosial", "Profesional", "Disiplin", "Integritas"].map((val) => ({ value: val, label: val }))}
                        onChange={handleFormChange}
                        error={errorMessage.jenis_kompetensi_pkg}
                    />
                    <FormInput
                        label="Bobot Kompetensi"
                        name="bobot_kompetensi_pkg"
                        type="number"
                        onChange={handleFormChange}
                        error={errorMessage.bobot_kompetensi_pkg}
                    />
                </form>
            </Modal>

            {/* Edit Modal */}
            {
                manageId && (
                    <Modal
                        isOpen={showManageModal}
                        onClose={() => setShowManageModal(false)}
                        title="Ubah Item PKG"
                        footer={
                            <>
                                <Button variant="outline" onClick={() => setShowManageModal(false)}>Batal</Button>
                                <Button type="submit" variant="primary" form="form-update">Simpan</Button> 
                            </>
                        }
                    >
                        <form id="form-update" onSubmit={handleSubmit}>
                            <FormInput 
                                label="Nama Kompetensi"
                                name="nama_kompetensi_pkg"
                                value={formData.nama_kompetensi_pkg}
                                onChange={handleFormChange}
                                error={errorMessage.nama_kompetensi_pkg}
                            />
                            <FormSelect 
                                label="Jenis Kompetensi"
                                name="jenis_kompetensi_pkg"
                                value={formData.jenis_kompetensi_pkg}
                                options={["Pedagogik", "Kepribadian", "Sosial", "Profesional", "Disiplin", "Integritas"].map((val) => ({ value: val, label: val }))}
                                onChange={handleFormChange}
                                error={errorMessage.jenis_kompetensi_pkg}
                            />
                            <FormInput
                                label="Bobot Kompetensi"
                                name="bobot_kompetensi_pkg"
                                value={formData.bobot_kompetensi_pkg}
                                type="number"
                                onChange={handleFormChange}
                                error={errorMessage.bobot_kompetensi_pkg}
                            />
                        </form>
                    </Modal>
                )
            }
        </div>
    );
}

export default ListMstPkg;
