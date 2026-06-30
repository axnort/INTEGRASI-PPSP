import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../../context/AuthContext';
import TreeTable from '../../../components/ui/TreeTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormAlert from '../../../components/ui/FormAlert';
import { ButtonAdd, ButtonEdit, ButtonDelete, ActionGroup } from '../../../components/ui/Buttons';


import {
    fetchRefPenerimaanTree,
    createRefPenerimaan,
    updateRefPenerimaan,
    deleteRefPenerimaan,
} from '../../../api/keuangan/refPenerimaan.api';
import { useDisclosure } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

/**
 * Helper: Flatten tree data menjadi array opsi dropdown dengan indentasi
 */
const flattenTreeToOptions = (nodes, depth = 0, excludeId = null) => {
    if (!nodes) return [];
    const prefix = depth > 0 ? '──'.repeat(depth) + ' ' : '';

    return nodes.reduce((acc, node) => {
        if (excludeId && node.id_ref_penerimaan === excludeId) return acc;

        acc.push({
            value: node.id_ref_penerimaan,
            label: `${prefix}${node.id_ref_penerimaan} - ${node.deskripsi_ref_penerimaan}`,
        });

        if (node.children && node.children.length > 0) {
            acc.push(...flattenTreeToOptions(node.children, depth + 1, excludeId));
        }

        return acc;
    }, []);
};

const HalamanRefPenerimaan = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canSearch = (isSuperAdmin || userMenus.includes('ref_penerimaan_read'));
    const canAdd = (isSuperAdmin || userMenus.includes('ref_penerimaan_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('ref_penerimaan_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('ref_penerimaan_delete'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [allRefTree, setAllRefTree] = useState([]);
    const [errors, setErrors] = useState({});
    const [parentLocked, setParentLocked] = useState(false);

    const [formData, setFormData] = useState({
        idRef: '',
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
            const res = await fetchRefPenerimaanTree(params);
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

    // Fetch semua data (tree) untuk dropdown parent
    const loadAllTree = async () => {
        try {
            const res = await fetchRefPenerimaanTree();
            setAllRefTree(res.data || []);
        } catch (err) {
            console.error('Load all RefPenerimaan error:', err);
        }
    };

    // ================= HANDLERS =================

    // Tambah dari header (parent dropdown aktif)
    const handleAddFromHeader = () => {
        setErrors({});
        loadAllTree();
        setSelectedItem(null);
        setParentLocked(false);
        setFormData({ idRef: '', deskripsi: '', parentId: '' });
        openForm();
    };

    // Tambah Sub dari baris (parent dropdown terkunci)
    const handleAddChild = (parentRow) => {
        setErrors({});
        loadAllTree();
        setSelectedItem(null);
        setParentLocked(true);
        setFormData({
            idRef: '',
            deskripsi: '',
            parentId: parentRow.id_ref_penerimaan,
        });
        openForm();
    };

    // Edit (parent dropdown terkunci)
    const handleEdit = (item) => {
        setErrors({});
        loadAllTree();
        setSelectedItem(item);
        setParentLocked(true);
        setFormData({
            idRef: item.id_ref_penerimaan || '',
            deskripsi: item.deskripsi_ref_penerimaan || '',
            parentId: item.ref_id_ref_penerimaan ?? '',
        });
        openForm();
    };

    const handleSave = async () => {
        try {
            setErrors({});

            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            const payload = {
                ID_REF_PENERIMAAN: formData.idRef,
                DESKRIPSI_REF_PENERIMAAN: formData.deskripsi,
                REF_ID_REF_PENERIMAAN: formData.parentId || null,
            };

            if (selectedItem) {
                await updateRefPenerimaan(selectedItem.id_ref_penerimaan, payload);
            } else {
                await createRefPenerimaan(payload);
            }

            await loadData();
            closeForm();
            alert.success('Data Referensi Penerimaan berhasil disimpan.');
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                const unmappedErrors = [];
                if (res.errors.ID_REF_PENERIMAAN) unmappedErrors.push(res.errors.ID_REF_PENERIMAAN[0] || res.errors.ID_REF_PENERIMAAN);
                if (res.errors.payload) unmappedErrors.push(res.errors.payload[0] || res.errors.payload);
                setErrors({
                    ...res.errors,
                    general: unmappedErrors.length > 0 ? unmappedErrors.join(', ') : null,
                });
            } else {
                setErrors({ general: res?.message || 'Terjadi kesalahan' });
            }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Referensi ${row.deskripsi_ref_penerimaan}?`, confirmText: 'Ya, Hapus!' });

        if (result) {
            try {
                await deleteRefPenerimaan(row.id_ref_penerimaan);
                await loadData();
                alert.success('Data Referensi Penerimaan berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data.');
            }
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'deskripsi_ref_penerimaan',
            label: 'Deskripsi Referensi',
        },
    ];

    if (canAdd || canEdit || canDelete) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            align: 'center',
            render: (_, row) => {
                const hasChildren = row.children && row.children.length > 0;
                const hasTransaksi = (row.transaksi_count || 0) > 0;
                return (
                    <ActionGroup>
                        {canAdd && (
                            <ButtonAdd onClick={() => handleAddChild(row)} />
                        )}
                        {canEdit && <ButtonEdit onClick={() => handleEdit(row)} />}
                        {canDelete && (() => {
                            const isDisabled = hasChildren || hasTransaksi;
                            const title = hasChildren
                                ? 'Hapus semua sub-referensi terlebih dahulu'
                                : hasTransaksi
                                    ? 'Data sedang digunakan di transaksi'
                                    : undefined;
                            return (
                                <ButtonDelete
                                    onClick={() => handleDelete(row)}
                                    disabled={isDisabled}
                                    title={title}
                                />
                            );
                        })()}
                    </ActionGroup>
                );
            },
        });
    }

    // Options parent: flatten tree dengan indentasi, hilangkan diri sendiri
    const parentOptions = flattenTreeToOptions(
        allRefTree,
        0,
        selectedItem ? selectedItem.id_ref_penerimaan : null,
    );

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <TreeTable
                    title="Data Referensi Penerimaan"
                    columns={columns}
                    data={data}
                    childrenKey="children"
                    rowKey="id_ref_penerimaan"
                    meta={meta}
                    onPageChange={setPage}
                    onPageSizeChange={(newLimit) => { setLimit(newLimit); setPage(1); }}
                    loading={loading}
                    emptyText="Tidak ada data."
                    
                    searchActions={canSearch && (
                                <SearchInput value={search} onChange={setSearch} placeholder="Cari Referensi..." />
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
                title={`${selectedItem ? 'Edit' : 'Tambah'} Referensi Penerimaan`}
                loading={loading}
            >
                <FormSelect
                    label="Parent Referensi (Opsional)"
                    value={formData.parentId}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                    placeholder="-- Tidak ada Parent --"
                    options={parentOptions}
                    error={errors.REF_ID_REF_PENERIMAAN}
                    disabled={parentLocked}
                />

                <FormInput
                    label="ID Referensi"
                    type="number"
                    value={formData.idRef}
                    onChange={(e) => setFormData({ ...formData, idRef: e.target.value })}
                    placeholder="Contoh: 101"
                    disabled={!!selectedItem}
                    helperText={selectedItem ? "ID Referensi tidak dapat diubah setelah dibuat." : undefined}
                    error={errors.ID_REF_PENERIMAAN}
                />

                <FormInput
                    label="Deskripsi"
                    value={formData.deskripsi}
                    onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                    placeholder="Contoh: SPP Bulanan"
                    error={errors.DESKRIPSI_REF_PENERIMAAN}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanRefPenerimaan;
