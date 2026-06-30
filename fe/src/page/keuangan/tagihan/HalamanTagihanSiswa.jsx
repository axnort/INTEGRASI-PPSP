import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { useSiswaAuth } from '../../../context/SiswaAuthContext';
import DataTable from '../../../components/ui/DataTable';
import FormModal from '../../../components/ui/FormModal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FilterSelect from '../../../components/ui/FilterSelect';
import FormInput from '../../../components/ui/FormInput';
import FormFileInput from '../../../components/ui/FormFileInput';
import FormAlert from '../../../components/ui/FormAlert';
import InfoPanel from '../../../components/ui/InfoPanel';
import Badge from '../../../components/ui/Badge';
import TabNav from '../../../components/ui/TabNav';
import ImagePreviewModal from '../../../components/ui/ImagePreviewModal';
import { ButtonPay, ButtonView, BadgePaid, ActionGroup } from '../../../components/ui/Buttons';


import { fetchTagihanSiswa, fetchRiwayatPembayaran, bayarTagihan } from '../../../api/keuangan/tagihanSiswa.api';
import { fetchMetodePembayaran } from '../../../api/keuangan/metodePembayaran.api';
import { useAlert } from '../../../hooks/useAlert';

// Format ke mata uang rupiah
const formatRupiah = (angka) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
    }).format(angka || 0);
};

const bulanMap = {
    1: 'Januari', 2: 'Februari', 3: 'Maret', 4: 'April', 5: 'Mei', 6: 'Juni',
    7: 'Juli', 8: 'Agustus', 9: 'September', 10: 'Oktober', 11: 'November', 12: 'Desember'
};

const getStatusVariant = (status) => {
    const s = status?.toUpperCase() || '';
    if (s === 'LUNAS') return 'success';
    if (s === 'BATAL') return 'danger';
    if (s === 'DICICIL') return 'warning';
    if (s === 'BELUM LUNAS') return 'danger';
    return 'warning';
};

