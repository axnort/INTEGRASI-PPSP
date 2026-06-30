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
    fetchCoa,
    createCoa,
    updateCoa,
    deleteCoa,
    exportCoaExcel,
    exportCoaPdf,
} from '../../../api/keuangan/coa-api';
import { useDisclosure } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

/**
 * Helper: Flatten tree data menjadi array opsi dropdown dengan indentasi
 * Contoh output:
 *   I - Meningkatkan lulusan...
 *   ── I.1 - 70% lulusan...
 *   ── I.2 - 25% peserta didik...
 *   ──── I.2.2 - BIDANG KEKURIKULUMAN
 */
const flattenTreeToOptions = (nodes, depth = 0, excludeId = null) => {
    if (!nodes) return [];
    const prefix = depth > 0 ? '──'.repeat(depth) + ' ' : '';

    return nodes.reduce((acc, node) => {
        // Hilangkan item sendiri (untuk edit, jangan bisa pilih diri sendiri sebagai parent)
        if (excludeId && node.ID_MASTER_COA === excludeId) return acc;

        acc.push({
            value: node.ID_MASTER_COA,
            label: `${prefix}${node.KODE_COA} - ${node.DESKRIPSI_COA}`,
        });

        if (node.CHILDREN && node.CHILDREN.length > 0) {
            acc.push(...flattenTreeToOptions(node.CHILDREN, depth + 1, excludeId));
        }

        return acc;
    }, []);
};

const HalamanCOA = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canSearch = (isSuperAdmin || userMenus.includes('coa_read'));
    const canAdd = (isSuperAdmin || userMenus.includes('coa_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('coa_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('coa_delete'));
    const canExport = (isSuperAdmin || userMenus.includes('coa_export'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [search, setSearch] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');
    const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [allCoaTree, setAllCoaTree] = useState([]);
    const [errors, setErrors] = useState({});
    const [parentLocked, setParentLocked] = useState(false);

    const [formData, setFormData] = useState({
        kodeCoa: '',
        deskripsiCoa: '',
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
            const res = await fetchCoa(params);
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

    // Fetch semua COA (tree) untuk dropdown parent
    const loadAllCoaTree = async () => {
        try {
            const res = await fetchCoa();
            setAllCoaTree(res.data || []);
        } catch (err) {
            console.error('Load all COA error:', err);
        }
    };

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const res = await exportCoaExcel();
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_coa_${new Date().toISOString().slice(0, 10)}.xlsx`);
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
            const res = await exportCoaPdf();
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_coa_${new Date().toISOString().slice(0, 10)}.pdf`);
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
        loadAllCoaTree();
        setSelectedItem(null);
        setParentLocked(false);
        setFormData({
            kodeCoa: '',
            deskripsiCoa: '',
            parentId: '',
        });
        openForm();
    };

    // Tambah Sub dari baris (parent dropdown terkunci)
    const handleAddChild = (parentRow) => {
        setErrors({});
        loadAllCoaTree();
        setSelectedItem(null);
        setParentLocked(true);
        setFormData({
            kodeCoa: '',
            deskripsiCoa: '',
            parentId: parentRow.ID_MASTER_COA,
        });
        openForm();
    };

    // Edit (parent dropdown terkunci)
    const handleEdit = (item) => {
        setErrors({});
        loadAllCoaTree();
        setSelectedItem(item);
        setParentLocked(true);
        setFormData({
            kodeCoa: item.KODE_COA || '',
            deskripsiCoa: item.DESKRIPSI_COA || '',
            parentId: item.MST_ID_MASTER_COA ?? '',
        });
        openForm();
    };

    const handleSave = async () => {
        try {
            setErrors({});

            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            const payload = {
                KODE_COA: formData.kodeCoa,
                DESKRIPSI_COA: formData.deskripsiCoa,
                MST_ID_MASTER_COA: formData.parentId || null,
            };

            if (selectedItem) {
                await updateCoa(selectedItem.ID_MASTER_COA, payload);
            } else {
                await createCoa(payload);
            }

            await loadData();
            closeForm();
            alert.success('Data COA berhasil disimpan.');
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                const unmappedErrors = [];
                if (res.errors.ID_MASTER_COA) unmappedErrors.push(res.errors.ID_MASTER_COA[0] || res.errors.ID_MASTER_COA);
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
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus COA ${row.KODE_COA}?`, confirmText: 'Ya, Hapus!' });

        if (result) {
            try {
                await deleteCoa(row.ID_MASTER_COA);
                await loadData();
                alert.success('Data COA berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data COA.');
            }
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'KODE_COA',
            label: 'Kode COA',
        },
        {
            key: 'DESKRIPSI_COA',
            label: 'Deskripsi COA',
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
                        const isUsed = Number(row.IS_USED) === 1;
                        const hasChildren = row.CHILDREN && row.CHILDREN.length > 0;
                        const isDisabled = isUsed || hasChildren;
                        const title = isUsed
                            ? 'Data sedang digunakan di transaksi lain'
                            : hasChildren
                                ? 'Hapus semua sub-COA terlebih dahulu'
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
            ),
        });
    }

    // Options parent COA: flatten tree dengan indentasi, hilangkan diri sendiri
    const parentOptions = flattenTreeToOptions(
        allCoaTree,
        0,
        selectedItem ? selectedItem.ID_MASTER_COA : null
    );

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <TreeTable
                    title="Data COA"
                    columns={columns}
                    data={data}
                    childrenKey="CHILDREN"
                    rowKey="ID_MASTER_COA"
                    meta={meta}
                    onPageChange={setPage}
                    onPageSizeChange={(newLimit) => { setLimit(newLimit); setPage(1); }}
                    loading={loading}
                    emptyText="Tidak ada data COA."
                    
                    searchActions={canSearch && (
                                <SearchInput value={search} onChange={setSearch} placeholder="Cari COA..." />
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
                title={`${selectedItem ? 'Edit' : 'Tambah'} COA`}
                loading={loading}
            >

                <FormSelect
                    label="Parent COA (Opsional)"
                    value={formData.parentId}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                    placeholder="-- Tidak ada Parent --"
                    options={parentOptions}
                    error={errors.MST_ID_MASTER_COA}
                    disabled={parentLocked}
                />

                <FormInput
                    label="Deskripsi COA"
                    value={formData.deskripsiCoa}
                    onChange={(e) => setFormData({ ...formData, deskripsiCoa: e.target.value })}
                    placeholder="Contoh: ASET"
                    error={errors.DESKRIPSI_COA}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanCOA;
