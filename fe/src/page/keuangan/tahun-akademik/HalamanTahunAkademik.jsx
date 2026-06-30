import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormAlert from '../../../components/ui/FormAlert';
import StatusBadge from '../../../components/ui/StatusBadge';
import { ButtonAdd, ButtonEdit, ButtonDelete, ActionGroup } from '../../../components/ui/Buttons';


import {
    fetchTahunAkademik,
    createTahunAkademik,
    updateTahunAkademik,
    deleteTahunAkademik,
} from '../../../api/keuangan/tahunAkademik.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const HalamanTahunAkademik = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canSearch = (isSuperAdmin || userMenus.includes('tahun_akademik_read'));
    const canAdd = (isSuperAdmin || userMenus.includes('tahun_akademik_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('tahun_akademik_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('tahun_akademik_delete'));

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
    const [formData, setFormData] = useState({
        ta: '',
        semester: 'GANJIL',
        is_current: '0',
    });
    const [errors, setErrors] = useState({});

    // ================= LOAD DATA =================
    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });
            const res = await fetchTahunAkademik(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data Tahun Akademik.');
        } finally {
            setLoading(false);
        }
    };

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
                ta: item.TA || '',
                semester: item.SEMESTER || 'GANJIL',
                is_current: String(item.IS_CURRENT) || '0',
            });
        } else {
            setSelectedItem(null);
            setFormData({
                ta: '',
                semester: 'GANJIL',
                is_current: '0',
            });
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
                TA: formData.ta,
                SEMESTER: formData.semester,
                IS_CURRENT: formData.is_current,
            };

            if (selectedItem) {
                await updateTahunAkademik(selectedItem.KODE_TA, payload);
            } else {
                await createTahunAkademik(payload);
            }

            await loadData(page);
            closeForm();
            alert.success('Data Tahun Akademik berhasil disimpan.');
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
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Tahun Akademik ${row.TA} ${row.SEMESTER}?`, confirmText: 'Ya, Hapus!' });

        if (result) {
            try {
                await deleteTahunAkademik(row.KODE_TA);
                await loadData(page);
                alert.success('Data Tahun Akademik berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data Tahun Akademik.');
            }
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'kode_ta',
            label: 'ID',
            render: (_, row) => row.KODE_TA,
        },
        {
            key: 'ta',
            label: 'Tahun Akademik',
            render: (_, row) => row.TA,
        },
        {
            key: 'semester',
            label: 'Semester',
            render: (_, row) => row.SEMESTER,
        },
        {
            key: 'is_current',
            label: 'Status',
            render: (_, row) => <StatusBadge active={String(row.IS_CURRENT) === "1"} />
        },
    ];

    if (canEdit || canDelete) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => {
                const canEditItem = canEdit;
                const canDeleteItem = canDelete && String(row.IS_CURRENT) !== "1" && !row.IS_USED;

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

    const isEditingCurrent = selectedItem && String(selectedItem.IS_CURRENT) === "1";

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <DataTable
                    title="Data Tahun Akademik"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data Tahun Akademik."
                    
                    searchActions={canSearch && <SearchInput value={search} onChange={setSearch} placeholder="Cari Tahun..." />}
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
                title={`${selectedItem ? 'Edit' : 'Tambah'} Tahun Akademik`}
                loading={loading}
            >
                <FormInput
                    label="Tahun Akademik"
                    required
                    value={formData.ta}
                    onChange={(e) => setFormData({ ...formData, ta: e.target.value })}
                    placeholder="Misal: 2023/2024"
                    error={errors.TA}
                />

                <FormSelect
                    label="Semester"
                    required
                    value={formData.semester}
                    onChange={(e) => setFormData({ ...formData, semester: e.target.value })}
                    placeholder="-- Pilih Semester --"
                    options={[
                        { value: 'GANJIL', label: 'GANJIL' },
                        { value: 'GENAP', label: 'GENAP' },
                    ]}
                    error={errors.SEMESTER}
                />

                <FormSelect
                    label="Status"
                    required
                    value={formData.is_current}
                    onChange={(e) => setFormData({ ...formData, is_current: e.target.value })}
                    placeholder="-- Pilih Status --"
                    options={[
                        { value: '0', label: 'Tidak Aktif' },
                        { value: '1', label: 'Aktif' },
                    ]}
                    disabled={isEditingCurrent}
                    helperText={isEditingCurrent ? "Status aktif tidak dapat diubah dari sini. Silakan aktifkan tahun lain untuk menggantikan status aktif ini." : null}
                    error={errors.IS_CURRENT}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanTahunAkademik;
