import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormAlert from '../../../components/ui/FormAlert';
import StatusLegend from '../../../components/ui/StatusLegend';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonLocked, ButtonExportExcel, ButtonExportPdf, ActionGroup } from '../../../components/ui/Buttons';
import Badge from '../../../components/ui/Badge';
import {
    fetchRka,
    createRka,
    updateRka,
    deleteRka,
    exportRkaExcel,
    exportRkaPdf,
} from '../../../api/keuangan/rka.api';
import { fetchRkt } from '../../../api/keuangan/rkt.api';
import { fetchSumberDana } from '../../../api/keuangan/sumberDana.api';
import { fetchTarif } from '../../../api/keuangan/tarif.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

const HalamanRKA = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canAdd = (isSuperAdmin || userMenus.includes('rka_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('rka_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('rka_delete'));
    const canExport = (isSuperAdmin || userMenus.includes('rka_export'));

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

    // Dropdown data
    const [rktList, setRktList] = useState([]);
    const [sumberDanaList, setSumberDanaList] = useState([]);
    const [tarifList, setTarifList] = useState([]);
    const [selectedTarifId, setSelectedTarifId] = useState('');

    const emptyForm = {
        ID_PROGRAM_KERJA: '',
        ID_REF_DANA: '',
        QTY: 1,
        VOLUME: 1,
        HARGA_SATUAN: '',
        SATUAN: '',
        TGL_AWAL: new Date().toISOString().slice(0, 10),
        TGL_AKHIR: '',
    };

    const [formData, setFormData] = useState({ ...emptyForm });

    // Computed nominal (readonly) = QTY × Volume × Harga Satuan
    const computedNominal = (Number(formData.QTY) || 0) * (Number(formData.VOLUME) || 0) * (Number(formData.HARGA_SATUAN) || 0);

    // ================= FETCH =================
    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, debouncedSearch, limit]);

    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });
            const res = await fetchRka(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadDropdowns = async () => {
        const results = await Promise.allSettled([
            fetchRkt({ per_page: 9999 }),
            fetchSumberDana({ per_page: 9999 }),
            fetchTarif({ per_page: 9999 }),
        ]);
        if (results[0].status === 'fulfilled') {
            setRktList(results[0].value.data || []);
        }
        if (results[1].status === 'fulfilled') {
            setSumberDanaList(results[1].value.data || []);
        }
        if (results[2].status === 'fulfilled') {
            setTarifList(results[2].value.data || []);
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

    const getStatusVariant = (status) => {
        const map = {
            'Draft': 'secondary',
            'Diajukan': 'primary',
            'Di Acc Waka': 'warning',
            'Di Acc Bendahara': 'info',
            'Disetujui': 'success',
            'Terkunci': 'dark',
        };
        return map[status] || 'secondary';
    };

    // ================= EXPORT =================
    const handleExportExcel = async () => {
        try {
            const res = await exportRkaExcel();
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_rka_${new Date().toISOString().slice(0, 10)}.xlsx`);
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
            const res = await exportRkaPdf();
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_rka_${new Date().toISOString().slice(0, 10)}.pdf`);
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
        setSelectedTarifId('');
        loadDropdowns();

        if (item) {
            setSelectedItem(item);
            setFormData({
                ID_PROGRAM_KERJA: item.ID_PROGRAM_KERJA || '',
                ID_REF_DANA: item.ID_REF_DANA || '',
                QTY: item.QTY || '',
                VOLUME: item.VOLUME || '',
                HARGA_SATUAN: item.HARGA_SATUAN || '',
                SATUAN: item.SATUAN || '',
                TGL_AWAL: (item.TGL_AWAL || '').slice(0, 10),
                TGL_AKHIR: (item.TGL_AKHIR || '').slice(0, 10),
            });
        } else {
            setSelectedItem(null);
            setFormData({ ...emptyForm });
        }
        openForm();
    };

    const handleTarifChange = (tarifId) => {
        const tarif = tarifList.find(t => String(t.id_ref_tarif) === String(tarifId));
        setSelectedTarifId(tarifId);
        if (tarif) {
            // Tentukan satuan: gunakan DESKRIPSI_JENIS_TARIF jika tersedia dan cukup pendek (max 10 karakter), jika tidak default "paket"
            let satuan = 'paket';
            if (tarif.DESKRIPSI_JENIS_TARIF && tarif.DESKRIPSI_JENIS_TARIF.length <= 10) {
                satuan = tarif.DESKRIPSI_JENIS_TARIF;
            }
            setFormData((prev) => ({
                ...prev,
                HARGA_SATUAN: tarif.NOMINAL || '',
                SATUAN: satuan,
            }));
        }
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSave = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        try {
            setErrors({});

            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            const payload = {
                ID_PROGRAM_KERJA: Number(formData.ID_PROGRAM_KERJA) || undefined,
                ID_REF_DANA: Number(formData.ID_REF_DANA) || undefined,
                QTY: Number(formData.QTY) || undefined,
                VOLUME: Number(formData.VOLUME) || undefined,
                HARGA_SATUAN: Number(formData.HARGA_SATUAN) || undefined,
                SATUAN: formData.SATUAN || undefined,
                TGL_AWAL: formData.TGL_AWAL || null,
                TGL_AKHIR: formData.TGL_AKHIR || null,
            };

            if (selectedItem) {
                await updateRka(selectedItem.ID_DT_PROGKER, payload);
            } else {
                await createRka(payload);
            }

            await loadData(page);
            closeForm();
            alert.success('Data RKA berhasil disimpan.');
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                if (res.errors.TGL_AKHIR) {
                    res.errors.TGL_AKHIR = res.errors.TGL_AKHIR.map(msg => 
                        msg.toLowerCase().includes("after or equal") 
                            ? "Tanggal akhir harus lebih besar atau sama dengan tanggal awal." 
                            : msg
                    );
                }
                setErrors(res.errors);
            } else {
                setErrors({ general: res?.message || 'Terjadi kesalahan.' });
            }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus RKA ${row.NAMA_PROGRAM_KERJA || ''}?`, confirmText: 'Ya, Hapus!' });
        if (result) {
            try {
                await deleteRka(row.ID_DT_PROGKER);
                await loadData(page);
                alert.success('Data RKA berhasil dihapus.');
            } catch (err) {
                console.error('Delete error:', err);
                const res = err.response?.data;
                alert.error(res?.message || 'Gagal menghapus data RKA.');
            }
        }
    };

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
            render: (_, row) => `${row.KODE_COA || ''} - ${row.NAMA_COA || '-'}`,
        },
        {
            key: 'tahun',
            label: 'Tahun',
            sortValue: (row) => row.TAHUN_ANGGARAN || '',
            render: (_, row) => row.TAHUN_ANGGARAN || '-',
        },
        {
            key: 'qty',
            label: 'Qty',
            sortValue: (row) => row.QTY || 0,
            render: (_, row) => row.QTY,
        },
        {
            key: 'volume',
            label: 'Vol',
            sortValue: (row) => row.VOLUME || 0,
            render: (_, row) => (row.VOLUME !== null && row.VOLUME !== undefined) ? row.VOLUME : '-',
        },
        {
            key: 'satuan',
            label: 'Satuan',
            sortValue: (row) => row.SATUAN || '',
            render: (_, row) => row.SATUAN || '-',
        },
        {
            key: 'harga',
            label: 'Harga Satuan',
            sortValue: (row) => row.HARGA_SATUAN || 0,
            render: (_, row) => formatRupiah(row.HARGA_SATUAN),
        },
        {
            key: 'total',
            label: 'Total',
            sortValue: (row) => row.NOMINAL|| 0,
            render: (_, row) => formatRupiah(row.NOMINAL),
        },
        {
            key: 'status',
            label: 'Status',
            render: (_, row) => (
                <Badge variant={getStatusVariant(row.STATUS)}>
                    {row.STATUS || '-'}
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
                        {canDeleteItem && <ButtonDelete onClick={() => handleDelete(row)} disabled={!!row.IS_USED} />}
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
                    title="Keterangan Status RKA"
                    items={[
                        { label: 'Diajukan', variant: 'primary', description: 'RKA sudah diisi, menunggu verifikasi.' },
                        { label: 'Disetujui', variant: 'success', description: 'Telah diverifikasi oleh Kepala Sekolah.' },
                        { label: 'Terkunci', variant: 'dark', description: 'Sudah digunakan dalam transaksi.' },
                    ]}
                />

                <DataTable
                    title="Data RKA"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data RKA."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari RKA..." />}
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
                title={`${selectedItem ? 'Edit' : 'Tambah'} RKA`}
                size="lg"
                loading={loading}
            >
                <FormSelect
                    label="Program Kerja Aktif"
                    required
                    value={formData.ID_PROGRAM_KERJA}
                    onChange={(e) => handleChange('ID_PROGRAM_KERJA', e.target.value)}
                    placeholder="-- Pilih Program Kerja --"
                    options={rktList
                        .filter(r => !['Disetujui', 'Terkunci'].includes(r.STATUS) && (r.SISA_PAGU > 0 || (selectedItem && String(r.ID_PROGRAM_KERJA) === String(selectedItem.ID_PROGRAM_KERJA))))
                        .map(r => ({ value: r.ID_PROGRAM_KERJA, label: `${r.PROGRAM_KERJA} — Sisa: ${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(r.SISA_PAGU)}${r.STATUS ? ` [${r.STATUS}]` : ''}` }))}
                    error={errors.ID_PROGRAM_KERJA}
                />

                <PageRow>
                    <PageCol size={6}>
                        <FormSelect
                            label="Referensi Tarif"
                            required
                            value={selectedTarifId}
                            onChange={(e) => handleTarifChange(e.target.value)}
                            placeholder="-- Pilih Tarif --"
                            options={tarifList.map(t => ({
                                value: t.id_ref_tarif,
                                label: `${t.DESKRIPSI_JENIS_TARIF || t.DESKRIPSI_TARIF || 'Tarif'} — ${t.DESKRIPSI_TARIF || ''} (${new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(t.NOMINAL || 0)})`
                            }))}
                            helperText="Otomatis mengisi harga satuan dari tarif yang dipilih."
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormSelect
                            label="Sumber Dana"
                            required
                            value={formData.ID_REF_DANA}
                            onChange={(e) => handleChange('ID_REF_DANA', e.target.value)}
                            placeholder="-- Pilih Sumber Dana --"
                            options={sumberDanaList.map(sd => ({ value: sd.ID_REF_DANA, label: sd.DESKRIPSI_SUMBER_DANA || `Sumber Dana #${sd.ID_REF_DANA}` }))}
                            error={errors.ID_REF_DANA}
                        />
                    </PageCol>
                </PageRow>

                <PageRow>
                    <PageCol size={4}>
                        <FormInput
                            label="QTY"
                            required
                            type="number"
                            min="1"
                            value={formData.QTY}
                            onChange={(e) => handleChange('QTY', e.target.value)}
                            placeholder="1"
                            error={errors.QTY}
                        />
                    </PageCol>
                    <PageCol size={4}>
                        <FormInput
                            label="Volume"
                            required
                            type="number"
                            min="1"
                            value={formData.VOLUME}
                            onChange={(e) => handleChange('VOLUME', e.target.value)}
                            placeholder="1"
                            error={errors.VOLUME}
                        />
                    </PageCol>
                    <PageCol size={4}>
                        <FormInput
                            label="Satuan"
                            required
                            type="text"
                            value={formData.SATUAN}
                            onChange={(e) => handleChange('SATUAN', e.target.value)}
                            placeholder="paket, orang..."
                            maxLength={10}
                            error={errors.SATUAN}
                        />
                    </PageCol>
                </PageRow>

                <PageRow>
                    <PageCol size={6}>
                        <FormInput
                            label="Harga Satuan"
                            required
                            type="number"
                            min="0"
                            value={formData.HARGA_SATUAN}
                            onChange={(e) => handleChange('HARGA_SATUAN', e.target.value)}
                            placeholder="0"
                            helperText="Otomatis dari Referensi Tarif, masih bisa disesuaikan."
                            error={errors.HARGA_SATUAN}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormInput
                            label="Nominal"
                            type="text"
                            value={formatRupiah(computedNominal)}
                            disabled
                            helperText="Rumus: QTY × Volume × Harga Satuan."
                            error={errors.TOTAL_PROGKER}
                        />
                    </PageCol>
                </PageRow>

                <PageRow>
                    <PageCol size={6}>
                        <FormInput
                            label="Tanggal Awal Detail"
                            type="date"
                            required
                            value={formData.TGL_AWAL}
                            onChange={(e) => handleChange('TGL_AWAL', e.target.value)}
                            error={errors.TGL_AWAL}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormInput
                            label="Tanggal Akhir Detail"
                            type="date"
                            required
                            value={formData.TGL_AKHIR}
                            onChange={(e) => handleChange('TGL_AKHIR', e.target.value)}
                            error={errors.TGL_AKHIR}
                        />
                    </PageCol>
                </PageRow>

                <FormAlert message={errors.general} />
            </FormModal>
        </>
    );
};

export default HalamanRKA;
