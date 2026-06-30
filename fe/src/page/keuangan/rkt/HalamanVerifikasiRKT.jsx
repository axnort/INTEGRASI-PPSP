import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import DataTable from '../../../components/ui/DataTable';
import Modal from '../../../components/ui/Modal';
import PageContainer from '../../../components/ui/PageContainer';
import SearchInput from '../../../components/ui/SearchInput';
import FilterSelect from '../../../components/ui/FilterSelect';
import StatusLegend from '../../../components/ui/StatusLegend';
import InfoPanel from '../../../components/ui/InfoPanel';
import Badge from '../../../components/ui/Badge';
import { ButtonView, ActionGroup } from '../../../components/ui/Buttons';
import { fetchRkt, verifikasiRkt, getRktById } from '../../../api/keuangan/rkt.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

/**
 * RKT verification is done by Kepala Sekolah only.
 * The backend checks jabatan_id === 1 (Kepala Sekolah).
 *
 * Allowed statuses for verification:
 *   - Diajukan
 *   - Di Acc Waka
 *   - Di Acc Bendahara
 */
const canVerifyRow = (status, role) => {
    if (!role) return false;
    const r = role.toLowerCase();
    const isKepsek = r.includes('kepala sekolah') || r.includes('kepsek');
    if (!isKepsek) return false;

    const verifiableStatuses = ['Diajukan', 'Di Acc Waka', 'Di Acc Bendahara'];
    return verifiableStatuses.includes(status);
};

