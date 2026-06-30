import React, { useState, useEffect, useCallback } from 'react';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormTextarea from '../../../components/ui/FormTextarea';
import FormAlert from '../../../components/ui/FormAlert';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonExportExcel, ActionGroup } from '../../../components/ui/Buttons';
import { useAuth } from '../../../context/AuthContext';
import { fetchEvaluasiRkt, createEvaluasiRkt, updateEvaluasiRkt, deleteEvaluasiRkt, exportEvaluasiRktExcel } from '../../../api/keuangan/evaluasiRkt.api';
import { fetchRktEligibleEvaluasi } from '../../../api/keuangan/rkt.api';
import { fetchRefPm } from '../../../api/keuangan/refPm.api';
import { useAlert } from '../../../hooks/useAlert';

const HalamanEvaluasiRKT = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");
    const canAdd = (isSuperAdmin || userMenus.includes('evaluasi_rkt_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('evaluasi_rkt_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('evaluasi_rkt_delete'));
    const canSearch = (isSuperAdmin || userMenus.includes('evaluasi_rkt_read'));
    const canExport = (isSuperAdmin || userMenus.includes('evaluasi_rkt_export'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);

    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [sort, setSort] = useState({ key: '', dir: '' });
    const [search, setSearch] = useState('');
    const [idProgramKerja, setIdProgramKerja] = useState('');
    const [idRefPm, setIdRefPm] = useState('');

    // Modal Form
    const [showForm, setShowForm] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({
        ID_PROGRAM_KERJA: '',
        ID_REF_PM: '',
        TGL_PM: '',
        DESKRIPSI_TR_PM: '',
    });
    const [errors, setErrors] = useState({});

    // References
    const [rktList, setRktList] = useState([]);
    const [refPmList, setRefPmList] = useState([]);

    // ================= DATA FETCHING =================
    const loadData = useCallback(async (pageStr = 1) => {
        try {
            setLoading(true);
            const params = { 
                page: pageStr, 
                per_page: limit,
                search,
                sort_by: sort.key,
                sort_dir: sort.dir,
                id_program_kerja: idProgramKerja,
                id_ref_pm: idRefPm,
            };
            const response = await fetchEvaluasiRkt(params);
            
            if (response.success) {
                setData(response.data);
                setMeta(response.meta);
            }
        } catch (error) {
            console.error('Gagal memuat data evaluasi RKT:', error);
            alert.error('Gagal memuat data');
        } finally {
            setLoading(false);
        }
    }, [search, idProgramKerja, idRefPm, sort]);

    const loadReferences = async () => {
        try {
            // Load only RKTs eligible for evaluation (server-side filtered)
            const rktRes = await fetchRktEligibleEvaluasi({ per_page: limit });
            if (rktRes.success) {
                setRktList(rktRes.data);
            }

            const pmRes = await fetchRefPm({ per_page: limit });
            if (pmRes.success) {
                setRefPmList(pmRes.data);
            }
        } catch (error) {
            console.error('Gagal memuat referensi:', error);
        }
    };

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            loadData(page);
        }, 300);
        return () => clearTimeout(delayDebounceFn);
    }, [loadData, page]);

    useEffect(() => {
        loadReferences();
    }, []);

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const params = { search, id_program_kerja: idProgramKerja, id_ref_pm: idRefPm };
            const res = await exportEvaluasiRktExcel(params);
            
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `evaluasi_rkt_${new Date().toISOString().slice(0, 10)}.xlsx`);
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

    // ================= HANDLERS =================
    const handleOpenForm = (item = null) => {
        setErrors({});
        if (item) {
            setSelectedItem(item);
            setFormData({
                ID_PROGRAM_KERJA: item.ID_PROGRAM_KERJA || '',
                ID_REF_PM: item.ID_REF_PM || '',
                TGL_PM: item.TGL_PM ? item.TGL_PM.split('T')[0].split(' ')[0] : '', // Format date to YYYY-MM-DD
                DESKRIPSI_TR_PM: item.DESKRIPSI_TR_PM || '',
            });
        } else {
            setSelectedItem(null);
            setFormData({
                ID_PROGRAM_KERJA: '',
                ID_REF_PM: '',
                TGL_PM: new Date().toISOString().split('T')[0], // Default today
                DESKRIPSI_TR_PM: '',
            });
        }
        setShowForm(true);
    };

    const handleSave = async () => {
        try {
            setErrors({});
            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            if (selectedItem) {
                await updateEvaluasiRkt(selectedItem.ID_PM, formData);
            } else {
                await createEvaluasiRkt(formData);
            }

            await loadData(page);
            setShowForm(false);
            alert.success('Data Evaluasi RKT berhasil disimpan.');
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                setErrors(res.errors);
            } else {
                alert.error(res?.message || 'Terjadi kesalahan');
                setErrors({ general: res?.message || 'Terjadi kesalahan' });
            }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Evaluasi RKT?`, confirmText: 'Ya, Hapus!' });
        if (result) {
            try {
                await deleteEvaluasiRkt(row.ID_PM);
                await loadData(page);
                alert.success('Data Evaluasi RKT berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data.');
            }
        }
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'program_kerja',
            label: 'Program Kerja',
            sortable: true,
            render: (_, row) => row.PROGRAM_KERJA?.PROGRAM_KERJA || '-',
        },
        {
            key: 'standar_pm',
            label: 'Standar Mutu (PM)',
            sortable: true,
            render: (_, row) => row.ref_pm?.NAMA_PM || '-',
        },
        {
            key: 'tanggal',
            label: 'Tanggal',
            sortable: true,
            render: (_, row) => formatDate(row.TGL_PM),
        },
        {
            key: 'deskripsi',
            label: 'Deskripsi Evaluasi',
            sortable: true,
            render: (_, row) => row.DESKRIPSI_TR_PM || '-',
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
            )
        });
    }

    return (
        <>
            
            <PageContainer>
                <DataTable 
                    title="Data Evaluasi RKT"
                    columns={columns}
                    data={data}
                    loading={loading}
                    meta={meta}
                    sort={sort}
                    onSort={(key, dir) => setSort({ key, dir })}
                    onPageChange={setPage}
                    onPageSizeChange={(newLimit) => { setLimit(newLimit); setPage(1); }}
                    searchActions={
                        <SearchInput
                            value={search}
                            onChange={(e) => {
                                setSearch(typeof e === 'string' ? e : e.target.value);
                                setPage(1);
                            }}
                            placeholder="Cari Evaluasi RKT..."
                        />
                    }
                    exportActions={
                        canExport && <ButtonExportExcel onClick={handleExportExcel} />
                    }
                    headerActions={
                        <>
                            {canAdd && <ButtonAdd onClick={() => handleOpenForm()} />}
                        </>
                    }
                />
            </PageContainer>

            {/* Form Modal */}
            <FormModal
                title={selectedItem ? "Ubah Evaluasi RKT" : "Tambah Evaluasi RKT"}
                show={showForm}
                onClose={() => setShowForm(false)}
                onSubmit={handleSave}
                size="lg"
                loading={loading}
            >
                <FormSelect
                    label="Program Kerja"
                    required
                    value={formData.ID_PROGRAM_KERJA}
                    onChange={(e) => setFormData({...formData, ID_PROGRAM_KERJA: e.target.value})}
                    placeholder="-- Pilih Program Kerja --"
                    options={rktList.map(rkt => ({
                        value: rkt.ID_PROGRAM_KERJA,
                        label: `${rkt.PROGRAM_KERJA} (Status: ${rkt.STATUS})`
                    }))}
                    error={errors.ID_PROGRAM_KERJA}
                    helperText={!selectedItem ? 'Hanya menampilkan Program Kerja yang memenuhi syarat evaluasi.' : undefined}
                />

                <FormSelect
                    label="Standar Mutu (Ref PM)"
                    required
                    value={formData.ID_REF_PM}
                    onChange={(e) => setFormData({...formData, ID_REF_PM: e.target.value})}
                    placeholder="-- Pilih Standar PM --"
                    options={refPmList.map(pm => ({
                        value: pm.ID_REF_PM,
                        label: pm.NAMA_PM
                    }))}
                    error={errors.ID_REF_PM}
                />

                <FormInput
                    label="Tanggal Evaluasi"
                    type="date"
                    required
                    value={formData.TGL_PM}
                    onChange={(e) => setFormData({...formData, TGL_PM: e.target.value})}
                    error={errors.TGL_PM}
                />

                <FormTextarea
                    label="Deskripsi"
                    required
                    value={formData.DESKRIPSI_TR_PM}
                    onChange={(e) => setFormData({...formData, DESKRIPSI_TR_PM: e.target.value})}
                    placeholder="Masukkan deskripsi evaluasi..."
                    rows={4}
                    error={errors.DESKRIPSI_TR_PM}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanEvaluasiRKT;
