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

import { fetchRefPmTree, createRefPm, updateRefPm, deleteRefPm } from '../../../api/keuangan/refPm.api';
import { useDisclosure } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const flattenTreeToOptions = (nodes, depth = 0, excludeId = null) => {
    if (!nodes) return [];
    const prefix = depth > 0 ? '──'.repeat(depth) + ' ' : '';
    return nodes.reduce((acc, node) => {
        if (excludeId && node.ID_REF_PM === excludeId) return acc;
        acc.push({ value: node.ID_REF_PM, label: `${prefix}${node.NAMA_PM}` });
        if (node.CHILDREN && node.CHILDREN.length > 0) {
            acc.push(...flattenTreeToOptions(node.CHILDREN, depth + 1, excludeId));
        }
        return acc;
    }, []);
};

const HalamanRefPM = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");
    const canSearch = (isSuperAdmin || userMenus.includes('ref_pm_read'));
    const canAdd = (isSuperAdmin || userMenus.includes('ref_pm_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('ref_pm_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('ref_pm_delete'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [allRefPmTree, setAllRefPmTree] = useState([]);
    const [errors, setErrors] = useState({});
    const [parentLocked, setParentLocked] = useState(false);
    const [formData, setFormData] = useState({ namaPm: '', deskripsiPm: '', parentId: '' });

    useEffect(() => {
        const timeout = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 500);
        return () => clearTimeout(timeout);
    }, [search]);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const params = { page, per_page: limit };
            if (debouncedSearch) params.search = debouncedSearch;
            const res = await fetchRefPmTree(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) { console.error('Fetch error:', err); }
        finally { setLoading(false); }
    }, [page, limit, debouncedSearch]);

    useEffect(() => { loadData(); }, [loadData]);

    const loadAllTree = async () => {
        try { const res = await fetchRefPmTree(); setAllRefPmTree(res.data || []); }
        catch (err) { console.error('Load all Ref PM error:', err); }
    };

    const handleAddFromHeader = () => {
        setErrors({}); loadAllTree(); setSelectedItem(null); setParentLocked(false);
        setFormData({ namaPm: '', deskripsiPm: '', parentId: '' }); openForm();
    };

    const handleAddChild = (parentRow) => {
        setErrors({}); loadAllTree(); setSelectedItem(null); setParentLocked(true);
        setFormData({ namaPm: '', deskripsiPm: '', parentId: parentRow.ID_REF_PM }); openForm();
    };

    const handleEdit = (item) => {
        setErrors({}); loadAllTree(); setSelectedItem(item); setParentLocked(true);
        setFormData({ namaPm: item.NAMA_PM || '', deskripsiPm: item.DESKRIPSI_PM || '', parentId: item.REF_ID_REF_PM ?? '' });
        openForm();
    };

    const handleSave = async () => {
        try {
            setErrors({});
            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;
            const payload = { NAMA_PM: formData.namaPm, DESKRIPSI_PM: formData.deskripsiPm, REF_ID_REF_PM: formData.parentId || null };
            if (selectedItem) { await updateRefPm(selectedItem.ID_REF_PM, payload); }
            else { await createRefPm(payload); }
            await loadData(); closeForm();
            alert.success('Data Referensi Penjaminan Mutu berhasil disimpan.');
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) { setErrors({ ...res.errors, general: res.errors.payload ? res.errors.payload[0] : null }); }
            else { setErrors({ general: res?.message || 'Terjadi kesalahan' }); }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Referensi ${row.NAMA_PM}?`, confirmText: 'Ya, Hapus!' });
        if (result) {
            try { await deleteRefPm(row.ID_REF_PM); await loadData(); alert.success('Data Referensi Penjaminan Mutu berhasil dihapus.'); }
            catch (err) { const res = err.response?.data; alert.error(res?.message || 'Gagal menghapus data.'); }
        }
    };

    const columns = [
        { key: 'NAMA_PM', label: 'Nama Standar / Indikator' },
        { key: 'DESKRIPSI_PM', label: 'Deskripsi' },
    ];

    if (canAdd || canEdit || canDelete) {
        columns.push({
            key: 'actions', label: 'Aksi', align: 'center',
            render: (_, row) => {
                const hasChildren = row.CHILDREN && row.CHILDREN.length > 0;
                const isUsed = !!row.IS_USED;
                return (
                    <ActionGroup>
                        {canAdd && <ButtonAdd onClick={() => handleAddChild(row)} />}
                        {canEdit && <ButtonEdit onClick={() => handleEdit(row)} />}
                        {canDelete && (() => {
                            const isDisabled = hasChildren || isUsed;
                            const title = isUsed ? 'Data sedang digunakan di RKT/evaluasi'
                                : hasChildren ? 'Hapus semua sub-referensi terlebih dahulu' : undefined;
                            return <ButtonDelete onClick={() => handleDelete(row)} disabled={isDisabled} title={title} />;
                        })()}
                    </ActionGroup>
                );
            },
        });
    }

    const parentOptions = flattenTreeToOptions(allRefPmTree, 0, selectedItem ? selectedItem.ID_REF_PM : null);

    return (
        <>
                        <PageContainer>
                <TreeTable
                    title="Data Referensi Penjaminan Mutu" columns={columns} data={data}
                    childrenKey="CHILDREN" rowKey="ID_REF_PM" meta={meta} onPageChange={setPage}
                    onPageSizeChange={(newLimit) => { setLimit(newLimit); setPage(1); }}
                    loading={loading} emptyText="Tidak ada data."
                    
                    searchActions={canSearch && <SearchInput value={search} onChange={setSearch} placeholder="Cari Referensi..." />}
                    headerActions={<>
                        
                        {canAdd && <ButtonAdd onClick={handleAddFromHeader} />}
                    </>}
                />
            </PageContainer>
            <FormModal show={showForm} onClose={closeForm} onSubmit={handleSave}
                title={`${selectedItem ? 'Edit' : 'Tambah'} Referensi Penjaminan Mutu`} loading={loading}>
                <FormSelect label="Parent Referensi (Opsional)" value={formData.parentId}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                    placeholder="-- Tidak ada Parent --" options={parentOptions}
                    error={errors.REF_ID_REF_PM} disabled={parentLocked} />
                <FormInput label="Nama Standar / Indikator" value={formData.namaPm}
                    onChange={(e) => setFormData({ ...formData, namaPm: e.target.value })}
                    placeholder="Contoh: Standar Kompetensi Lulusan" error={errors.NAMA_PM} />
                <FormInput label="Deskripsi" value={formData.deskripsiPm}
                    onChange={(e) => setFormData({ ...formData, deskripsiPm: e.target.value })}
                    placeholder="Contoh: SKL" error={errors.DESKRIPSI_PM} />
                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanRefPM;
