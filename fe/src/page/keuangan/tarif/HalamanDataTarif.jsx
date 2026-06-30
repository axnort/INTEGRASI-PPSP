import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormTextarea from '../../../components/ui/FormTextarea';
import FormAlert from '../../../components/ui/FormAlert';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonExportExcel, ButtonExportPdf, ActionGroup } from '../../../components/ui/Buttons';
import {
    fetchTarif,
    createTarif,
    updateTarif,
    deleteTarif,
    exportTarifExcel,
    exportTarifPdf,
} from '../../../api/keuangan/tarif.api';

import { fetchJenisTarif } from '../../../api/keuangan/jenisTarif.api';
import { fetchTahunAnggaran } from '../../../api/keuangan/tahunAnggaran.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

// Format ke mata uang rupiah
const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(angka);
};

const HalamanDataTarif = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canSearch = (isSuperAdmin || userMenus.includes('tarif_read'));
    const canAdd = (isSuperAdmin || userMenus.includes('tarif_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('tarif_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('tarif_delete'));
    const canExport = (isSuperAdmin || userMenus.includes('tarif_export'));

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

    // Master data untuk dropdown
    const [jenisTarifOptions, setJenisTarifOptions] = useState([]);
    const [tahunAnggaranOptions, setTahunAnggaranOptions] = useState([]);

    const [formData, setFormData] = useState({
        idJenisTarif: '',
        idTaAnggaran: '',
        nominal: '',
        deskripsiTarif: '',
        tglPenetapan: '',
    });

    // ================= FETCH =================
    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, debouncedSearch, limit]);

    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const sortParamMap = {
                jenisTarif: 'jenis_tarif',
                tahunAnggaran: 'tahun_anggaran',
                nominal: 'nominal',
                deskripsi: 'deskripsi',
                tglPenetapan: 'tanggal_penetapan',
            };

            const params = buildParams({}, {
                page: currentPage,
                sortMap: sortParamMap,
            });

            const res = await fetchTarif(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadMasterData = async () => {
        try {
            const [resJenisTarif, resTahunAnggaran] = await Promise.all([
                fetchJenisTarif({ per_page: 9999 }),
                fetchTahunAnggaran({ per_page: 9999 })
            ]);
            setJenisTarifOptions(resJenisTarif.data || []);
            setTahunAnggaranOptions(resTahunAnggaran.data || []);
        } catch (err) {
            console.error('Error fetching master data:', err);
        }
    };

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const res = await exportTarifExcel();
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_tarif_${new Date().toISOString().slice(0, 10)}.xlsx`);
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
            const res = await exportTarifPdf();
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_tarif_${new Date().toISOString().slice(0, 10)}.pdf`);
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
    const handleOpenForm = (item = null) => {
        setErrors({});
        loadMasterData();

        if (item) {
            setSelectedItem(item);
            setFormData({
                idJenisTarif: item.ID_JENIS_TARIF || '',
                idTaAnggaran: item.ID_TA_ANGGARAN || '',
                nominal: item.NOMINAL || '',
                deskripsiTarif: item.DESKRIPSI_TARIF || '',
                // format date YYYY-MM-DD
                tglPenetapan: item.TGL_PENETAPAN ? item.TGL_PENETAPAN.split('T')[0] : '',
            });
        } else {
            setSelectedItem(null);
            setFormData({
                idJenisTarif: '',
                idTaAnggaran: '',
                nominal: '',
                deskripsiTarif: '',
                tglPenetapan: new Date().toISOString().split('T')[0],
            });
        }
        openForm();
    };

    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        try {
            setErrors({});

            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            const payload = {
                ID_JENIS_TARIF: formData.idJenisTarif,
                ID_TA_ANGGARAN: formData.idTaAnggaran,
                NOMINAL: formData.nominal,
                DESKRIPSI_TARIF: formData.deskripsiTarif,
                TGL_PENETAPAN: formData.tglPenetapan,
            };

            if (selectedItem) {
                await updateTarif(selectedItem.id_ref_tarif, payload);
            } else {
                await createTarif(payload);
            }

            await loadData(page);
            closeForm();
            alert.success('Data Tarif berhasil disimpan.');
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
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Tarif ${row.DESKRIPSI_JENIS_TARIF || row.id_ref_tarif}?`, confirmText: 'Ya, Hapus!' });

        if (result) {
            try {
                await deleteTarif(row.id_ref_tarif);
                await loadData(page);
                alert.success('Data Tarif berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data Tarif.');
            }
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'jenisTarif',
            label: 'Jenis Tarif',
            sortable: true,
            sortValue: (row) => row.DESKRIPSI_JENIS_TARIF,
            render: (_, row) => row.DESKRIPSI_JENIS_TARIF,
        },
        {
            key: 'tahunAnggaran',
            label: 'Tahun Anggaran',
            sortable: true,
            sortValue: (row) => row.DESKRIPSI_TAHUN_ANGGARAN,
            render: (_, row) => row.DESKRIPSI_TAHUN_ANGGARAN,
        },
        {
            key: 'nominal',
            label: 'Nominal',
            sortable: true,
            sortValue: (row) => row.NOMINAL,
            render: (_, row) => formatRupiah(row.NOMINAL),
        },
        {
            key: 'deskripsi',
            label: 'Deskripsi',
            sortable: true,
            sortValue: (row) => row.DESKRIPSI_TARIF || '',
            render: (_, row) => row.DESKRIPSI_TARIF || '-',
        },
        {
            key: 'tglPenetapan',
            label: 'Tgl Penetapan',
            sortable: true,
            sortValue: (row) => row.TGL_PENETAPAN,
            render: (_, row) => row.TGL_PENETAPAN ? row.TGL_PENETAPAN.split('T')[0] : '-',
        },
    ];

    if (canEdit || canDelete) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => (
                <ActionGroup>
                    {canEdit && <ButtonEdit onClick={() => handleOpenForm(row)} />}
                    {canDelete && <ButtonDelete onClick={() => handleDelete(row)} />}
                </ActionGroup>
            ),
        });
    }

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <DataTable
                    title="Data Tarif"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data Tarif."
                    
                    searchActions={canSearch && <SearchInput value={search} onChange={setSearch} placeholder="Cari Tarif..." />}
                    exportActions={canExport && (
                                <>
                                    <ButtonExportExcel onClick={handleExportExcel} />
                                    <ButtonExportPdf onClick={handleExportPdf} />
                                </>
                            )}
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
                title={`${selectedItem ? 'Edit' : 'Tambah'} Tarif`}
                loading={loading}
            >
                <FormSelect
                    label="Jenis Tarif"
                    value={formData.idJenisTarif}
                    onChange={(e) => setFormData({ ...formData, idJenisTarif: e.target.value })}
                    placeholder="-- Pilih Jenis Tarif --"
                    options={jenisTarifOptions.map(jt => ({ value: jt.ID_JENIS_TARIF, label: jt.DESKRIPSI_JENIS_TARIF }))}
                    error={errors.ID_JENIS_TARIF}
                />

                <FormSelect
                    label="Tahun Anggaran"
                    value={formData.idTaAnggaran}
                    onChange={(e) => setFormData({ ...formData, idTaAnggaran: e.target.value })}
                    placeholder="-- Pilih Tahun Anggaran --"
                    options={tahunAnggaranOptions.map(ta => ({ value: ta.id, label: ta.tahun }))}
                    error={errors.ID_TA_ANGGARAN}
                />

                <FormInput
                    label="Nominal"
                    type="number"
                    min="0"
                    value={formData.nominal}
                    onChange={(e) => setFormData({ ...formData, nominal: e.target.value })}
                    placeholder="Contoh: 150000"
                    error={errors.NOMINAL}
                />

                <FormInput
                    label="Tanggal Penetapan"
                    type="date"
                    value={formData.tglPenetapan}
                    onChange={(e) => setFormData({ ...formData, tglPenetapan: e.target.value })}
                    error={errors.TGL_PENETAPAN}
                />

                <FormTextarea
                    label="Deskripsi (Opsional)"
                    value={formData.deskripsiTarif}
                    onChange={(e) => setFormData({ ...formData, deskripsiTarif: e.target.value })}
                    placeholder="Tambahkan keterangan singkat"
                    error={errors.DESKRIPSI_TARIF}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanDataTarif;
