import React, { useState, useEffect } from "react";
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormAlert from '../../../components/ui/FormAlert';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonExportExcel, ActionGroup } from '../../../components/ui/Buttons';


import {
    fetchJenisTarif,
    createJenisTarif,
    updateJenisTarif,
    deleteJenisTarif,
    exportJenisTarifExcel,
} from '../../../api/keuangan/jenisTarif.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const HalamanJenisTarif = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    // Pastikan ability sesuai dengan data DB ('Menampilkan Jenis Tarif', dll)
    const canSearch = (isSuperAdmin || userMenus.includes('jenis_tarif_read'));
    const canAdd = (isSuperAdmin || userMenus.includes('jenis_tarif_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('jenis_tarif_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('jenis_tarif_delete'));
    const canExport = (isSuperAdmin || userMenus.includes('jenis_tarif_export'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
    const {
        page,
        setPage,
        search,
        setSearch,
        sort,
        debouncedSearch,
        handleSort,
        buildParams,
        limit,
        setLimit,
    } = useServerTable();

    // Modal forms
    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({ deskripsi: "" });
    const [errors, setErrors] = useState({});

    // ================= LOAD DATA =================
    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });
            const res = await fetchJenisTarif(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error("Fetch error:", err);
            alert.error("Gagal memuat data Jenis Tarif.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, debouncedSearch, limit]);

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const res = await exportJenisTarifExcel({ search });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `export_jenis_tarif_${new Date().toISOString().slice(0, 10)}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            alert.error("Gagal mengunduh Excel.");
        }
    };

    // ================= HANDLERS =================
    const handleOpenForm = (item = null) => {
        setErrors({});
        if (item) {
            setSelectedItem(item);
            setFormData({
                deskripsi: item.DESKRIPSI_JENIS_TARIF || "",
            });
        } else {
            setSelectedItem(null);
            setFormData({ deskripsi: "" });
        }
        openForm();
    };

    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setErrors({});

        const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
        if (!result) return;

        try {
            const payload = {
                DESKRIPSI_JENIS_TARIF: formData.deskripsi,
            };

            if (selectedItem) {
                await updateJenisTarif(selectedItem.ID_JENIS_TARIF, payload);
            } else {
                await createJenisTarif(payload);
            }

            await loadData(page);
            closeForm();
            alert.success("Data Jenis Tarif berhasil disimpan.");
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                setErrors(res.errors);
            } else {
                setErrors({ general: res?.message || "Terjadi kesalahan" });
            }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Jenis Tarif: ${row.DESKRIPSI_JENIS_TARIF}?`, confirmText: 'Ya, Hapus!' });

        if (result) {
            try {
                await deleteJenisTarif(row.ID_JENIS_TARIF);
                await loadData(page);
                alert.success("Data Jenis Tarif berhasil dihapus.");
            } catch (err) {
                console.error("Delete error:", err);
                const res = err.response?.data;
                alert.error(res?.message || "Gagal menghapus data Jenis Tarif.");
            }
        }
    };

    // ================= COLUMNS =================
    const columns = [
        {
            key: "deskripsi",
            label: "Deskripsi",
            sortable: true,
            render: (_, row) => row.DESKRIPSI_JENIS_TARIF,
        },
    ];

    if (canEdit || canDelete) {
        columns.push({
            key: "actions",
            label: "Aksi",
            sortable: false,
            render: (_, row) => {
                const isInUse = Number(row.IS_USED) === 1;

                return (
                    <ActionGroup>
                        {canEdit && <ButtonEdit onClick={() => handleOpenForm(row)} />}
                        {canDelete && (
                            <ButtonDelete
                                onClick={() => handleDelete(row)}
                                disabled={isInUse}
                                title={isInUse ? "Tidak dapat dihapus karena sedang digunakan" : ""}
                            />
                        )}
                    </ActionGroup>
                );
            },
        });
    }

    return (
        <>
            
            <PageContainer>
                <DataTable
                    title="Data Jenis Tarif"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data jenis tarif."
                    
                    searchActions={(canSearch || true) && (
                                <SearchInput value={search} onChange={setSearch} placeholder="Cari jenis tarif..." />
                            )}
                    exportActions={canExport && <ButtonExportExcel onClick={handleExportExcel} />}
                    headerActions={
                        <>
                            
                            
                            {canAdd && <ButtonAdd onClick={() => handleOpenForm()} />}
                        </>
                    }
                />
            </PageContainer>

            {/* Modal Form */}
            <FormModal
                show={showForm}
                onClose={closeForm}
                onSubmit={handleSave}
                title={`${selectedItem ? "Edit" : "Tambah"} Jenis Tarif`}
                loading={loading}
            >
                <FormInput
                    label="Deskripsi"
                    required
                    value={formData.deskripsi}
                    onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                    placeholder="Contoh: Tarif SPP"
                    error={errors.DESKRIPSI_JENIS_TARIF}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanJenisTarif;
