import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormAlert from '../../../components/ui/FormAlert';
import { ButtonAdd, ButtonEdit, ButtonDelete, ActionGroup } from '../../../components/ui/Buttons';
import StatusBadge from '../../../components/ui/StatusBadge';


import {
    fetchTahunAnggaran,
    createTahunAnggaran,
    updateTahunAnggaran,
    deleteTahunAnggaran,
} from '../../../api/keuangan/tahunAnggaran.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const HalamanTahunAnggaran = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canAdd = (isSuperAdmin || userMenus.includes('tahun_anggaran_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('tahun_anggaran_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('tahun_anggaran_delete'));
    const canSearch = (isSuperAdmin || userMenus.includes('tahun_anggaran_read'));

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
    const [selectedItem, setSelectedItem] = useState(null);

    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        tahun: '',
        status: 'Aktif',
    });

    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });
            const res = await fetchTahunAnggaran(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    // ================= FETCH =================
    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, debouncedSearch, limit]);

    // ================= HANDLERS =================
    const handleOpenForm = (item = null) => {
        setErrors({});
        if (item) {
            setSelectedItem(item);
            setFormData({
                tahun: item.tahun ?? '',
                status: item.is_current ? 'Aktif' : 'Tidak Aktif',
            });
        } else {
            setSelectedItem(null);
            setFormData({ tahun: '', status: 'Aktif' });
        }
        openForm();
    };

    const handleSave = async () => {
        try {
            setErrors({});

            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            const payload = {
                DESKRIPSI_TAHUN_ANGGARAN: formData.tahun,
                IS_CURRENT: formData.status === 'Aktif' ? 1 : 0,
            };

            if (selectedItem) {
                await updateTahunAnggaran(selectedItem.id, payload);
            } else {
                await createTahunAnggaran(payload);
            }

            await loadData(page);
            closeForm();
            alert.success('Data berhasil disimpan.');

        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                setErrors(res.errors);
            } else {
                setErrors({ general: res?.message || 'Terjadi kesalahan' });
            }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus tahun ${row.tahun}?`, confirmText: 'Ya, Hapus!' });

        if (result) {
            try {
                await deleteTahunAnggaran(row.id);
                await loadData(page);
                alert.success('Data berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                alert.error('Gagal menghapus data.');
            }
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'tahun',
            label: 'Tahun Anggaran',
            sortValue: (row) => row.tahun || '',
        },
        {
            key: 'is_current',
            label: 'Status',
            sortValue: (row) => Number(row.is_current) || 0,
            render: (value) => <StatusBadge active={value} />,
        },
    ];


    if (canEdit || canDelete) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => {
                const canEditItem = canEdit;
                const canDeleteItem = canDelete && !Boolean(row.is_current) && !Boolean(row.is_used);
                return (
                    <ActionGroup>
                        {canEditItem && <ButtonEdit onClick={() => handleOpenForm(row)} />}
                        {canDelete && (
                            <ButtonDelete
                                onClick={() => handleDelete(row)}
                                disabled={!canDeleteItem}
                                title={!canDeleteItem ? "Data sedang aktif atau sudah digunakan" : ""}
                            />
                        )}
                    </ActionGroup>
                );
            },
        });
    }

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <DataTable
                    title="Data Tahun Anggaran"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data tahun anggaran."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari tahun anggaran..." />}
                    headerActions={
                        <>
                            
                            {canAdd && <ButtonAdd onClick={() => handleOpenForm()} />}
                        </>
                    }
                />
            </PageContainer>

            {/* Form Modal */}
            <FormModal
                show={showForm}
                onClose={closeForm}
                onSubmit={handleSave}
                title={`${selectedItem ? 'Edit' : 'Tambah'} Tahun Anggaran`}
                loading={loading}
            >
                <FormInput
                    label="Tahun Anggaran"
                    value={formData.tahun}
                    onChange={(e) => setFormData({ ...formData, tahun: e.target.value })}
                    placeholder="Contoh: Tahun Anggaran 2026"
                    error={errors.DESKRIPSI_TAHUN_ANGGARAN}
                />

                <FormSelect
                    label="Status"
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    placeholder="-- Pilih Status --"
                    options={[
                        { value: 'Aktif', label: 'Aktif' },
                        { value: 'Tidak Aktif', label: 'Tidak Aktif' },
                    ]}
                    error={errors.IS_CURRENT}
                />

                <FormAlert message={errors.general} />
            </FormModal>

        </>
    );
};

export default HalamanTahunAnggaran;
