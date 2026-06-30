import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import TreeTable from '../../../components/ui/TreeTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormAlert from '../../../components/ui/FormAlert';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonExportExcel, ButtonExportPdf, ActionGroup } from '../../../components/ui/Buttons';
import {
    fetchKegiatan,
    fetchAllKegiatan,
    createKegiatan,
    updateKegiatan,
    deleteKegiatan,
    exportKegiatanExcel,
    exportKegiatanPdf,
} from '../../../api/keuangan/kegiatan.api';
import { useDisclosure } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

/**
 * Helper: Flatten tree data menjadi array opsi dropdown dengan indentasi
 * Contoh output:
 *   1 - Meningkatkan lulusan...
 *   ── 1.1 - Sub kegiatan A
 *   ──── 1.1.1 - Sub-sub kegiatan
 */
const flattenTreeToOptions = (nodes, depth = 0, excludeId = null) => {
    if (!nodes) return [];
    const prefix = depth > 0 ? '──'.repeat(depth) + ' ' : '';

    return nodes.reduce((acc, node) => {
        // Hilangkan item sendiri (untuk edit, jangan bisa pilih diri sendiri sebagai parent)
        if (excludeId && node.ID_KEGIATAN === excludeId) return acc;

        acc.push({
            value: node.ID_KEGIATAN,
            label: `${prefix}${node.KODE_KEGIATAN} - ${node.DESKRIPSI_KEGIATAN}`,
        });

        if (node.children && node.children.length > 0) {
            acc.push(...flattenTreeToOptions(node.children, depth + 1, excludeId));
        }

        return acc;
    }, []);
};

