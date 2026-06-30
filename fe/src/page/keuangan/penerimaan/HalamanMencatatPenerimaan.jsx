import React, { useState, useEffect, useCallback } from 'react';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormTextarea from '../../../components/ui/FormTextarea';
import FormAlert from '../../../components/ui/FormAlert';
import DateRangeFilter from '../../../components/ui/DateRangeFilter';
import FlipBadge from '../../../components/ui/FlipBadge';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonLocked, ButtonExportExcel, ButtonExportPdf, ActionGroup } from '../../../components/ui/Buttons';
import { useAuth } from '../../../context/AuthContext';
import {
    fetchPenerimaan,
    createPenerimaan,
    updatePenerimaan,
    deletePenerimaan,
    exportPenerimaanExcel,
    exportPenerimaanPdf,
    fetchRefSumberDana,
    fetchRefPenerimaan
} from '../../../api/keuangan/penerimaan.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const HalamanMencatatPenerimaan = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    // ================= STATE =================
    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const {
        page,
        setPage,
        search,
        setSearch,
        sort,
        handleSort,
        buildParams,
        limit,
        setLimit,
    } = useServerTable();

    // Referensi
    const [refSumberDana, setRefSumberDana] = useState([]);
    const [refPenerimaanList, setRefPenerimaanList] = useState([]);

    // Form
    const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({
        ID_REF_PENERIMAAN: '',
        ID_REF_DANA: '',
        DESKRIPSI_TR_PENERIMAAN: '',
        TANGGAL_TR_PENERIMAAN: new Date().toISOString().split('T')[0],
        JUMLAH_TR_PENERIMAAN: '',
    });
    const [errors, setErrors] = useState({});

    // Filter Tanggal
    const [filterDateStart, setFilterDateStart] = useState('');
    const [filterDateEnd, setFilterDateEnd] = useState('');

    // ================= ABILITIES =================
    const canSearch = (isSuperAdmin || userMenus.includes('penerimaan_read'));
    const canAdd = (isSuperAdmin || userMenus.includes('penerimaan_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('penerimaan_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('penerimaan_delete'));
    const canExport = (isSuperAdmin || userMenus.includes('penerimaan_export'));

    // ================= FETCH DATA =================
    const loadData = useCallback(async (currentPage = page) => {
        try {
            setLoading(true);
            const sortParamMap = {
                TANGGAL_TR_PENERIMAAN: 'tanggal',
                KATEGORI_PENERIMAAN: 'ref_penerimaan',
                DESKRIPSI_TR_PENERIMAAN: 'deskripsi',
                JUMLAH_TR_PENERIMAAN: 'jumlah',
            };
            const params = buildParams({
                per_page: 10,
                tanggal_mulai: filterDateStart,
                tanggal_selesai: filterDateEnd,
            }, {
                page: currentPage,
                sortMap: sortParamMap,
            });
            const response = await fetchPenerimaan(params);

            if (response.success) {
                setData(response.data);
                setMeta(response.meta);
            }
        } catch (error) {
            alert.error('Gagal memuat data penerimaan.');
        } finally {
            setLoading(false);
        }
    }, [page, filterDateStart, filterDateEnd, buildParams, limit]);

    const loadReferences = async () => {
        try {
            const [sumberDanaRes, refPenerimaanRes] = await Promise.all([
                fetchRefSumberDana(),
                fetchRefPenerimaan()
            ]);

            // Backend returns { success, data } for index without pagination usually, 
            // but if paginated, it's in data.data. Let's handle both.
            const sdList = Array.isArray(sumberDanaRes.data) ? sumberDanaRes.data : (sumberDanaRes.data?.data || []);
            const rpList = Array.isArray(refPenerimaanRes.data) ? refPenerimaanRes.data : (refPenerimaanRes.data?.data || []);

            setRefSumberDana(sdList);
            setRefPenerimaanList(rpList);
        } catch (error) {
            console.error("Gagal memuat referensi", error);
        }
    };

    useEffect(() => {
        loadData(page);
    }, [loadData, page, limit]);

    useEffect(() => {
        loadReferences();
    }, []);

    // ================= HANDLERS =================
    const handleAdd = () => {
        setSelectedItem(null);
        setFormData({
            ID_REF_PENERIMAAN: '',
            ID_REF_DANA: '',
            DESKRIPSI_TR_PENERIMAAN: '',
            TANGGAL_TR_PENERIMAAN: new Date().toISOString().split('T')[0],
            JUMLAH_TR_PENERIMAAN: '',
        });
        setErrors({});
        openForm();
    };

    const handleEdit = (item) => {
        setSelectedItem(item);
        setFormData({
            ID_REF_PENERIMAAN: item.ID_REF_PENERIMAAN || '',
            ID_REF_DANA: item.ID_REF_DANA || '',
            DESKRIPSI_TR_PENERIMAAN: item.DESKRIPSI_TR_PENERIMAAN || '',
            TANGGAL_TR_PENERIMAAN: item.TANGGAL_TR_PENERIMAAN ? item.TANGGAL_TR_PENERIMAAN.split('T')[0] : '',
            JUMLAH_TR_PENERIMAAN: item.JUMLAH_TR_PENERIMAAN || '',
        });
        setErrors({});
        openForm();
    };

    const handleDelete = async (id) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus 'Hapus Data', 'Apakah Anda yakin ingin menghapus data penerimaan ini?'?`, confirmText: 'Ya, Hapus!' });
        if (!result) return;

        try {
            const response = await deletePenerimaan(id);
            if (response.success) {
                alert.success(response.message || 'Berhasil menghapus data.');
                if (data.length === 1 && page > 1) {
                    setPage(page - 1);
                } else {
                    loadData();
                }
            } else {
                alert.error(response.message || 'Gagal menghapus data.');
            }
        } catch (error) {
            alert.error(error.response?.data?.message || 'Gagal menghapus data.');
        }
    };

    const handleSave = async () => {
        try {
            setErrors({});
            const result = await alert.confirm({
            title: 'Simpan Data',
            message: 'Apakah Anda yakin ingin menyimpan data ini?',
            confirmText: 'Ya, Lanjutkan'
        });
            if (!result) return;

            // Pastikan format jumlah berupa angka
            const payload = {
                ...formData,
                JUMLAH_TR_PENERIMAAN: parseFloat(formData.JUMLAH_TR_PENERIMAAN) || 0
            };

            let response;
            if (selectedItem) {
                response = await updatePenerimaan(selectedItem.ID_TR_PENERIMAAN, payload);
            } else {
                response = await createPenerimaan(payload);
            }

            if (response.success) {
                alert.success(response.message || 'Berhasil menyimpan data.');
                closeForm();
                loadData();
            } else {
                if (response.errors) {
                    setErrors(response.errors);
                }
                alert.error(response.message || 'Gagal menyimpan data.');
            }
        } catch (error) {
            if (error.response?.data?.errors) {
                setErrors(error.response.data.errors);
            }
            alert.error(error.response?.data?.message || 'Gagal menyimpan data.');
        }
    };

    const handleExportExcel = async () => {
        try {
            const response = await exportPenerimaanExcel({ search, tanggal_mulai: filterDateStart, tanggal_selesai: filterDateEnd });
            const url = window.URL.createObjectURL(new Blob([response]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Penerimaan_${new Date().getTime()}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            } catch (error) {
            alert.error('Gagal mengekspor Excel.');
        }
    };

    const handleExportPdf = async () => {
        try {
            const response = await exportPenerimaanPdf({ search, tanggal_mulai: filterDateStart, tanggal_selesai: filterDateEnd });
            const url = window.URL.createObjectURL(new Blob([response]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Penerimaan_${new Date().getTime()}.pdf`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            } catch (error) {
            alert.error('Gagal mengekspor PDF.');
        }
    };

    const formatCurrency = (value) => {
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0
        }).format(value);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', {
            day: '2-digit',
            month: 'long',
            year: 'numeric'
        });
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'TANGGAL_TR_PENERIMAAN',
            label: 'Tanggal',
            sortable: true,
            render: (val) => formatDate(val)
        },
        {
            key: 'KATEGORI_PENERIMAAN',
            label: 'Kategori',
            sortable: true,
        },
        {
            key: 'DESKRIPSI_TR_PENERIMAAN',
            label: 'Deskripsi',
            sortable: true,
        },
        {
            key: 'JUMLAH_TR_PENERIMAAN',
            label: 'Penerimaan (Rp)',
            sortable: true,
            render: (val) => formatCurrency(val)
        },
        {
            key: 'SALDO',
            label: 'Saldo (Rp)',
            sortable: false,
            render: (val) => formatCurrency(val)
        },
        {
            key: 'NIP_PENERIMA',
            label: 'Status',
            sortable: false,
            render: (val, row) => (
                <FlipBadge
                    isDraft={!val}
                    label={val ? 'Diposting' : 'Draft'}
                    keterangan={val ? `Oleh: ${row.NAMA_PENERIMA || val}` : 'Belum diverifikasi'}
                />
            )
        },
    ];

    if (canEdit || canDelete) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => {
                if (row.NIP_PENERIMA) {
                    return (
                        <ActionGroup>
                            <ButtonLocked title="Sudah diverifikasi" />
                        </ActionGroup>
                    );
                }

                return (
                    <ActionGroup>
                        {canEdit && <ButtonEdit onClick={() => handleEdit(row)} />}
                        {canDelete && <ButtonDelete onClick={() => handleDelete(row.ID_TR_PENERIMAAN)} />}
                    </ActionGroup>
                );
            },
        });
    }

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <DateRangeFilter
                    startDate={filterDateStart}
                    endDate={filterDateEnd}
                    onStartChange={setFilterDateStart}
                    onEndChange={setFilterDateEnd}
                />

                <DataTable
                    title="Buku Kas Umum - Penerimaan"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    loading={loading}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari penerimaan..." />}
                    exportActions={canExport && (
                                <>
                                    <ButtonExportExcel onClick={handleExportExcel} />
                                    <ButtonExportPdf onClick={handleExportPdf} />
                                </>
                            )}
                    headerActions={
                        <>
                            
                            
                            {canAdd && <ButtonAdd onClick={handleAdd} />}
                        </>
                    }
                />
            </PageContainer>

            <FormModal
                show={showForm}
                onClose={closeForm}
                onSubmit={handleSave}
                title={selectedItem ? 'Edit Penerimaan' : 'Tambah Penerimaan'}
                loading={loading}
            >
                <FormInput
                    label="Tanggal Penerimaan"
                    type="date"
                    required
                    value={formData.TANGGAL_TR_PENERIMAAN}
                    onChange={(e) => setFormData({ ...formData, TANGGAL_TR_PENERIMAAN: e.target.value })}
                    error={errors.TANGGAL_TR_PENERIMAAN}
                />

                <FormSelect
                    label="Kategori Penerimaan"
                    required
                    value={formData.ID_REF_PENERIMAAN}
                    onChange={(e) => setFormData({ ...formData, ID_REF_PENERIMAAN: e.target.value })}
                    placeholder="-- Pilih Kategori --"
                    options={refPenerimaanList.map(ref => ({
                        value: ref.id_ref_penerimaan || ref.id,
                        label: ref.deskripsi_ref_penerimaan || ref.deskripsi || `Kategori ID: ${ref.id_ref_penerimaan || ref.id}`
                    }))}
                    error={errors.ID_REF_PENERIMAAN}
                />

                <FormSelect
                    label="Sumber Dana"
                    required
                    value={formData.ID_REF_DANA}
                    onChange={(e) => setFormData({ ...formData, ID_REF_DANA: e.target.value })}
                    placeholder="-- Pilih Sumber Dana --"
                    options={refSumberDana.map(sd => ({
                        value: sd.ID_REF_DANA || sd.id,
                        label: sd.DESKRIPSI_SUMBER_DANA || sd.deskripsi || `Sumber Dana ID: ${sd.ID_REF_DANA || sd.id}`
                    }))}
                    error={errors.ID_REF_DANA}
                />

                <FormTextarea
                    label="Deskripsi"
                    value={formData.DESKRIPSI_TR_PENERIMAAN}
                    onChange={(e) => setFormData({ ...formData, DESKRIPSI_TR_PENERIMAAN: e.target.value })}
                    placeholder="Contoh: Penerimaan BOS Provinsi Bulan April"
                    rows={3}
                    error={errors.DESKRIPSI_TR_PENERIMAAN}
                />

                <FormInput
                    label="Jumlah Penerimaan (Rp)"
                    type="number"
                    required
                    min="1"
                    value={formData.JUMLAH_TR_PENERIMAAN}
                    onChange={(e) => setFormData({ ...formData, JUMLAH_TR_PENERIMAAN: e.target.value })}
                    placeholder="Contoh: 1500000"
                    error={errors.JUMLAH_TR_PENERIMAAN}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanMencatatPenerimaan;
