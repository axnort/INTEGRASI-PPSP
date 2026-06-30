import React, { useState, useEffect, useCallback } from "react";
import { useAuth } from '../../../context/AuthContext';
import TreeTable from '../../../components/ui/TreeTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormAlert from '../../../components/ui/FormAlert';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonLocked, ActionGroup } from '../../../components/ui/Buttons';

import { fetchSumberDanaTree, createSumberDana, updateSumberDana, deleteSumberDana } from '../../../api/keuangan/sumberDana.api';
import { useDisclosure } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const flattenTreeToOptions = (nodes, depth = 0, excludeId = null) => {
    if (!nodes) return [];
    const prefix = depth > 0 ? "──".repeat(depth) + " " : "";
    return nodes.reduce((acc, node) => {
        if (excludeId && node.ID_REF_DANA === excludeId) return acc;
        const label = node.DESKRIPSI_SUMBER_DANA
            ? `${prefix}${node.KODE_SUMBER_DANA || node.ID_REF_DANA} - ${node.DESKRIPSI_SUMBER_DANA}`
            : `${prefix}${node.KODE_SUMBER_DANA || node.ID_REF_DANA}`;
        acc.push({ value: node.ID_REF_DANA, label });
        if (node.CHILDREN && node.CHILDREN.length > 0) {
            acc.push(...flattenTreeToOptions(node.CHILDREN, depth + 1, excludeId));
        }
        return acc;
    }, []);
};

