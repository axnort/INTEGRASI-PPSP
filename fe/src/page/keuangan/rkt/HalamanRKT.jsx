import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FilterSelect from '../../../components/ui/FilterSelect';
import StatusLegend from '../../../components/ui/StatusLegend';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormTextarea from '../../../components/ui/FormTextarea';
import FormAlert from '../../../components/ui/FormAlert';
import Badge from '../../../components/ui/Badge';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonLocked, ButtonExportExcel, ActionGroup } from '../../../components/ui/Buttons';


import {
    fetchRkt,
    createRkt,
    updateRkt,
    deleteRkt,
    exportRktExcel,
} from '../../../api/keuangan/rkt.api';
import { fetchKegiatan } from '../../../api/keuangan/kegiatan.api';
import { fetchTahunAnggaran } from '../../../api/keuangan/tahunAnggaran.api';
import { fetchCoa } from '../../../api/keuangan/coa.api';
import { fetchTahunAkademik } from '../../../api/keuangan/tahunAkademik.api';
import { fetchUnit } from '../../../api/keuangan/unit.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

/**
 * Flatten tree COA menjadi array opsi dropdown
 * COA tree dari /coa/tree punya CHILDREN nested
 */
const flattenCoaTree = (nodes) => {
    if (!nodes) return [];
    return nodes.reduce((acc, node) => {
        acc.push(node);
        if (node.CHILDREN && node.CHILDREN.length > 0) {
            acc.push(...flattenCoaTree(node.CHILDREN));
        }
        return acc;
    }, []);
};

/**
 * Flatten tree Kegiatan menjadi array opsi dropdown
 * Kegiatan tree punya children nested
 */
const flattenKegiatanTree = (nodes) => {
    if (!nodes) return [];
    return nodes.reduce((acc, node) => {
        acc.push(node);
        if (node.children && node.children.length > 0) {
            acc.push(...flattenKegiatanTree(node.children));
        }
        return acc;
    }, []);
};

const emptyForm = {
    ID_TA_ANGGARAN: '',
    ID_UNIT: '',
    ID_KEGIATAN: '',
    ID_MASTER_COA: '',
    ID_TAN: '',
    PROGRAM_KERJA: '',
    INDIKATOR: '',
    SASARAN: '',
    NIP_PENANGGUNG_JAWAB: '',
    WAKTU_AWAL: '',
    WAKTU_AKHIR: '',
    TOTAL_PROGKER: '',
    KELUARAN_PROGKER: '',
};

