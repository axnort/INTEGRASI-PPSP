import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FilterSelect from '../../../components/ui/FilterSelect';
import Badge from '../../../components/ui/Badge';
import { ActionGroup, ButtonView } from '../../../components/ui/Buttons';
import ImagePreviewModal from '../../../components/ui/ImagePreviewModal';

import { fetchRiwayatPembayaran, verifikasiPembayaran } from '../../../api/keuangan/tagihanSiswa.api';
import { useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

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

const HalamanVerifikasiPemSiswa = () => {
    const alert = useAlert();
    const { role } = useAuth();
    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('');

    // State untuk Preview Gambar
    const [showPreview, setShowPreview] = useState(false);
    const [previewUrl, setPreviewUrl] = useState('');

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

    const loadData = async (currentPage = 1) => {
        try {
            setLoading(true);
            const params = buildParams({}, { page: currentPage });

            if (statusFilter) {
                params.status_validasi = statusFilter;
            }

            const res = await fetchRiwayatPembayaran(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data pembayaran siswa.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, statusFilter, debouncedSearch, limit]);

    const handleVerifikasi = async (row) => {
        const result = await alert.confirm({
            title: 'Verifikasi Pembayaran?',
            message: `Apakah Anda yakin ingin memverifikasi pembayaran dari "${row.siswa?.nama_siswa_tetap || '-'}" sebesar ${formatRupiah(row.jumlah_bayar)}?`,
            confirmText: 'Ya, Lanjutkan'
        });
        if (!result) return;

        try {
            await verifikasiPembayaran(row.id_pembayaran, { STATUS_TAGIHAN_SISWA: 'LUNAS' });

            await loadData(page);
            alert.success('Pembayaran berhasil diverifikasi.');
        } catch (err) {
            console.error('Verifikasi error:', err);
            const res = err.response?.data;
            alert.error(res?.message || 'Gagal memverifikasi pembayaran.');
        }
    };

    const columns = [
        {
            key: 'namaSiswa',
            label: 'Nama Siswa',
            sortable: true,
            sortValue: (row) => row.siswa?.nama_siswa_tetap,
            render: (_, row) => `${row.siswa?.nama_siswa_tetap || '-'} (${row.siswa?.nisn_siswa || '-'})`,
        },
        {
            key: 'tglBayar',
            label: 'Tanggal Bayar',
            sortable: true,
            render: (_, row) => row.tgl_bayar ? row.tgl_bayar.split('T')[0] : '-',
        },
        {
            key: 'jenisPembayaran',
            label: 'Metode Pembayaran',
            sortable: true,
            render: (_, row) => row.metode_pembayaran?.deskripsi_metode_pembayaran || '-',
        },
        {
            key: 'periode',
            label: 'Periode Tagihan',
            sortable: false,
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
            key: 'bukti',
            label: 'Bukti',
            render: (_, row) => {
                if (!row.url_bukti_bayar) return '-';
                const isPdf = row.url_bukti_bayar.toLowerCase().endsWith('.pdf');

                return (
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
                );
            },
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
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => {
                const isVerified = !!row.nip_validator_pembayaran;

                return (
                    <ActionGroup>
                        {!isVerified && (
                            <button
                                className="btn btn-sm btn-success"
                                title="Verifikasi Pembayaran"
                                data-tooltip="Verifikasi Pembayaran"
                                onClick={() => handleVerifikasi(row)}
                                disabled={loading}
                            >
                                <i className="bi bi-check-lg me-1"></i>
                            </button>
                        )}
                    </ActionGroup>
                );
            },
        },
    ];

    return (
        <>
            
            <PageContainer>
                <DataTable
                    title="Data Pembayaran Siswa - Verifikasi"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data pembayaran."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari Siswa/Pembayaran..." />}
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
                                    { value: 'MENUNGGU', label: 'Menunggu Validasi' },
                                    { value: 'DIVALIDASI', label: 'Divalidasi' },
                                ]}
                            />
                            
                        </>
                    }
                />
            </PageContainer>

            <ImagePreviewModal
                show={showPreview}
                onClose={() => setShowPreview(false)}
                url={previewUrl}
            />
        </>
    );
};

export default HalamanVerifikasiPemSiswa;