const HalamanSumberDana = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");
    const canAdd = (isSuperAdmin || userMenus.includes('sumber_dana_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('sumber_dana_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('sumber_dana_delete'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [search, setSearch] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [allTree, setAllTree] = useState([]);
    const [errors, setErrors] = useState({});
    const [parentLocked, setParentLocked] = useState(false);
    const [formData, setFormData] = useState({ idRefDana: "", parentId: "", deskripsi: "" });

    useEffect(() => {
        const timeout = setTimeout(() => { setDebouncedSearch(search); setPage(1); }, 500);
        return () => clearTimeout(timeout);
    }, [search]);

    const loadData = useCallback(async () => {
        try {
            setLoading(true);
            const params = { page, per_page: limit };
            if (debouncedSearch) params.search = debouncedSearch;
            const res = await fetchSumberDanaTree(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) { console.error("Fetch error:", err); alert.error("Gagal memuat data Sumber Dana."); }
        finally { setLoading(false); }
    }, [page, limit, debouncedSearch]);

    useEffect(() => { loadData(); }, [loadData]);

    const loadAllTree = async () => {
        try { const res = await fetchSumberDanaTree(); setAllTree(res.data || []); }
        catch (err) { console.error("Load all sumber dana error:", err); }
    };

    const handleAddFromHeader = () => {
        setErrors({}); loadAllTree(); setSelectedItem(null); setParentLocked(false);
        setFormData({ idRefDana: "", parentId: "", deskripsi: "" }); openForm();
    };

    const handleAddChild = (parentRow) => {
        setErrors({}); loadAllTree(); setSelectedItem(null); setParentLocked(true);
        setFormData({ idRefDana: "", parentId: parentRow.ID_REF_DANA, deskripsi: "" }); openForm();
    };

    const handleEdit = (item) => {
        setErrors({}); loadAllTree(); setSelectedItem(item); setParentLocked(true);
        setFormData({ idRefDana: item.ID_REF_DANA ?? "", parentId: item.REF_ID_REF_DANA ?? "", deskripsi: item.DESKRIPSI_SUMBER_DANA ?? "" });
        openForm();
    };

    const handleSave = async () => {
        setErrors({});
        const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
        if (!result) return;
        try {
            if (selectedItem) {
                await updateSumberDana(selectedItem.ID_REF_DANA, {
                    REF_ID_REF_DANA: formData.parentId ? Number(formData.parentId) : null,
                    DESKRIPSI_SUMBER_DANA: formData.deskripsi || null,
                });
            } else {
                await createSumberDana({
                    ID_REF_DANA: formData.idRefDana ? Number(formData.idRefDana) : "",
                    REF_ID_REF_DANA: formData.parentId ? Number(formData.parentId) : null,
                    DESKRIPSI_SUMBER_DANA: formData.deskripsi || null,
                });
            }
            await loadData(); closeForm();
            alert.success("Data Sumber Dana berhasil disimpan.");
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) { setErrors(res.errors); }
            else { setErrors({ general: res?.message || "Terjadi kesalahan" }); }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Sumber Dana ID: ${row.ID_REF_DANA}?`, confirmText: 'Ya, Hapus!' });
        if (result) {
            try { await deleteSumberDana(row.ID_REF_DANA); await loadData(); alert.success("Data Sumber Dana berhasil dihapus."); }
            catch (err) { const res = err.response?.data; alert.error(res?.message || "Gagal menghapus data."); }
        }
    };

    const columns = [
        { key: "KODE_SUMBER_DANA", label: "Kode Sumber Dana" },
        { key: "DESKRIPSI_SUMBER_DANA", label: "Deskripsi" },
    ];

    if (canAdd || canEdit || canDelete) {
        columns.push({
            key: "actions", label: "Aksi", align: "center",
            render: (_, row) => {
                const isUsed = !!row.IS_USED;
                const hasChildren = row.CHILDREN && row.CHILDREN.length > 0;

                if (isUsed) {
                    return (
                        <ActionGroup>
                            {canAdd && <ButtonAdd onClick={() => handleAddChild(row)} />}
                            <ButtonLocked title="Tidak dapat diubah/dihapus karena sedang digunakan" />
                        </ActionGroup>
                    );
                }

                return (
                    <ActionGroup>
                        {canAdd && <ButtonAdd onClick={() => handleAddChild(row)} />}
                        {canEdit && <ButtonEdit onClick={() => handleEdit(row)} />}
                        {canDelete && (() => {
                            const title = hasChildren ? "Hapus semua sub-sumber dana terlebih dahulu" : undefined;
                            return <ButtonDelete onClick={() => handleDelete(row)} disabled={hasChildren} title={title} />;
                        })()}
                    </ActionGroup>
                );
            },
        });
    }

    const parentOptions = flattenTreeToOptions(allTree, 0, selectedItem ? selectedItem.ID_REF_DANA : null);

    return (
        <>
                        <PageContainer>
                <TreeTable
                    title="Data Sumber Dana" columns={columns} data={data}
                    childrenKey="CHILDREN" rowKey="ID_REF_DANA" meta={meta} onPageChange={setPage}
                    onPageSizeChange={(newLimit) => { setLimit(newLimit); setPage(1); }}
                    loading={loading} emptyText="Tidak ada data sumber dana."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari sumber dana..." />}
                    headerActions={<>
                        
                        {canAdd && <ButtonAdd onClick={handleAddFromHeader} />}
                    </>}
                />
            </PageContainer>
            <FormModal show={showForm} onClose={closeForm} onSubmit={handleSave}
                title={`${selectedItem ? "Edit" : "Tambah"} Sumber Dana`} loading={loading}>
                <FormSelect label="Parent Sumber Dana (Opsional)" value={formData.parentId}
                    onChange={(e) => setFormData({ ...formData, parentId: e.target.value })}
                    placeholder="— Tanpa Parent (Root) —" options={parentOptions}
                    error={errors.REF_ID_REF_DANA} disabled={parentLocked} />
                <FormInput label="ID Sumber Dana" required type="number" value={formData.idRefDana}
                    onChange={(e) => setFormData({ ...formData, idRefDana: e.target.value })}
                    placeholder="Contoh: 101" disabled={!!selectedItem}
                    helperText={selectedItem ? "ID tidak dapat diubah setelah dibuat." : "ID harus berupa angka unik."}
                    error={errors.ID_REF_DANA} />
                <FormInput label="Deskripsi" required value={formData.deskripsi}
                    onChange={(e) => setFormData({ ...formData, deskripsi: e.target.value })}
                    placeholder="Contoh: Bantuan Operasional Sekolah" error={errors.DESKRIPSI_SUMBER_DANA} />
                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanSumberDana;