const HalamanRKT = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canSearch = (isSuperAdmin || userMenus.includes('rkt_read'));
    const canAdd = (isSuperAdmin || userMenus.includes('rkt_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('rkt_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('rkt_delete'));
    const canExport = (isSuperAdmin || userMenus.includes('rkt_export'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('');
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
    const [formData, setFormData] = useState({ ...emptyForm });
    const [errors, setErrors] = useState({});

    // Dropdowns
    const [kegiatanList, setKegiatanList] = useState([]);
    const [taList, setTaList] = useState([]);
    const [coaList, setCoaList] = useState([]);
    const [tanList, setTanList] = useState([]);
    const [unitList, setUnitList] = useState([]);

    // ================= LOAD DATA =================
    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });
            if (statusFilter) {
                params.status = statusFilter;
            }
            const res = await fetchRkt(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data RKT.');
        } finally {
            setLoading(false);
        }
    };

    const loadDropdowns = async () => {
        try {
            const results = await Promise.allSettled([
                fetchKegiatan({ per_page: 1000 }),
                fetchTahunAnggaran({ per_page: 1000 }),
                fetchCoa({ per_page: 1000 }),
                fetchTahunAkademik({ per_page: 1000 }),
                fetchUnit({ per_page: 1000 }),
            ]);

            if (results[0].status === 'fulfilled') setKegiatanList(results[0].value.data || []);
            if (results[1].status === 'fulfilled') setTaList(results[1].value.data || []);
            if (results[2].status === 'fulfilled') setCoaList(results[2].value.data || []);
            if (results[3].status === 'fulfilled') setTanList(results[3].value.data || []);
            if (results[4].status === 'fulfilled') {
                const ud = results[4].value?.data;
                if (Array.isArray(ud) && Array.isArray(ud[0])) {
                    setUnitList(ud[0]);
                } else if (ud && Array.isArray(ud.data)) {
                    setUnitList(ud.data);
                } else {
                    setUnitList(Array.isArray(ud) ? ud : []);
                }
            }
        } catch (err) {
            console.error('Fetch dropdowns error:', err);
        }
    };

    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, statusFilter, debouncedSearch, limit]);

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const res = await exportRktExcel({ search, status: statusFilter });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_rkt_${new Date().toISOString().slice(0, 10)}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
        } catch (err) {
            alert.error('Gagal mengunduh Excel.');
        }
    };

    // ================= HANDLERS =================
    const handleOpenForm = (item = null) => {
        setErrors({});
        loadDropdowns();

        if (item) {
            setSelectedItem(item);
            setFormData({
                ID_TA_ANGGARAN: item.ID_TA_ANGGARAN || '',
                ID_UNIT: item.ID_UNIT || '',
                ID_KEGIATAN: item.ID_KEGIATAN || '',
                ID_MASTER_COA: item.ID_MASTER_COA || '',
                ID_TAN: item.ID_TAN || '',
                PROGRAM_KERJA: item.PROGRAM_KERJA || '',
                INDIKATOR: item.INDIKATOR || '',
                SASARAN: item.SASARAN || '',
                NIP_PENANGGUNG_JAWAB: item.NIP_PENANGGUNG_JAWAB || '',
                WAKTU_AWAL: item.WAKTU_AWAL ? item.WAKTU_AWAL.substring(0, 10) : '',
                WAKTU_AKHIR: item.WAKTU_AKHIR ? item.WAKTU_AKHIR.substring(0, 10) : '',
                TOTAL_PROGKER: item.TOTAL_PROGKER || '',
                KELUARAN_PROGKER: item.KELUARAN_PROGKER || '',
            });
        } else {
            setSelectedItem(null);
            setFormData({ ...emptyForm });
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
                ID_TA_ANGGARAN: Number(formData.ID_TA_ANGGARAN) || undefined,
                ID_UNIT: Number(formData.ID_UNIT) || undefined,
                ID_KEGIATAN: Number(formData.ID_KEGIATAN) || undefined,
                ID_MASTER_COA: Number(formData.ID_MASTER_COA) || undefined,
                ID_TAN: Number(formData.ID_TAN) || undefined,
                PROGRAM_KERJA: formData.PROGRAM_KERJA || undefined,
                INDIKATOR: formData.INDIKATOR || undefined,
                SASARAN: formData.SASARAN || undefined,
                NIP_PENANGGUNG_JAWAB: formData.NIP_PENANGGUNG_JAWAB || undefined,
                WAKTU_AWAL: formData.WAKTU_AWAL || undefined,
                WAKTU_AKHIR: formData.WAKTU_AKHIR || undefined,
                TOTAL_PROGKER: Number(formData.TOTAL_PROGKER) || undefined,
                KELUARAN_PROGKER: formData.KELUARAN_PROGKER || undefined,
            };

            if (selectedItem) {
                await updateRkt(selectedItem.ID_PROGRAM_KERJA, payload);
            } else {
                await createRkt(payload);
            }

            await loadData(page);
            closeForm();
            alert.success('Data RKT berhasil disimpan.');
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
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus RKT ${row.PROGRAM_KERJA}?`, confirmText: 'Ya, Hapus!' });

        if (result) {
            try {
                await deleteRkt(row.ID_PROGRAM_KERJA);
                await loadData(page);
                alert.success('Data RKT berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data RKT.');
            }
        }
    };

    // ================= FORMAT =================
    const formatRupiah = (num) => {
        if (!num && num !== 0) return '-';
        return new Intl.NumberFormat('id-ID', {
            style: 'currency',
            currency: 'IDR',
            minimumFractionDigits: 0,
        }).format(num);
    };

    const getStatusVariant = (val) => {
        switch (val) {
            case "Disetujui": return "success";
            case "Ditolak": return "danger";
            case "Diajukan": return "primary";
            case "Di Acc Bendahara": return "info";
            case "Di Acc Waka": return "warning";
            case "Draft": return "secondary";
            case "Terkunci": return "dark";
            default: return "secondary";
        }
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'program_kerja',
            label: 'Program Kerja',
            render: (_, row) => row.PROGRAM_KERJA,
        },
        {
            key: 'kegiatan',
            label: 'Kegiatan',
            render: (_, row) => row.NAMA_KEGIATAN || '-',
        },
        {
            key: 'tahun_anggaran',
            label: 'Tahun Anggaran',
            render: (_, row) => row.TAHUN_ANGGARAN || '-',
        },
        {
            key: 'penanggung_jawab',
            label: 'Penanggung Jawab',
            render: (_, row) => row.NAMA_PENANGGUNG_JAWAB || '-',
        },
        {
            key: 'nominal',
            label: 'Pagu RKT',
            render: (_, row) => formatRupiah(row.TOTAL_PROGKER),
        },
        {
            key: 'status',
            label: 'Status',
            sortable: false,
            render: (_, row) => (
                <Badge variant={getStatusVariant(row.STATUS)}>
                    {row.STATUS}
                </Badge>
            ),
        },
    ];

    if (canEdit || canDelete) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => {
                const canEditItem = canEdit && ['Draft', 'Diajukan'].includes(row.STATUS);
                const canDeleteItem = canDelete && ['Draft', 'Diajukan'].includes(row.STATUS);

                if (!['Draft', 'Diajukan'].includes(row.STATUS)) {
                    return (
                        <ActionGroup>
                            <ButtonLocked />
                        </ActionGroup>
                    );
                }

                return (
                    <ActionGroup>
                        {canEditItem && <ButtonEdit onClick={() => handleOpenForm(row)} />}
                        {canDeleteItem && <ButtonDelete onClick={() => handleDelete(row)} />}
                    </ActionGroup>
                );
            },
        });
    }

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <StatusLegend
                    title="Keterangan Status RKT"
                    items={[
                        { label: 'Draft', variant: getStatusVariant('Draft'), description: 'RKT baru dibuat, belum diajukan.' },
                        { label: 'Diajukan', variant: getStatusVariant('Diajukan'), description: 'Menunggu validasi Bendahara/Waka/Kepsek.' },
                        { label: 'Di Acc Bendahara', variant: getStatusVariant('Di Acc Bendahara'), description: 'Telah disetujui oleh Bendahara.' },
                        { label: 'Di Acc Waka', variant: getStatusVariant('Di Acc Waka'), description: 'Telah disetujui oleh Waka.' },
                        { label: 'Disetujui', variant: getStatusVariant('Disetujui'), description: 'Telah disetujui sepenuhnya (Kepsek).' },
                        { label: 'Terkunci', variant: getStatusVariant('Terkunci'), description: 'RKT sudah digunakan dalam transaksi, tidak bisa diubah.' },
                    ]}
                />

                <DataTable
                    title="Data RKT"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data RKT."
                    
                    searchActions={(canSearch || true) && (
                                <SearchInput value={search} onChange={setSearch} placeholder="Cari RKT..." />
                            )}
                    headerActions={
                        <>
                            {canExport && (
                                <ButtonExportExcel onClick={handleExportExcel} />
                            )}
                            <FilterSelect
                                value={statusFilter}
                                onChange={(val) => {
                                    setStatusFilter(val);
                                    setPage(1);
                                }}
                                placeholder="Semua Status"
                                options={[
                                    { value: 'Draft', label: 'Draft' },
                                    { value: 'Diajukan', label: 'Diajukan' },
                                    { value: 'Di Acc Bendahara', label: 'Di Acc Bendahara' },
                                    { value: 'Di Acc Waka', label: 'Di Acc Waka' },
                                    { value: 'Disetujui', label: 'Disetujui' },
                                    { value: 'Terkunci', label: 'Terkunci' },
                                ]}
                            />
                            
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
                title={`${selectedItem ? 'Edit' : 'Tambah'} RKT`}
                size="lg"
                loading={loading}
            >
                <PageRow>
                    <PageCol size={6}>
                        <FormSelect
                            label="Tahun Anggaran"
                            required
                            value={formData.ID_TA_ANGGARAN}
                            onChange={(e) => setFormData({ ...formData, ID_TA_ANGGARAN: e.target.value })}
                            placeholder="-- Pilih Tahun Anggaran --"
                            options={taList.map(ta => ({ value: ta.id, label: ta.tahun }))}
                            error={errors.ID_TA_ANGGARAN}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormSelect
                            label="ID Unit"
                            required
                            value={formData.ID_UNIT}
                            onChange={(e) => setFormData({ ...formData, ID_UNIT: e.target.value })}
                            placeholder="-- Pilih Unit --"
                            options={unitList.map(u => ({ value: u.id_unit, label: `${u.nama_unit} (${u.kode_unit})` }))}
                            error={errors.ID_UNIT}
                        />
                    </PageCol>
                </PageRow>

                <FormSelect
                    label="Tahun Akademik"
                    required
                    value={formData.ID_TAN}
                    onChange={(e) => setFormData({ ...formData, ID_TAN: e.target.value })}
                    placeholder="-- Pilih Tahun Akademik --"
                    options={tanList.map(tan => ({ value: tan.KODE_TA, label: `${tan.TA} - ${tan.SEMESTER}` }))}
                    error={errors.ID_TAN}
                />

                <FormSelect
                    label="Kegiatan"
                    required
                    value={formData.ID_KEGIATAN}
                    onChange={(e) => setFormData({ ...formData, ID_KEGIATAN: e.target.value })}
                    placeholder="-- Pilih Kegiatan --"
                    options={flattenKegiatanTree(kegiatanList).map(keg => ({ value: keg.ID_KEGIATAN, label: `${keg.KODE_KEGIATAN ? keg.KODE_KEGIATAN + ' - ' : ''}${keg.DESKRIPSI_KEGIATAN}` }))}
                    error={errors.ID_KEGIATAN}
                />

                <FormSelect
                    label="COA (Chart of Account)"
                    required
                    value={formData.ID_MASTER_COA}
                    onChange={(e) => setFormData({ ...formData, ID_MASTER_COA: e.target.value })}
                    placeholder="-- Pilih COA --"
                    options={flattenCoaTree(coaList).map(coa => ({ value: coa.ID_MASTER_COA, label: `${coa.KODE_COA} - ${coa.DESKRIPSI_COA}` }))}
                    error={errors.ID_MASTER_COA}
                />

                <FormInput
                    label="Program Kerja"
                    required
                    value={formData.PROGRAM_KERJA}
                    onChange={(e) => setFormData({ ...formData, PROGRAM_KERJA: e.target.value })}
                    placeholder="Nama Program Kerja"
                    error={errors.PROGRAM_KERJA}
                />

                <PageRow>
                    <PageCol size={6}>
                        <FormTextarea
                            label="Indikator"
                            required
                            value={formData.INDIKATOR}
                            onChange={(e) => setFormData({ ...formData, INDIKATOR: e.target.value })}
                            rows={2}
                            error={errors.INDIKATOR}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormTextarea
                            label="Sasaran"
                            required
                            value={formData.SASARAN}
                            onChange={(e) => setFormData({ ...formData, SASARAN: e.target.value })}
                            rows={2}
                            error={errors.SASARAN}
                        />
                    </PageCol>
                </PageRow>

                <PageRow>
                    <PageCol size={6}>
                        <FormInput
                            label="Waktu Awal"
                            type="date"
                            required
                            value={formData.WAKTU_AWAL}
                            onChange={(e) => setFormData({ ...formData, WAKTU_AWAL: e.target.value })}
                            error={errors.WAKTU_AWAL}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormInput
                            label="Waktu Akhir"
                            type="date"
                            required
                            value={formData.WAKTU_AKHIR}
                            onChange={(e) => setFormData({ ...formData, WAKTU_AKHIR: e.target.value })}
                            error={errors.WAKTU_AKHIR}
                        />
                    </PageCol>
                </PageRow>

                <PageRow>
                    <PageCol size={6}>
                        <FormInput
                            label="NIP Penanggung Jawab"
                            required
                            value={formData.NIP_PENANGGUNG_JAWAB}
                            onChange={(e) => setFormData({ ...formData, NIP_PENANGGUNG_JAWAB: e.target.value })}
                            placeholder="Nomor Induk Pegawai"
                            error={errors.NIP_PENANGGUNG_JAWAB}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormInput
                            label="Nominal (Pagu)"
                            type="number"
                            required
                            value={formData.TOTAL_PROGKER}
                            onChange={(e) => setFormData({ ...formData, TOTAL_PROGKER: e.target.value })}
                            placeholder="Rp."
                            error={errors.TOTAL_PROGKER}
                        />
                    </PageCol>
                </PageRow>

                <FormTextarea
                    label="Keluaran Program Kerja"
                    required
                    value={formData.KELUARAN_PROGKER}
                    onChange={(e) => setFormData({ ...formData, KELUARAN_PROGKER: e.target.value })}
                    rows={2}
                    error={errors.KELUARAN_PROGKER}
                />

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanRKT;