const HalamanKegiatan = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canSearch = (isSuperAdmin || userMenus.includes('kegiatan_search'));
    const canAdd = (isSuperAdmin || userMenus.includes('kegiatan_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('kegiatan_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('kegiatan_delete'));
    const canExport = (isSuperAdmin || userMenus.includes('kegiatan_export'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [allKegiatanTree, setAllKegiatanTree] = useState([]);
    const [errors, setErrors] = useState({});
    const [parentLocked, setParentLocked] = useState(false);

    const [formData, setFormData] = useState({
        deskripsi: '',
        parentId: '',
    });

    // ================= SEARCH DEBOUNCE =================
    useEffect(() => {
        const timeout = setTimeout(() => {
            setDebouncedSearch(search);
            setPage(1);
        }, 500);
        return () => clearTimeout(timeout);
    }, [search]);

    // ================= FETCH =================
    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const params = { page, per_page: limit };
            if (debouncedSearch) params.search = debouncedSearch;
            const res = await fetchKegiatan(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    }, [page, limit, debouncedSearch]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    // Fetch semua Kegiatan (tree) untuk dropdown parent
    const loadAllKegiatanTree = async () => {
        try {
            const res = await fetchAllKegiatan();
            setAllKegiatanTree(res.data || []);
        } catch (err) {
            console.error('Load all Kegiatan error:', err);
        }
    };

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const res = await exportKegiatanExcel({ search });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_kegiatan_${new Date().toISOString().slice(0, 10)}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            alert.success('Berhasil mengunduh file Excel.');
        } catch (err) {
            console.error('Export Excel error:', err);
            alert.error('Gagal mengunduh Excel');
        }
    };

    const handleExportPdf = async () => {
        try {
            const res = await exportKegiatanPdf({ search });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_kegiatan_${new Date().toISOString().slice(0, 10)}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);

            alert.success('Berhasil mengunduh file PDF.');
        } catch (err) {
            console.error('Export PDF error:', err);
            alert.error('Gagal mengunduh PDF');
        }
    };

    // ================= HANDLERS =================

    // Tambah dari header (parent dropdown aktif)
    const handleAddFromHeader = () => {
        setErrors({});
        loadAllKegiatanTree();
        setSelectedItem(null);
        setParentLocked(false);
        setFormData({
            deskripsi: '',
            parentId: '',
        });
        openForm();
    };

    // Tambah Sub dari baris (parent dropdown terkunci)
    const handleAddChild = (parentRow) => {
        setErrors({});
        loadAllKegiatanTree();
        setSelectedItem(null);
        setParentLocked(true);
        setFormData({
            deskripsi: '',
            parentId: parentRow.ID_KEGIATAN,
        });
        openForm();
    };

    // Edit (parent dropdown terkunci)
    const handleEdit = (item) => {
        setErrors({});
        loadAllKegiatanTree();
        setSelectedItem(item);
        setParentLocked(true);
        setFormData({
            deskripsi: item.DESKRIPSI_KEGIATAN || '',
            parentId: item.MST_ID_KEGIATAN ?? '',
        });
        openForm();
    };

    const handleSave = async () => {
        try {
            setErrors({});

            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            const payload = {
                DESKRIPSI_KEGIATAN: formData.deskripsi,
                MST_ID_KEGIATAN: formData.parentId || null,
            };

            if (selectedItem) {
                await updateKegiatan(selectedItem.ID_KEGIATAN, payload);
            } else {
                await createKegiatan(payload);
            }

            await loadData();
            closeForm();
            alert.success('Data Kegiatan berhasil disimpan.');
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                const unmappedErrors = [];
                if (res.errors.ID_KEGIATAN) unmappedErrors.push(res.errors.ID_KEGIATAN[0] || res.errors.ID_KEGIATAN);
                if (res.errors.payload) unmappedErrors.push(res.errors.payload[0] || res.errors.payload);

                setErrors({
                    ...res.errors,
                    general: unmappedErrors.length > 0 ? unmappedErrors.join(', ') : null
                });
            } else {
                setErrors({ general: res?.message || 'Terjadi kesalahan' });
            }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Kegiatan ${row.KODE_KEGIATAN}?`, confirmText: 'Ya, Hapus!' });

        if (result) {
            try {
                await deleteKegiatan(row.ID_KEGIATAN);
                await loadData();
                alert.success('Data Kegiatan berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data Kegiatan.');
            }
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'KODE_KEGIATAN',
            label: 'Kode Kegiatan',
        },
        {
            key: 'DESKRIPSI_KEGIATAN',
            label: 'Deskripsi Kegiatan',
        },
    ];

    if (canAdd || canEdit || canDelete) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            align: 'center',
            render: (_, row) => (
                <ActionGroup>
                    {canAdd && (
                        <ButtonAdd
                            onClick={() => handleAddChild(row)}
                        />
                    )}
                    {canEdit && <ButtonEdit onClick={() => handleEdit(row)} />}
                    {canDelete && (() => {
                        const hasChildren = row.children && row.children.length > 0;
                        const title = hasChildren
                            ? 'Hapus semua sub-kegiatan terlebih dahulu'
                            : undefined;
                        return (
                            <ButtonDelete
                                onClick={() => handleDelete(row)}
                                disabled={hasChildren}
                                title={title}
                            />
                        );
                    })()}
                </ActionGroup>
            ),
        });
    }

    // Options parent Kegiatan: flatten tree dengan indentasi, hilangkan diri sendiri
    const parentOptions = flattenTreeToOptions(
        allKegiatanTree,
        0,
        selectedItem ? selectedItem.ID_KEGIATAN : null
    );

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <TreeTable
                    title="Data Kegiatan"
                    columns={columns}
                    data={data}
                    childrenKey="children"
                    rowKey="ID_KEGIATAN"
                    meta={meta}
                    onPageChange={setPage}
                    onPageSizeChange={(newLimit) => { setLimit(newLimit); setPage(1); }}
                    loading={loading}
                    emptyText="Tidak ada data kegiatan."
                    
                    searchActions={canSearch && (
                                <SearchInput value={search} onChange={setSearch} placeholder="Cari Kegiatan..." />
                            )}
                    exportActions={canExport && (
                                <>
                                    <ButtonExportExcel onClick={handleExportExcel} />
                                    <ButtonExportPdf onClick={handleExportPdf} />
                                </>
                            )}
                    headerActions={
                        <>
                            
                            
                            {canAdd && <ButtonAdd onClick={handleAddFromHeader} />}
                        </>
                    }
                />
            </PageContainer>

            {/* Form Modal */}
            <FormModal
                show={showForm}
                onClose={closeForm}
                onSubmit={handleSave}
                title={`${selectedItem ? 'Edit' : 'Tambah'} Kegiatan`}
                size="md"
                loading={loading}
            >

                <FormSelect
                    label="Parent Kegiatan (Opsional)"
                    value={formData.parentId}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                    placeholder="-- Tidak ada Parent (Kegiatan Utama) --"
                    options={parentOptions}
                    error={errors.MST_ID_KEGIATAN}
                    disabled={parentLocked}
                />

                <FormInput
                    label="Deskripsi Kegiatan"
                    required
                    value={formData.deskripsi}
                    onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                    placeholder="Masukkan deskripsi kegiatan"
                    error={errors.DESKRIPSI_KEGIATAN}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanKegiatan;
