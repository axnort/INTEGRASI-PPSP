import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import Modal from '../../../components/ui/Modal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FilterSelect from '../../../components/ui/FilterSelect';
import StatusLegend from '../../../components/ui/StatusLegend';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormAlert from '../../../components/ui/FormAlert';
import InfoPanel from '../../../components/ui/InfoPanel';
import Badge from '../../../components/ui/Badge';
import FpdDetailTable from '../../../components/ui/FpdDetailTable';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonLocked, ButtonView, ButtonExportExcel, ActionGroup } from '../../../components/ui/Buttons';
import {
    fetchFpd,
    createFpd,
    updateFpd,
    deleteFpd,
    exportFpdExcel,
    getFpdById,
} from '../../../api/keuangan/fpd.api';
import { fetchRkt } from '../../../api/keuangan/rkt.api';
import { fetchRka } from '../../../api/keuangan/rka.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const HalamanFPD = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canAdd = (isSuperAdmin || userMenus.includes('fpd_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('fpd_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('fpd_delete'));
    const canExport = (isSuperAdmin || userMenus.includes('fpd_export'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [errors, setErrors] = useState({});
    const [detailData, setDetailData] = useState(null);
    const { isOpen: showForm, open: openForm, close: closeForm } = useDisclosure(false);
    const { isOpen: showDetail, open: openDetail, close: closeDetail } = useDisclosure(false);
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

    // Dropdown data
    const [rktList, setRktList] = useState([]);
    const [rkaList, setRkaList] = useState([]);

    const emptyDetail = { ID_DT_PROGKER: '', QTY: '', VOLUME: '', HARGA_SATUAN: '', SATUAN: '', LINK_BUKTI_NOTA_FPD: '' };
    const emptyForm = { ID_PROGRAM_KERJA: '', TGL_FPD: '', detail: [{ ...emptyDetail }] };

    const [formData, setFormData] = useState({ ...emptyForm });

    // ================= FETCH =================
    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, statusFilter, debouncedSearch, limit]);

    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });
            if (statusFilter) {
                params.status = statusFilter;
            }
            const res = await fetchFpd(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadDropdowns = async () => {
        try {
            const results = await Promise.allSettled([
                fetchRkt({
                    per_page: 9999,
                    is_verified: true,
                    status: 'Disetujui',
                }),
                fetchRka({ per_page: 9999 }),
            ]);
            if (results[0].status === 'fulfilled') setRktList(results[0].value.data || []);
            if (results[1].status === 'fulfilled') setRkaList(results[1].value.data || []);
        } catch (err) {
            console.error('Load dropdowns error:', err);
        }
    };

    // ================= FORMAT =================
    const formatRupiah = (num) => {
        if (!num && num !== 0) return '-';
        return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(num);
    };

    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    const getStatusVariant = (status) => {
        const map = {
            'Draft': 'secondary',
            'Diajukan': 'primary',
            'Di Acc Waka': 'warning',
            'Di Acc Bendahara': 'info',
            'Disetujui': 'success',
            'Dicairkan': 'dark',
        };
        return map[status] || 'secondary';
    };

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const res = await exportFpdExcel();
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_fpd_${new Date().toISOString().slice(0, 10)}.xlsx`);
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

    // ================= DETAIL ITEMS HELPERS =================
    // Filter RKA items by selected program kerja
    const filteredRkaList = rkaList.filter(
        (rka) => String(rka.ID_PROGRAM_KERJA) === String(formData.ID_PROGRAM_KERJA)
    );

    const addDetailRow = () => {
        setFormData((prev) => ({ ...prev, detail: [...prev.detail, { ...emptyDetail }] }));
    };

    const removeDetailRow = (idx) => {
        setFormData((prev) => {
            const detail = [...prev.detail];
            detail.splice(idx, 1);
            return { ...prev, detail: detail.length ? detail : [{ ...emptyDetail }] };
        });
    };

    const handleDetailChange = (idx, field, value) => {
        setFormData((prev) => {
            const detail = [...prev.detail];
            detail[idx] = { ...detail[idx], [field]: value };
            return { ...prev, detail };
        });
    };

    const getDetailTotal = (item) => {
        return (Number(item.QTY) || 0) * (Number(item.VOLUME) || 0) * (Number(item.HARGA_SATUAN) || 0);
    };

    const getGrandTotal = () => {
        return formData.detail.reduce((sum, item) => sum + getDetailTotal(item), 0);
    };

    // ================= HANDLERS =================
    const handleOpenForm = async (item = null) => {
        setErrors({});
        if (item) {
            setSelectedItem(item);
            // Load dropdowns dan detail FPD secara parallel
            const [, detailResult] = await Promise.allSettled([
                loadDropdowns(),
                getFpdById(item.ID_FPD),
            ]);

            if (detailResult.status === 'fulfilled') {
                const full = detailResult.value.data || detailResult.value;
                setFormData({
                    ID_PROGRAM_KERJA: full.ID_PROGRAM_KERJA || '',
                    TGL_FPD: (full.TGL_FPD || '').slice(0, 10),
                    detail: (full.detail || []).map((d) => ({
                        ID_DT_FPD: d.ID_DT_FPD || '',
                        ID_DT_PROGKER: d.ID_DT_PROGKER || '',
                        QTY: d.QTY || '',
                        VOLUME: d.VOLUME || '',
                        HARGA_SATUAN: d.HARGA_SATUAN || '',
                        SATUAN: d.SATUAN || '',
                        LINK_BUKTI_NOTA_FPD: d.LINK_BUKTI_NOTA_FPD || '',
                    })),
                });
            } else {
                setFormData({
                    ID_PROGRAM_KERJA: item.ID_PROGRAM_KERJA || '',
                    TGL_FPD: (item.TGL_FPD || '').slice(0, 10),
                    detail: [{ ...emptyDetail }],
                });
            }
        } else {
            setSelectedItem(null);
            setFormData({ ...emptyForm, detail: [{ ...emptyDetail }] });
            await loadDropdowns();
        }

        openForm();
    };

    const handleChange = (field, value) => {
        setFormData((prev) => {
            const updated = { ...prev, [field]: value };
            // Reset detail items when changing program kerja
            if (field === 'ID_PROGRAM_KERJA') {
                updated.detail = [{ ...emptyDetail }];
            }
            return updated;
        });
    };

    const handleSave = async () => {
        try {
            setErrors({});
            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            const payload = {
                ID_PROGRAM_KERJA: formData.ID_PROGRAM_KERJA ? Number(formData.ID_PROGRAM_KERJA) : null,
                TGL_FPD: formData.TGL_FPD || null,
                detail: formData.detail.map((d) => ({
                    ...(d.ID_DT_FPD ? { ID_DT_FPD: Number(d.ID_DT_FPD) } : {}),
                    ID_DT_PROGKER: d.ID_DT_PROGKER ? Number(d.ID_DT_PROGKER) : null,
                    QTY: d.QTY !== '' ? Number(d.QTY) : null,
                    VOLUME: d.VOLUME !== '' ? Number(d.VOLUME) : null,
                    HARGA_SATUAN: d.HARGA_SATUAN !== '' ? Number(d.HARGA_SATUAN) : null,
                    SATUAN: d.SATUAN || null,
                    LINK_BUKTI_NOTA_FPD: d.LINK_BUKTI_NOTA_FPD || null,
                })),
            };

            if (selectedItem) {
                await updateFpd(selectedItem.ID_FPD, payload);
            } else {
                await createFpd(payload);
            }

            await loadData(page);
            closeForm();
            alert.success('Data FPD berhasil disimpan.');
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                setErrors(res.errors);
            } else {
                setErrors({ general: res?.message || 'Terjadi kesalahan.' });
            }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus FPD ${row.NAMA_PROGRAM_KERJA || ''}?`, confirmText: 'Ya, Hapus!' });
        if (result) {
            try {
                await deleteFpd(row.ID_FPD);
                await loadData(page);
                alert.success('Data FPD berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data FPD.');
            }
        }
    };

    // ================= DETAIL VIEW =================
    const handleShowDetail = async (row) => {
        try {
            const res = await getFpdById(row.ID_FPD);
            setDetailData(res.data || res);
            openDetail();
        } catch (err) {
            console.error('Detail error:', err);
            alert.error('Gagal memuat detail FPD.');
        }
    };

    const detailColumns = [
        { key: 'no', label: '#', render: (_, row, idx) => idx + 1 },
        { key: 'nama_rka', label: 'Nama RKA', render: (_, row) => row.NAMA_RKA || '-' },
        { key: 'qty', label: 'Qty', render: (_, row) => row.QTY },
        { key: 'volume', label: 'Volume', render: (_, row) => row.VOLUME },
        { key: 'harga_satuan', label: 'Harga Satuan', render: (_, row) => formatRupiah(row.HARGA_SATUAN) },
        { key: 'satuan', label: 'Satuan', render: (_, row) => row.SATUAN || '-' },
        { key: 'total', label: 'Total', render: (_, row) => formatRupiah(row.TOTAL || (row.QTY * row.VOLUME * row.HARGA_SATUAN)) },
        {
            key: 'bukti',
            label: 'Bukti/Nota',
            sortable: false,
            render: (_, row) =>
                row.LINK_BUKTI_NOTA_FPD ? (
                    <a href={row.LINK_BUKTI_NOTA_FPD} target="_blank" rel="noopener noreferrer" className="btn btn-sm btn-outline-primary">
                        <i className="bi bi-box-arrow-up-right"></i>
                    </a>
                ) : (
                    <span className="text-muted">-</span>
                ),
        },
    ];

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'program_kerja',
            label: 'Program Kerja',
            sortValue: (row) => row.NAMA_PROGRAM_KERJA || '',
            render: (_, row) => row.NAMA_PROGRAM_KERJA || '-',
        },
        {
            key: 'kegiatan',
            label: 'Kegiatan',
            sortValue: (row) => row.NAMA_KEGIATAN || '',
            render: (_, row) => row.NAMA_KEGIATAN || '-',
        },
        {
            key: 'coa',
            label: 'COA',
            sortValue: (row) => row.KODE_COA || '',
            render: (_, row) => `${row.KODE_COA || ''} - ${row.DESKRIPSI_COA || '-'}`,
        },
        {
            key: 'tgl_fpd',
            label: 'Tanggal FPD',
            sortValue: (row) => row.TGL_FPD || '',
            render: (_, row) => row.TGL_FPD || '-',
        },
        {
            key: 'nominal_fpd',
            label: 'Nominal FPD',
            sortValue: (row) => row.NOMINAL_FPD || 0,
            render: (_, row) => formatRupiah(row.NOMINAL_FPD),
        },
        {
            key: 'nominal_sisa',
            label: 'Sisa Pagu',
            sortValue: (row) => row.NOMINAL_SISA || 0,
            render: (_, row) => formatRupiah(row.NOMINAL_SISA),
        },
        {
            key: 'nip_validator',
            label: 'Validator',
            render: (_, row) => {
                if (!row.NIP_VALIDATOR_FPD) return <span className="text-muted">-</span>;
                return (
                    <div>
                        <div>{row.NAMA_VALIDATOR}</div>
                        {row.JABATAN_VALIDATOR && (
                            <small className="text-muted">{row.JABATAN_VALIDATOR}</small>
                        )}
                    </div>
                );
            },
        },
        {
            key: 'status',
            label: 'Status',
            sortValue: (row) => row.STATUS || '',
            render: (_, row) => (
                <Badge variant={getStatusVariant(row.STATUS)}>
                    {row.STATUS || '-'}
                </Badge>
            ),
        },
    ];

    columns.push({
        key: 'actions',
        label: 'Aksi',
        render: (_, row) => {
            const editable = ['Draft', 'Diajukan'].includes(row.STATUS);

            return (
                <ActionGroup>
                    <ButtonView onClick={() => handleShowDetail(row)} title="Lihat Detail" />
                    {editable && canEdit && <ButtonEdit onClick={() => handleOpenForm(row)} />}
                    {editable && canDelete && <ButtonDelete onClick={() => handleDelete(row)} />}
                    {!editable && (canEdit || canDelete) && (
                        <ButtonLocked title="Tidak dapat diubah/dihapus karena status sudah diproses" />
                    )}
                </ActionGroup>
            );
        },
    });

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <StatusLegend
                    title="Keterangan Status FPD"
                    items={[
                        { label: 'Draft', variant: getStatusVariant('Draft'), description: 'FPD baru dibuat, belum ada detail item.' },
                        { label: 'Diajukan', variant: getStatusVariant('Diajukan'), description: 'FPD sudah memiliki detail, menunggu verifikasi.' },
                        { label: 'Di Acc Waka', variant: getStatusVariant('Di Acc Waka'), description: 'Telah disetujui oleh Waka.' },
                        { label: 'Di Acc Bendahara', variant: getStatusVariant('Di Acc Bendahara'), description: 'Telah disetujui oleh Bendahara.' },
                        { label: 'Disetujui', variant: getStatusVariant('Disetujui'), description: 'Telah disetujui oleh Kepala Sekolah.' },
                        { label: 'Dicairkan', variant: getStatusVariant('Dicairkan'), description: 'Dana sudah dicairkan / terkunci.' },
                    ]}
                />

                <DataTable
                    title="Data FPD"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data FPD."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari FPD..." />}
                    exportActions={canExport && <ButtonExportExcel onClick={handleExportExcel} />}
                    headerActions={
                        <>
                            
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
                                    { value: 'Di Acc Waka', label: 'Di Acc Waka' },
                                    { value: 'Di Acc Bendahara', label: 'Di Acc Bendahara' },
                                    { value: 'Disetujui', label: 'Disetujui' },
                                    { value: 'Dicairkan', label: 'Dicairkan' },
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
                title={`${selectedItem ? 'Edit' : 'Tambah'} FPD`}
                size="xl"
                loading={loading}
            >
                <FormSelect
                    label="Program Kerja (RKT)"
                    required
                    value={formData.ID_PROGRAM_KERJA}
                    onChange={(e) => handleChange('ID_PROGRAM_KERJA', e.target.value)}
                    placeholder="-- Pilih Program Kerja --"
                    options={rktList.map((r) => ({
                        value: r.ID_PROGRAM_KERJA,
                        label: r.PROGRAM_KERJA,
                    }))}
                    error={errors.ID_PROGRAM_KERJA}
                />

                <FormInput
                    label="Tanggal FPD"
                    type="date"
                    required
                    value={formData.TGL_FPD}
                    onChange={(e) => handleChange('TGL_FPD', e.target.value)}
                    error={errors.TGL_FPD}
                />

                {/* Detail Items */}
                <FpdDetailTable
                    detail={formData.detail}
                    filteredRkaList={filteredRkaList}
                    errors={errors}
                    disabled={!formData.ID_PROGRAM_KERJA}
                    onAdd={addDetailRow}
                    onRemove={removeDetailRow}
                    onChange={handleDetailChange}
                    getDetailTotal={getDetailTotal}
                    getGrandTotal={getGrandTotal}
                    formatRupiah={formatRupiah}
                />

                <FormAlert message={errors.general} />
            </FormModal>

            {/* Detail View Modal */}
            <Modal
                show={showDetail}
                onClose={() => { closeDetail(); setDetailData(null); }}
                title="Detail FPD"
                size="xl"
                footer={
                    <button className="btn btn-secondary" onClick={() => { closeDetail(); setDetailData(null); }}>
                        Tutup
                    </button>
                }
            >
                {detailData && (
                    <>
                        <InfoPanel
                            variant="light"
                            items={[
                                { label: 'Program Kerja', value: detailData.NAMA_PROGRAM_KERJA || '-' },
                                { label: 'Kegiatan', value: detailData.NAMA_KEGIATAN || '-' },
                                { label: 'COA', value: `${detailData.KODE_COA || ''} - ${detailData.DESKRIPSI_COA || '-'}` },
                                { label: 'Tahun Anggaran', value: detailData.TAHUN_ANGGARAN || '-' },
                            ]}
                        />
                        <InfoPanel
                            variant="info"
                            items={[
                                { label: 'Tanggal FPD', value: formatDate(detailData.TGL_FPD) },
                                { label: 'Pagu Anggaran', value: formatRupiah(detailData.NOMINAL_ANGGARAN), bold: true },
                                { label: 'Nominal FPD', value: formatRupiah(detailData.NOMINAL_FPD), bold: true },
                                { label: 'Sisa Pagu', value: formatRupiah(detailData.NOMINAL_SISA), bold: true },
                            ]}
                        />
                        <InfoPanel
                            variant="secondary"
                            items={[
                                { label: 'Penanggung Jawab', value: detailData.NAMA_PENANGGUNG_JAWAB || '-' },
                                {
                                    label: 'Validator',
                                    value: detailData.NAMA_VALIDATOR
                                        ? `${detailData.NAMA_VALIDATOR}${detailData.JABATAN_VALIDATOR ? ` (${detailData.JABATAN_VALIDATOR})` : ''}`
                                        : '-',
                                },
                                { label: 'Status', value: detailData.STATUS || '-' },
                            ]}
                        />

                        <DataTable
                            title="Detail Item FPD"
                            columns={detailColumns}
                            data={detailData.detail || []}
                            emptyText="Tidak ada detail item."
                        />
                    </>
                )}
            </Modal>
        </>
    );
};
export default HalamanFPD;