const HalamanTagihanSiswa = () => {
    const alert = useAlert();
    const auth = useAuth();
    const siswaAuth = useSiswaAuth();

    const isSiswaContext = !!siswaAuth?.siswa;
    const isKaryawanContext = !!auth?.user;

    const user = isSiswaContext ? siswaAuth.siswa : auth?.user;
    const role = isSiswaContext ? 'siswa' : (auth?.user ? 'karyawan' : null);

    const userMenus = Array.isArray(auth?.user?.menus) ? auth?.user?.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(auth?.user?.jabatan) && auth?.user?.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    // Periksa role user (siswa atau karyawan)
    const isSiswa = role === 'siswa';

    // Jika siswa, gunakan ability Membayar Tagihan Siswa (walau default siswa bisa bayar tagihannya sendiri).
    // Jika karyawan, cek ability Menambah Tagihan Siswa atau Membayar Tagihan Siswa.
    const canPay = isSiswa || (isSuperAdmin || userMenus.includes('tagihan_siswa_bayar')) || (isSuperAdmin || userMenus.includes('tagihan_siswa_create'));
    const canViewHistory = isSiswa || (isSuperAdmin || userMenus.includes('tagihan_siswa_riwayat'));

    const [activeTab, setActiveTab] = useState('tagihan'); // 'tagihan' atau 'riwayat'

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [search, setSearch] = useState('');
    const [page, setPage] = useState(1);
    const [limit, setLimit] = useState(10);
    const [sort, setSort] = useState({ key: 'status', dir: 'asc' });
    const [filterStatus, setFilterStatus] = useState('');

    // State untuk riwayat
    const [riwayatData, setRiwayatData] = useState([]);
    const [riwayatMeta, setRiwayatMeta] = useState(null);
    const [riwayatPage, setRiwayatPage] = useState(1);
    const [loadingRiwayat, setLoadingRiwayat] = useState(false);
    const [riwayatSearch, setRiwayatSearch] = useState('');
    const [riwayatSort, setRiwayatSort] = useState({ key: '', dir: '' });

    const [showForm, setShowForm] = useState(false);
    const [selectedItem, setSelectedItem] = useState(null);
    const [errors, setErrors] = useState({});

    // State untuk Preview Gambar
    const [showPreview, setShowPreview] = useState(false);
    const [previewUrl, setPreviewUrl] = useState('');

    // State untuk metode pembayaran
    const [metodePembayaranList, setMetodePembayaranList] = useState([]);

    const [formData, setFormData] = useState({
        jumlahBayar: '',
        tglBayar: new Date().toISOString().split('T')[0],
        fileBukti: null,
        idMetodePembayaran: '',
    });

    // ================= FETCH =================
    // Fetch metode pembayaran on mount
    useEffect(() => {
        const loadMetodePembayaran = async () => {
            try {
                const res = await fetchMetodePembayaran({ per_page: limit });
                const items = Array.isArray(res.data) ? res.data : (res.data?.items || []);
                setMetodePembayaranList(items);
            } catch (err) {
                console.error('Fetch metode pembayaran error:', err);
            }
        };
        loadMetodePembayaran();
    }, []);

    useEffect(() => {
        const delayDebounceFn = setTimeout(() => {
            if (activeTab === 'tagihan') {
                loadData(page);
            } else if (activeTab === 'riwayat') {
                loadRiwayatData(riwayatPage);
            }
        }, 300);

        return () => clearTimeout(delayDebounceFn);
    }, [search, filterStatus, page, sort, riwayatSearch, riwayatPage, riwayatSort, activeTab]);

    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const res = await fetchTagihanSiswa({
                page: currentPage,
                search,
                status: filterStatus,
                sort_by: {
                    namaSiswa: 'nama_siswa',
                    jenisPembayaran: 'jenis_tagihan',
                    periode: 'periode',
                    jumlahTagihan: 'jumlah_tagihan',
                    status: 'status',
                }[sort.key] || sort.key || undefined,
                sort_dir: sort.dir || undefined,
                per_page: limit
            });
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
        } finally {
            setLoading(false);
        }
    };

    const loadRiwayatData = async (currentPage = 1) => {
        try {
            setLoadingRiwayat(true);
            const res = await fetchRiwayatPembayaran({
                page: currentPage,
                search: riwayatSearch,
                sort_by: {
                    namaSiswa: 'nama_siswa',
                    tglBayar: 'tanggal_bayar',
                    jenisPembayaran: 'jenis_tagihan',
                    periode: 'periode',
                    jumlahBayar: 'jumlah_bayar',
                    statusValidasi: 'status_validasi',
                }[riwayatSort.key] || riwayatSort.key || undefined,
                sort_dir: riwayatSort.dir || undefined,
                per_page: limit
            });
            setRiwayatData(res.data || []);
            setRiwayatMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch history error:', err);
        } finally {
            setLoadingRiwayat(false);
        }
    };

    // ================= HANDLERS =================
    const handleOpenForm = (item) => {
        setErrors({});
        setSelectedItem(item);
        setFormData({
            jumlahBayar: item.sisa_tagihan || '',
            tglBayar: new Date().toISOString().split('T')[0],
            fileBukti: null,
            idMetodePembayaran: '',
        });

        // Reset file input if exists
        const fileInput = document.getElementById('fileBukti');
        if (fileInput) fileInput.value = '';

        setShowForm(true);
    };

    const handleFileChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            setFormData({ ...formData, fileBukti: e.target.files[0] });
        }
    };

    const handleSave = async () => {
        try {
            setErrors({});

            // --- Client-side validations (aligned with simulation logic) ---

            // 1. Tagihan yang sudah LUNAS tidak boleh dibayar lagi
            if (selectedItem.status_tagihan_siswa?.toUpperCase() === 'LUNAS') {
                alert.error('Tagihan ini sudah lunas. Tidak bisa ditambahkan pembayaran lagi.');
                return;
            }

            const jumlahBayar = Number(formData.jumlahBayar || 0);
            const sisaTagihan = Number(selectedItem.sisa_tagihan || 0);

            // 2. Jumlah bayar harus lebih dari 0
            if (jumlahBayar <= 0) {
                setErrors({ JUMLAH_BAYAR: ['Jumlah bayar harus lebih dari 0.'] });
                return;
            }

            // 3. Jumlah bayar tidak boleh melebihi sisa tagihan
            if (jumlahBayar > sisaTagihan) {
                setErrors({ JUMLAH_BAYAR: [`Pembayaran melebihi sisa tagihan. Sisa saat ini ${formatRupiah(sisaTagihan)}.`] });
                return;
            }

            // 4. Metode pembayaran wajib dipilih
            if (!formData.idMetodePembayaran) {
                setErrors({ ID_METODE_PEMBAYARAN: ['Metode pembayaran wajib dipilih.'] });
                return;
            }

            // 5. File bukti bayar wajib diunggah
            if (!formData.fileBukti) {
                setErrors({ LINK_BUKTI_BAYAR: ['File bukti bayar wajib diunggah.'] });
                return;
            }

            const result = await alert.confirm({
            title: 'Konfirmasi Pembayaran',
            message: 'Apakah Anda yakin ingin melakukan pembayaran ini?',
            confirmText: 'Ya, Lanjutkan'
        });
            if (!result) return;

            // Gunakan FormData untuk upload file
            const payload = new FormData();
            payload.append('JUMLAH_BAYAR', formData.jumlahBayar);
            payload.append('TGL_BAYAR', formData.tglBayar);
            payload.append('ID_METODE_PEMBAYARAN', formData.idMetodePembayaran);
            payload.append('LINK_BUKTI_BAYAR', formData.fileBukti);

            await bayarTagihan(selectedItem.id_tagihan_siswa, payload);

            if (activeTab === 'tagihan') {
                await loadData(page);
            } else {
                await loadRiwayatData(riwayatPage);
            }
            setShowForm(false);

            // Differentiate success message: cicilan vs lunas
            const sisaSetelahBayar = sisaTagihan - jumlahBayar;
            if (sisaSetelahBayar > 0) {
                alert.success(`Pembayaran berhasil disimpan sebagai cicilan. Sisa tagihan sekarang ${formatRupiah(sisaSetelahBayar)}.`);
            } else {
                alert.success('Pembayaran berhasil disimpan dan tagihan sudah lunas.');
            }
        } catch (err) {
            const res = err.response?.data;
            if (res?.errors) {
                setErrors(res.errors);
            } else {
                setErrors({ general: res?.message || 'Terjadi kesalahan saat memproses pembayaran' });
                alert.error(res?.message || 'Gagal memproses pembayaran');
            }
        }
    };

    const handleTabChange = (tab) => {
        setActiveTab(tab);
        if (tab === 'tagihan') setPage(1);
        if (tab === 'riwayat') setRiwayatPage(1);
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        ...(isSiswa ? [] : [{
            key: 'namaSiswa',
            label: 'Nama Siswa',
            sortable: true,
            sortValue: (row) => row.siswa?.nama_siswa_tetap,
            render: (_, row) => `${row.siswa?.nama_siswa_tetap || '-'} (${row.siswa?.nisn_siswa || '-'})`,
        }]),
        {
            key: 'jenisPembayaran',
            label: 'Jenis Tagihan',
            sortable: true,
            sortValue: (row) => row.jenis_tagihan?.deskripsi_jenis_tagihan,
            render: (_, row) => row.jenis_tagihan?.deskripsi_jenis_tagihan || '-',
        },
        {
            key: 'periode',
            label: 'Periode',
            sortable: true,
            render: (_, row) => {
                if (!row.bulan_tagihan_siswa && !row.tahun_tagihan_siswa) return '-';
                if (!row.bulan_tagihan_siswa) return `Tahun ${row.tahun_tagihan_siswa}`;
                return `${bulanMap[row.bulan_tagihan_siswa] || row.bulan_tagihan_siswa} ${row.tahun_tagihan_siswa || ''}`;
            },
        },
        {
            key: 'jumlahTagihan',
            label: 'Total Tagihan',
            sortable: true,
            sortValue: (row) => row.jumlah_tagihan_siswa,
            render: (_, row) => formatRupiah(row.jumlah_tagihan_siswa),
        },
        {
            key: 'totalDibayar',
            label: 'Dibayar',
            render: (_, row) => formatRupiah(row.total_dibayar),
        },
        {
            key: 'sisaTagihan',
            label: 'Sisa Tagihan',
            render: (_, row) => formatRupiah(row.sisa_tagihan),
        },
        {
            key: 'status',
            label: 'Status',
            sortable: true,
            sortValue: (row) => row.status_tagihan_siswa,
            render: (_, row) => {
                const status = row.status_tagihan_siswa?.toUpperCase() || '-';
                return <Badge variant={getStatusVariant(status)}>{status}</Badge>;
            },
        },
    ];

    if (canPay) {
        columns.push({
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => (
                <ActionGroup>
                    {!row.sudah_lunas && (
                        <ButtonPay onClick={() => handleOpenForm(row)} />
                    )}
                    {row.sudah_lunas && (
                        <BadgePaid />
                    )}
                </ActionGroup>
            ),
        });
    }

    const historyColumns = [
        ...(isSiswa ? [] : [{
            key: 'namaSiswa',
            label: 'Nama Siswa',
            sortable: true,
            sortValue: (row) => row.siswa?.nama_siswa_tetap,
            render: (_, row) => `${row.siswa?.nama_siswa_tetap || '-'} (${row.siswa?.nisn_siswa || '-'})`,
        }]),
        {
            key: 'tglBayar',
            label: 'Tanggal Bayar',
            sortable: true,
            render: (_, row) => row.tgl_bayar ? row.tgl_bayar.split('T')[0] : '-',
        },
        {
            key: 'metodePembayaran',
            label: 'Metode Pembayaran',
            sortable: true,
            render: (_, row) => row.metode_pembayaran?.deskripsi_metode_pembayaran || '-',
        },
        {
            key: 'periode',
            label: 'Periode Tagihan',
            sortable: true,
            render: (_, row) => {
                const tg = row.tagihan;
                if (!tg) return '-';
                if (!tg.bulan_tagihan_siswa && !tg.tahun_tagihan_siswa) return '-';
                if (!tg.bulan_tagihan_siswa) return `Tahun ${tg.tahun_tagihan_siswa}`;
                return `${bulanMap[tg.bulan_tagihan_siswa] || tg.bulan_tagihan_siswa} ${tg.tahun_tagihan_siswa || ''}`;
            },
        },
        {
            key: 'jumlahBayar',
            label: 'Nominal Bayar',
            sortable: true,
            render: (_, row) => formatRupiah(row.jumlah_bayar),
        },
        {
            key: 'statusValidasi',
            label: 'Status Validasi',
            sortable: true,
            render: (_, row) => {
                if (row.nip_validator_pembayaran) {
                    return <Badge variant="success">Divalidasi ({row.validator?.nama_karyawan})</Badge>;
                }
                return <Badge variant="warning">Menunggu Validasi</Badge>;
            },
        },
        {
            key: 'bukti',
            label: 'Bukti',
            render: (_, row) => {
                if (!row.url_bukti_bayar) return '-';

                const isPdf = row.url_bukti_bayar.toLowerCase().endsWith('.pdf');

                return (
                    <ActionGroup>
                        <ButtonView
                            onClick={() => {
                                if (isPdf) {
                                    window.open(row.url_bukti_bayar, '_blank');
                                } else {
                                    setPreviewUrl(row.url_bukti_bayar);
                                    setShowPreview(true);
                                }
                            }}
                            title={isPdf ? "Buka PDF" : "Lihat Gambar"}
                        />
                    </ActionGroup>
                );
            },
        },
    ];

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <TabNav
                    tabs={[
                        { key: 'tagihan', label: 'Daftar Tagihan' },
                        { key: 'riwayat', label: 'Riwayat Pembayaran', visible: canViewHistory },
                    ]}
                    activeTab={activeTab}
                    onTabChange={handleTabChange}
                />

                {activeTab === 'tagihan' ? (
                    <DataTable
                        title={isSiswa ? "Daftar Tagihan Anda" : "Daftar Semua Tagihan Siswa"}
                        columns={columns}
                        data={data}
                        meta={meta}
                        sort={sort}
                        onPageChange={setPage}
                    onPageSizeChange={(newLimit) => { setLimit(newLimit); setPage(1); }}
                        onSort={(key, dir) => {
                            setSort({ key, dir });
                            setPage(1);
                        }}
                        loading={loading}
                        emptyText="Tidak ada data tagihan."
                        searchActions={
                            <SearchInput
                                value={search}
                                onChange={(val) => {
                                    setSearch(val);
                                    setPage(1);
                                }}
                                placeholder={isSiswa ? "Cari Pembayaran..." : "Cari Siswa/Tagihan..."}
                            />
                        }
                        headerActions={
                            <>
                                <FilterSelect
                                    value={filterStatus}
                                    onChange={(val) => {
                                        setFilterStatus(val);
                                        setPage(1);
                                    }}
                                    placeholder="Semua Status"
                                    options={[
                                        { value: 'LUNAS', label: 'Lunas' },
                                        { value: 'DICICIL', label: 'Dicicil' },
                                        { value: 'BELUM LUNAS', label: 'Belum Lunas' },
                                    ]}
                                />
                            </>
                        }
                    />
                ) : (
                    <DataTable
                        title="Riwayat Pembayaran"
                        columns={historyColumns}
                        data={riwayatData}
                        meta={riwayatMeta}
                        sort={riwayatSort}
                        onPageChange={setRiwayatPage}
                        onPageSizeChange={(newLimit) => { setLimit(newLimit); setRiwayatPage(1); }}
                        onSort={(key, dir) => {
                            setRiwayatSort({ key, dir });
                            setRiwayatPage(1);
                        }}
                        loading={loadingRiwayat}
                        emptyText="Belum ada riwayat pembayaran."
                        searchActions={
                            <SearchInput
                                value={riwayatSearch}
                                onChange={(val) => {
                                    setRiwayatSearch(val);
                                    setRiwayatPage(1);
                                }}
                                placeholder={isSiswa ? "Cari Pembayaran..." : "Cari Siswa/Tagihan..."}
                            />
                        }
                    />
                )}
            </PageContainer>

            {/* Form Modal Pembayaran */}
            <FormModal
                show={showForm}
                onClose={() => setShowForm(false)}
                onSubmit={handleSave}
                title="Pembayaran Tagihan"
                submitLabel="Submit Pembayaran"
            >
                {selectedItem && (
                    <InfoPanel
                        variant="info"
                        items={[
                            { label: 'Tagihan', value: selectedItem.jenis_tagihan?.deskripsi_jenis_tagihan },
                            { label: 'Sisa Tagihan', value: formatRupiah(selectedItem.sisa_tagihan), bold: true },
                        ]}
                    />
                )}

                <div className="mb-3">
                    <label className="form-label">Metode Pembayaran <span className="text-danger">*</span></label>
                    <select
                        className={`form-select ${errors.ID_METODE_PEMBAYARAN ? 'is-invalid' : ''}`}
                        value={formData.idMetodePembayaran}
                        onChange={(e) => setFormData({ ...formData, idMetodePembayaran: e.target.value })}
                    >
                        <option value="">-- Pilih Metode Pembayaran --</option>
                        {metodePembayaranList.map((item) => (
                            <option key={item.ID_METODE_PEMBAYARAN} value={item.ID_METODE_PEMBAYARAN}>
                                {item.DESKRIPSI_METODE_PEMBAYARAN}
                            </option>
                        ))}
                    </select>
                    {errors.ID_METODE_PEMBAYARAN && (
                        <div className="invalid-feedback">
                            {Array.isArray(errors.ID_METODE_PEMBAYARAN) ? errors.ID_METODE_PEMBAYARAN[0] : errors.ID_METODE_PEMBAYARAN}
                        </div>
                    )}
                </div>

                <FormInput
                    label="Tanggal Bayar"
                    type="date"
                    value={formData.tglBayar}
                    onChange={(e) => setFormData({ ...formData, tglBayar: e.target.value })}
                    error={errors.TGL_BAYAR}
                />

                <FormInput
                    label="Jumlah Bayar"
                    type="number"
                    min="1"
                    step="any"
                    prefix="Rp"
                    value={formData.jumlahBayar}
                    onChange={(e) => setFormData({ ...formData, jumlahBayar: e.target.value })}
                    placeholder="Contoh: 150000"
                    error={errors.JUMLAH_BAYAR}
                />

                <FormFileInput
                    label="Bukti Pembayaran"
                    id="fileBukti"
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleFileChange}
                    helperText="Format: JPG, PNG, PDF. Maks: 5MB"
                    error={errors.LINK_BUKTI_BAYAR}
                />

                <FormAlert message={errors.general} />
            </FormModal>

            {/* Modal Preview Gambar */}
            <ImagePreviewModal
                show={showPreview}
                onClose={() => setShowPreview(false)}
                url={previewUrl}
            />
        </>
    );
};

export default HalamanTagihanSiswa;
