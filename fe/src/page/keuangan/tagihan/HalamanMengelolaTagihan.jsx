import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FilterSelect from '../../../components/ui/FilterSelect';
import FormInput from '../../../components/ui/FormInput';
import FormSelect from '../../../components/ui/FormSelect';
import FormSelectAsync from '../../../components/ui/FormSelectAsync';
import FormAlert from '../../../components/ui/FormAlert';
import Badge from '../../../components/ui/Badge';
import { PageRow, PageCol } from '../../../components/ui/PageLayout';
import { ButtonAdd, ButtonEdit, ButtonDelete, ButtonExportExcel, ActionGroup } from '../../../components/ui/Buttons';

import {
    createTagihanSiswa,
    deleteTagihanSiswa,
    exportTagihanSiswaExcel,
    fetchTagihanSiswa,
    updateTagihanSiswa,
    fetchSiswaAktif,
} from '../../../api/keuangan/tagihanSiswa.api';
import { fetchJenisPembayaran } from '../../../api/keuangan/jenisPembayaran.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';
import { fetchJenisTagihan } from '../../../api/keuangan/jenisTagihan.api';

const bulanMap = {
    1: 'Januari',
    2: 'Februari',
    3: 'Maret',
    4: 'April',
    5: 'Mei',
    6: 'Juni',
    7: 'Juli',
    8: 'Agustus',
    9: 'September',
    10: 'Oktober',
    11: 'November',
    12: 'Desember',
};

const bulanOptions = Object.entries(bulanMap).map(([value, label]) => ({
    value,
    label,
}));

const formatRupiah = (angka) =>
    new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(Number(angka) || 0);

const formatTanggal = (value) => {
    if (!value) return '-';
    return String(value).slice(0, 10);
};

const emptyForm = {
    NISN_SISWA: '',
    ID_JENIS_TAGIHAN: '',
    BULAN_TAGIHAN_SISWA: '',
    TAHUN_TAGIHAN_SISWA: String(new Date().getFullYear()),
    JUMLAH_TAGIHAN_SISWA: '',
    STATUS_TAGIHAN_SISWA: 'BELUM LUNAS',
    DUEDATETIME_TAGIHAN_SISWA: '',
};

const getStatusVariant = (status) => {
    const s = status?.toUpperCase() || '';
    if (s === 'LUNAS') return 'success';
    if (s === 'BATAL') return 'danger';
    if (s === 'CICILAN') return 'warning';
    if (s === 'BELUM LUNAS') return 'danger';
    return 'warning';
};