const HalamanVerifikasiRKT = () => {
    const alert = useAlert();
    const { role } = useAuth();

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('');
    const [detailData, setDetailData] = useState(null);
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

    useEffect(() => {
        loadData(page);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [page, sort, statusFilter, debouncedSearch, limit]);

    // ================= VERIFIKASI =================
    const handleVerifikasi = async (row) => {
        const result = await alert.confirm({
            title: 'Verifikasi RKT?',
            message: `Apakah Anda yakin ingin memverifikasi RKT "${row.PROGRAM_KERJA || ''}"?`,
            confirmText: 'Ya, Lanjutkan'
        });
        if (!result) return;

        try {
            await verifikasiRkt(row.ID_PROGRAM_KERJA);

            // Refresh table and detail modal if open
            await loadData(page);
            if (detailData && detailData.ID_PROGRAM_KERJA === row.ID_PROGRAM_KERJA) {
                const res = await getRktById(row.ID_PROGRAM_KERJA);
                setDetailData(res.data || res);
            }

            alert.success('RKT berhasil diverifikasi.');
        } catch (err) {
            console.error('Verifikasi error:', err);
            const res = err.response?.data;
            alert.error(res?.message || 'Gagal memverifikasi RKT.');
        }
    };

    // ================= DETAIL =================
    const handleShowDetail = async (row) => {
        try {
            const res = await getRktById(row.ID_PROGRAM_KERJA);
            setDetailData(res.data || res);
            openDetail();
        } catch (err) {
            console.error('Detail error:', err);
            alert.error('Gagal memuat detail RKT.');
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
            'Terkunci': 'dark',
        };
        return map[status] || 'secondary';
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'program_kerja',
            label: 'Program Kerja',
            render: (_, row) => row.PROGRAM_KERJA || '-',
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
            key: 'validator',
            label: 'Validator',
            render: (_, row) => {
                // Show VERIFIED_RKT_BY (Kepala Sekolah verifier) if available
                const v = row.VERIFIED_RKT_BY;
                if (!v) return <span className="text-muted">-</span>;
                return (
                    <div>
                        <div>{v.NAMA || v.NIP}</div>
                        {v.JABATAN && (
                            <small className="text-muted">{v.JABATAN}</small>
                        )}
                    </div>
                );
            },
        },
        {
            key: 'status',
            label: 'Status',
            sortable: true,
            sortValue: (row) => row.STATUS || '',
            render: (_, row) => (
                <Badge variant={getStatusVariant(row.STATUS)}>
                    {row.STATUS || '-'}
                </Badge>
            ),
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => {
                const allowVerify = canVerifyRow(row.STATUS, role);

                return (
                    <ActionGroup>
                        <ButtonView
                            onClick={() => handleShowDetail(row)}
                            title="Lihat Detail"
                        />
                        {allowVerify && (
                            <button
                                className="btn btn-sm btn-success"
                                title="Verifikasi RKT"
                                data-tooltip="Verifikasi RKT"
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

    // Determine whether the Verifikasi button should be shown in the detail modal
    const detailCanVerify = detailData ? canVerifyRow(detailData.STATUS, role) : false;

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <StatusLegend
                    title="Keterangan Status RKT"
                    items={[
                        { label: 'Draft', variant: getStatusVariant('Draft'), description: 'RKT baru dibuat, belum diajukan.' },
                        { label: 'Diajukan', variant: getStatusVariant('Diajukan'), description: 'Menunggu verifikasi Kepala Sekolah.' },
                        { label: 'Di Acc Waka', variant: getStatusVariant('Di Acc Waka'), description: 'Telah disetujui oleh Waka via FPD.' },
                        { label: 'Di Acc Bendahara', variant: getStatusVariant('Di Acc Bendahara'), description: 'Telah disetujui oleh Bendahara via FPD.' },
                        { label: 'Disetujui', variant: getStatusVariant('Disetujui'), description: 'Telah disetujui oleh Kepala Sekolah.' },
                        { label: 'Terkunci', variant: getStatusVariant('Terkunci'), description: 'RKT sudah digunakan dalam transaksi, tidak bisa diubah.' },
                    ]}
                />

                <DataTable
                    title="Data RKT - Verifikasi"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data RKT."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari RKT..." />}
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
                                    { value: 'Diajukan', label: 'Diajukan' },
                                    { value: 'Di Acc Waka', label: 'Di Acc Waka' },
                                    { value: 'Di Acc Bendahara', label: 'Di Acc Bendahara' },
                                    { value: 'Disetujui', label: 'Disetujui' },
                                    { value: 'Terkunci', label: 'Terkunci' },
                                ]}
                            />
                            
                        </>
                    }
                />
            </PageContainer>

            {/* Detail Modal */}
            <Modal
                show={showDetail}
                onClose={() => { closeDetail(); setDetailData(null); }}
                title="Detail RKT"
                size="xl"
                footer={
                    <div className="d-flex justify-content-between w-100">
                        <div>
                            {detailCanVerify && (
                                <button
                                    className="btn btn-success"
                                    onClick={() => handleVerifikasi(detailData)}
                                    disabled={loading}
                                    title="Verifikasi RKT"
                                    data-tooltip="Verifikasi RKT"
                                >
                                    <i className="bi bi-check-lg me-1"></i>
                                </button>
                            )}
                        </div>
                        <button className="btn btn-secondary" onClick={() => { closeDetail(); setDetailData(null); }}>
                            Tutup
                        </button>
                    </div>
                }
            >
                {detailData && (
                    <>
                        <InfoPanel
                            variant="light"
                            items={[
                                { label: 'Program Kerja', value: detailData.PROGRAM_KERJA || '-' },
                                { label: 'Kegiatan', value: detailData.NAMA_KEGIATAN || '-' },
                                { label: 'SNP', value: detailData.SNP || '-' },
                                { label: 'COA', value: `${detailData.KODE_COA || ''} - ${detailData.NAMA_COA || '-'}` },
                            ]}
                        />
                        <InfoPanel
                            variant="info"
                            items={[
                                { label: 'Tahun Anggaran', value: detailData.TAHUN_ANGGARAN || '-' },
                                { label: 'Tahun Ajaran', value: detailData.TAHUN_AJARAN || '-' },
                                { label: 'Unit', value: detailData.NAMA_UNIT || '-' },
                                { label: 'Pagu RKT', value: formatRupiah(detailData.TOTAL_PROGKER), bold: true },
                            ]}
                        />
                        <InfoPanel
                            variant="secondary"
                            items={[
                                { label: 'Indikator', value: detailData.INDIKATOR || '-' },
                                { label: 'Sasaran', value: detailData.SASARAN || '-' },
                                { label: 'Keluaran', value: detailData.KELUARAN_PROGKER || '-' },
                            ]}
                        />
                        <InfoPanel
                            variant="light"
                            items={[
                                { label: 'Penanggung Jawab', value: detailData.NAMA_PENANGGUNG_JAWAB || '-' },
                                { label: 'Waktu Awal', value: formatDate(detailData.WAKTU_AWAL) },
                                { label: 'Waktu Akhir', value: formatDate(detailData.WAKTU_AKHIR) },
                                { label: 'Status', value: detailData.STATUS || '-' },
                            ]}
                        />
                        {detailData.VERIFIED_RKT_BY && (
                            <InfoPanel
                                variant="success"
                                items={[
                                    { label: 'Validator RKT', value: detailData.VERIFIED_RKT_BY.NAMA || '-' },
                                    { label: 'NIP Validator', value: detailData.VERIFIED_RKT_BY.NIP || '-' },
                                    { label: 'Jabatan', value: detailData.VERIFIED_RKT_BY.JABATAN || '-' },
                                ]}
                            />
                        )}
                        {detailData.VERIFIED_BY && (
                            <InfoPanel
                                variant="warning"
                                items={[
                                    { label: 'Validator FPD', value: detailData.VERIFIED_BY.NAMA || '-' },
                                    { label: 'NIP Validator FPD', value: detailData.VERIFIED_BY.NIP || '-' },
                                    { label: 'Jabatan', value: detailData.VERIFIED_BY.JABATAN || '-' },
                                ]}
                            />
                        )}
                    </>
                )}
            </Modal>
        </>
    );
};

export default HalamanVerifikasiRKT;