const HalamanMengelolaTagihan = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const canAdd = (isSuperAdmin || userMenus.includes('tagihan_siswa_create'));
    const canEdit = (isSuperAdmin || userMenus.includes('tagihan_siswa_update'));
    const canDelete = (isSuperAdmin || userMenus.includes('tagihan_siswa_delete'));

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [filterStatus, setFilterStatus] = useState('');
    const [selectedItem, setSelectedItem] = useState(null);
    const [formData, setFormData] = useState({ ...emptyForm });
    const [errors, setErrors] = useState({});
    const [allSiswa, setAllSiswa] = useState([]);
    const [allJenisTagihan, setAllJenisTagihan] = useState([]);

    const jenisTagihanList = useMemo(() => {
        return allJenisTagihan.map((row) => ({
            value: row.id_jenis_tagihan || row.ID_JENIS_TAGIHAN,
            label: row.deskripsi_jenis_tagihan || row.DESKRIPSI_JENIS_TAGIHAN,
        }));
    }, [allJenisTagihan]);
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
    } = useServerTable({ initialSort: { key: 'status', dir: 'asc' } });

    const siswaSuggestions = useMemo(() => {
        return allSiswa;
    }, [allSiswa]);

    const siswaIdByNisn = useMemo(() => {
        return siswaSuggestions.reduce((acc, row) => {
            const nisn = row.nisn_siswa || row.NISN_SISWA;
            const id = row.id_siswa_tetap || row.ID_SISWA_TETAP;
            if (nisn) {
                acc[String(nisn).trim()] = id;
            }
            return acc;
        }, {});
    }, [siswaSuggestions]);

    const isRestrictedEdit = Boolean(selectedItem && Number(selectedItem.total_dibayar) > 0);
    const isLunas = Boolean(selectedItem?.sudah_lunas);

    useEffect(() => {
        loadData(page);
        loadOptions();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, debouncedSearch, limit, filterStatus]);

    const loadOptionsSiswa = async (inputValue) => {
        try {
            const res = await fetchSiswaAktif({ search: inputValue });
            const data = res?.data || [];
            
            // Perbarui allSiswa agar siswaIdByNisn tetap sinkron
            setAllSiswa((prev) => {
                const map = new Map(prev.map(item => [item.NISN_SISWA, item]));
                data.forEach(item => map.set(item.NISN_SISWA, item));
                return Array.from(map.values());
            });

            return data.map((row) => ({
                value: row.NISN_SISWA,
                label: `${row.NISN_SISWA} - ${row.NAMA_SISWA_TETAP}`,
            }));
        } catch (err) {
            console.error('Failed to load siswa options', err);
            return [];
        }
    };

    const loadOptions = async () => {
        try {
            const resJenisTagihan = await fetchJenisTagihan({ per_page: 1000 });
            setAllJenisTagihan(resJenisTagihan?.data || resJenisTagihan || []);
        } catch (err) {
            console.error('Failed to load options', err);
        }
    };

    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });

            if (filterStatus) {
                params.status = filterStatus;
            }

            const res = await fetchTagihanSiswa(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data tagihan siswa.');
        } finally {
            setLoading(false);
        }
    };


    const handleOpenForm = (item = null) => {
        setErrors({});

        if (item) {
            setSelectedItem(item);
            setFormData({
                NISN_SISWA: item.siswa?.nisn_siswa ? String(item.siswa.nisn_siswa) : '',
                ID_JENIS_TAGIHAN: item.id_jenis_tagihan ? String(item.id_jenis_tagihan) : '',
                BULAN_TAGIHAN_SISWA: item.bulan_tagihan_siswa ? String(item.bulan_tagihan_siswa) : '',
                TAHUN_TAGIHAN_SISWA: item.tahun_tagihan_siswa ? String(item.tahun_tagihan_siswa) : '',
                JUMLAH_TAGIHAN_SISWA: item.jumlah_tagihan_siswa ? String(item.jumlah_tagihan_siswa) : '',
                STATUS_TAGIHAN_SISWA: item.status_tagihan_siswa || 'BELUM LUNAS',
                DUEDATETIME_TAGIHAN_SISWA: formatTanggal(item.duedate_tagihan_siswa),
            });
        } else {
            setSelectedItem(null);
            setFormData({
                ...emptyForm,
                TAHUN_TAGIHAN_SISWA: String(new Date().getFullYear()),
            });
        }

        openForm();
    };

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        try {
            setErrors({});

            const nisn = String(formData.NISN_SISWA || '').trim();
            const resolvedSiswaId = siswaIdByNisn[nisn] || selectedItem?.id_siswa_tetap;

            if (!resolvedSiswaId) {
                setErrors({
                    NISN_SISWA: ['NISN siswa belum dikenali. Pilih NISN dari daftar siswa yang tersedia di tabel.'],
                });
                return;
            }

            const result = await alert.confirm({ title: 'Konfirmasi Simpan', message: 'Apakah Anda yakin ingin menyimpan data ini?', confirmText: 'Ya, Simpan' });
            if (!result) return;

            const payload = {
                ID_SISWA_TETAP: Number(resolvedSiswaId) || undefined,
                ID_JENIS_TAGIHAN: Number(formData.ID_JENIS_TAGIHAN) || undefined,
                BULAN_TAGIHAN_SISWA: formData.BULAN_TAGIHAN_SISWA || undefined,
                TAHUN_TAGIHAN_SISWA: formData.TAHUN_TAGIHAN_SISWA || undefined,
                JUMLAH_TAGIHAN_SISWA: Number(formData.JUMLAH_TAGIHAN_SISWA) || undefined,
                STATUS_TAGIHAN_SISWA: formData.STATUS_TAGIHAN_SISWA || undefined,
                DUEDATETIME_TAGIHAN_SISWA: formData.DUEDATETIME_TAGIHAN_SISWA || undefined,
            };

            if (selectedItem) {
                await updateTagihanSiswa(selectedItem.id_tagihan_siswa, payload);
            } else {
                await createTagihanSiswa(payload);
            }

            await loadData(page);
            closeForm();
            alert.success(`Data tagihan siswa berhasil ${selectedItem ? 'diperbarui' : 'ditambahkan'}.`);
        } catch (err) {
            const res = err.response?.data;

            if (res?.errors) {
                setErrors(res.errors);
            } else {
                const message = res?.message || 'Terjadi kesalahan saat menyimpan data tagihan.';
                setErrors({ general: message });
                alert.error(message);
            }
        }
    };

    const handleDelete = async (row) => {
        const result = await alert.confirm({ title: 'Konfirmasi Hapus', confirmClassName: 'btn-danger', message: `Yakin ingin menghapus Tagihan ${row.siswa?.nama_siswa_tetap || `#${row.id_tagihan_siswa}`}?`, confirmText: 'Ya, Hapus!' });

        if (!result) return;

        try {
            await deleteTagihanSiswa(row.id_tagihan_siswa);
            await loadData(page);
            alert.success('Data tagihan siswa berhasil dihapus.');
        } catch (err) {
            const res = err.response?.data;
            alert.error(res?.message || 'Gagal menghapus data tagihan siswa.');
        }
    };

    const handleExportExcel = async () => {
        try {
            const res = await exportTagihanSiswaExcel({
                search,
                status: filterStatus || undefined,
            });
            const url = window.URL.createObjectURL(new Blob([res.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `export_tagihan_siswa_${new Date().toISOString().slice(0, 10)}.xlsx`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
        } catch (err) {
            console.error('Export Excel error:', err);
            alert.error('Gagal mengunduh Excel.');
        }
    };

    const columns = [
        {
            key: 'nama_siswa',
            label: 'Siswa',
            sortable: true,
            render: (_, row) => `${row.siswa?.nama_siswa_tetap || '-'} (${row.siswa?.nisn_siswa || '-'})`,
        },
        {
            key: 'jenis_pembayaran',
            label: 'Jenis Tagihan',
            sortable: true,
            render: (_, row) => row.jenis_tagihan?.deskripsi_jenis_tagihan || '-',
        },
        {
            key: 'periode',
            label: 'Periode',
            sortable: false,
            render: (_, row) =>
                `${bulanMap[row.bulan_tagihan_siswa] || row.bulan_tagihan_siswa || '-'} ${row.tahun_tagihan_siswa || ''}`.trim(),
        },
        {
            key: 'jumlah_tagihan',
            label: 'Total Tagihan',
            sortable: false,
            render: (_, row) => formatRupiah(row.jumlah_tagihan_siswa),
        },
        {
            key: 'total_dibayar',
            label: 'Dibayar',
            sortable: false,
            render: (_, row) => formatRupiah(row.total_dibayar),
        },
        {
            key: 'sisa_tagihan',
            label: 'Sisa Tagihan',
            sortable: false,
            render: (_, row) => formatRupiah(row.sisa_tagihan),
        },
        {
            key: 'duedate',
            label: 'Jatuh Tempo',
            sortable: false,
            render: (_, row) => formatTanggal(row.duedate_tagihan_siswa),
        },
        {
            key: 'status',
            label: 'Status',
            sortable: true,
            render: (_, row) => {
                const status = row.status_tagihan_siswa?.toUpperCase() || '-';
                return <Badge variant={getStatusVariant(status)}>{status}</Badge>;
            },
        },
    ];

    if (canEdit || canDelete) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            sortable: false,
            render: (_, row) => {
                const hasPayment = Number(row.total_dibayar) > 0;

                return (
                    <ActionGroup>
                        {canEdit && !row.sudah_lunas && (
                            <ButtonEdit onClick={() => handleOpenForm(row)} />
                        )}
                        {canDelete && (
                            <ButtonDelete
                                onClick={() => handleDelete(row)}
                                disabled={hasPayment}
                            />
                        )}
                    </ActionGroup>
                );
            },
        });
    }

    return (
        <>
            
            <PageContainer>
                <DataTable
                    title="Data Tagihan Siswa"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Belum ada data tagihan siswa."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari siswa / jenis tagihan..." />}
                    headerActions={
                        <>
                            <ButtonExportExcel onClick={handleExportExcel} />
                            <FilterSelect
                                value={filterStatus}
                                onChange={(val) => {
                                    setFilterStatus(val);
                                    setPage(1);
                                }}
                                placeholder="Semua Status"
                                options={[
                                    { value: 'BELUM LUNAS', label: 'Belum Lunas' },
                                    { value: 'DICICIL', label: 'Dicicil' },
                                    { value: 'LUNAS', label: 'Lunas' },
                                    { value: 'BATAL', label: 'Batal' },
                                ]}
                                width={180}
                            />
                            
                            {canAdd && <ButtonAdd onClick={() => handleOpenForm()} />}
                        </>
                    }
                />
            </PageContainer>

            <FormModal
                show={showForm}
                onClose={closeForm}
                onSubmit={!isLunas ? handleSave : undefined}
                title={`${selectedItem ? 'Edit' : 'Tambah'} Tagihan Siswa`}
                size="lg"
                loading={loading}
            >
                <FormAlert message={errors.general} />

                {isRestrictedEdit && (
                    <FormAlert
                        message="Tagihan ini sudah memiliki pembayaran. Hanya status dan tanggal jatuh tempo yang dapat diubah."
                        type="warning"
                    />
                )}

                {isLunas && (
                    <FormAlert
                        message="Tagihan ini sudah lunas sehingga tidak dapat diedit lagi."
                        type="success"
                    />
                )}

                <PageRow>
                    <PageCol size={6}>
                        <FormSelectAsync
                            label="Siswa (NISN / Nama)"
                            required
                            value={
                                formData.NISN_SISWA
                                    ? {
                                          value: formData.NISN_SISWA,
                                          label: `${formData.NISN_SISWA} - ${allSiswa.find(s => s.NISN_SISWA === formData.NISN_SISWA)?.NAMA_SISWA_TETAP || 'Tanpa Nama'}`,
                                      }
                                    : null
                            }
                            onChange={(selected) => handleChange('NISN_SISWA', selected ? selected.value : '')}
                            loadOptions={loadOptionsSiswa}
                            disabled={isRestrictedEdit || isLunas}
                            placeholder="Ketik NISN atau Nama Siswa..."
                            error={errors.NISN_SISWA}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormSelect
                            label="Jenis Tagihan"
                            required
                            value={formData.ID_JENIS_TAGIHAN}
                            onChange={(e) => handleChange('ID_JENIS_TAGIHAN', e.target.value)}
                            disabled={isRestrictedEdit || isLunas}
                            placeholder="Pilih jenis tagihan"
                            options={jenisTagihanList}
                            error={errors.ID_JENIS_TAGIHAN}
                        />
                    </PageCol>
                </PageRow>

                <PageRow>
                    <PageCol size={4}>
                        <FormSelect
                            label="Bulan Tagihan"
                            required
                            value={formData.BULAN_TAGIHAN_SISWA}
                            onChange={(e) => handleChange('BULAN_TAGIHAN_SISWA', e.target.value)}
                            disabled={isRestrictedEdit || isLunas}
                            placeholder="Pilih bulan"
                            options={bulanOptions}
                            error={errors.BULAN_TAGIHAN_SISWA}
                        />
                    </PageCol>
                    <PageCol size={4}>
                        <FormInput
                            label="Tahun Tagihan"
                            required
                            inputMode="numeric"
                            maxLength={4}
                            value={formData.TAHUN_TAGIHAN_SISWA}
                            onChange={(e) => handleChange('TAHUN_TAGIHAN_SISWA', e.target.value.replace(/\D/g, '').slice(0, 4))}
                            disabled={isRestrictedEdit || isLunas}
                            placeholder="2026"
                            error={errors.TAHUN_TAGIHAN_SISWA}
                        />
                    </PageCol>
                    <PageCol size={4}>
                        <FormSelect
                            label="Status"
                            required
                            value={formData.STATUS_TAGIHAN_SISWA}
                            onChange={(e) => handleChange('STATUS_TAGIHAN_SISWA', e.target.value)}
                            disabled={isLunas}
                            options={[
                                { value: 'BELUM LUNAS', label: 'Belum Lunas' },
                                { value: 'DICICIL', label: 'Dicicil' },
                                { value: 'LUNAS', label: 'Lunas' },
                                { value: 'BATAL', label: 'Batal' },
                            ]}
                            error={errors.STATUS_TAGIHAN_SISWA}
                        />
                    </PageCol>
                </PageRow>

                <PageRow>
                    <PageCol size={6}>
                        <FormInput
                            label="Jumlah Tagihan"
                            type="number"
                            required
                            min="1"
                            step="any"
                            prefix="Rp"
                            value={formData.JUMLAH_TAGIHAN_SISWA}
                            onChange={(e) => handleChange('JUMLAH_TAGIHAN_SISWA', e.target.value)}
                            disabled={isRestrictedEdit || isLunas}
                            placeholder="Masukkan nominal tagihan"
                            error={errors.JUMLAH_TAGIHAN_SISWA}
                        />
                    </PageCol>
                    <PageCol size={6}>
                        <FormInput
                            label="Jatuh Tempo"
                            type="date"
                            required
                            value={formData.DUEDATETIME_TAGIHAN_SISWA}
                            onChange={(e) => handleChange('DUEDATETIME_TAGIHAN_SISWA', e.target.value)}
                            disabled={isLunas}
                            error={errors.DUEDATETIME_TAGIHAN_SISWA}
                        />
                    </PageCol>
                </PageRow>
            </FormModal>
        </>
    );
};

export default HalamanMengelolaTagihan;
