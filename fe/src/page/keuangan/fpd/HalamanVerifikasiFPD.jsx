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
import { fetchFpd, verifikasiFpd, getFpdById } from '../../../api/keuangan/fpd.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

/**
 * Memeriksa apakah user memiliki jabatan yang dibutuhkan untuk memverifikasi status FPD saat ini.
 * Waka (id: 2) -> memverifikasi "Diajukan"
 * Bendahara (id: 3) -> memverifikasi "Di Acc Waka"
 * Kepala Sekolah (id: 1) -> memverifikasi "Di Acc Bendahara"
 */
const canVerifyRow = (status, activeRole) => {
    if (!activeRole || !activeRole.deskripsi_jabatan) return false;

    const roleName = activeRole.deskripsi_jabatan.toLowerCase();

    if (status === 'Diajukan') {
        return roleName.includes('waka') || roleName.includes('wakil kepala'); // Waka
    }
    if (status === 'Di Acc Waka') {
        return roleName.includes('bendahara'); // Bendahara
    }
    if (status === 'Di Acc Bendahara') {
        return roleName.includes('kepala sekolah') || roleName.includes('kepsek'); // Kepala Sekolah
    }

    return false;
};

const HalamanVerifikasiFPD = () => {
    const alert = useAlert();
    const { user, activeRole } = useAuth();
    
    // Ambil semua menu dari activeRole dan user
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.NAMA_MENU || m.nama_menu) : [];
    const activeRoleMenus = Array.isArray(activeRole?.menus) ? activeRole.menus.map(m => m.NAMA_MENU || m.nama_menu) : [];
    const hasVerifyMenu = userMenus.includes('fpd_verify') || activeRoleMenus.includes('fpd_verify');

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
    } = useServerTable({
        initialSort: {
            key: 'status',
            dir: 'asc',
        },
    });

    // ================= LOAD DATA =================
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
            alert.error('Gagal memuat data FPD.');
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
            title: 'Verifikasi FPD?',
            message: `Apakah Anda yakin ingin memverifikasi FPD "${row.NAMA_PROGRAM_KERJA || ''}"?`,
            confirmText: 'Ya, Lanjutkan'
        });
        if (!result) return;

        try {
            await verifikasiFpd(row.ID_FPD);

            // Refresh both table and detail modal if open
            await loadData(page);
            if (detailData && detailData.ID_FPD === row.ID_FPD) {
                const res = await getFpdById(row.ID_FPD);
                setDetailData(res.data || res);
            }

            alert.success('FPD berhasil diverifikasi.');
        } catch (err) {
            console.error('Verifikasi error:', err);
            const res = err.response?.data;
            alert.error(res?.message || 'Gagal memverifikasi FPD.');
        }
    };

    // ================= DETAIL =================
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
            'Dicairkan': 'dark',
        };
        return map[status] || 'secondary';
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'program_kerja',
            label: 'Program Kerja',
            render: (_, row) => row.NAMA_PROGRAM_KERJA || '-',
        },
        {
            key: 'kegiatan',
            label: 'Kegiatan',
            render: (_, row) => row.NAMA_KEGIATAN || '-',
        },
        {
            key: 'coa',
            label: 'COA',
            render: (_, row) => `${row.KODE_COA || ''} - ${row.DESKRIPSI_COA || '-'}`,
        },
        {
            key: 'tgl_fpd',
            label: 'Tanggal FPD',
            render: (_, row) => formatDate(row.TGL_FPD),
        },
        {
            key: 'nominal_fpd',
            label: 'Nominal FPD',
            render: (_, row) => formatRupiah(row.NOMINAL_FPD),
        },
        {
            key: 'nominal_sisa',
            label: 'Sisa Pagu',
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
                // User bisa memverifikasi jika role yang SEDANG AKTIF saat ini sesuai
                // dengan tahapan FPD ini, dan memiliki hak akses menu fpd_verify
                const allowVerify = canVerifyRow(row.STATUS, activeRole) && hasVerifyMenu;

                return (
                    <ActionGroup>
                        <ButtonView
                            onClick={() => handleShowDetail(row)}
                            title="Lihat Detail"
                        />
                        {allowVerify && (
                            <button
                                className="btn btn-sm btn-success"
                                title="Verifikasi FPD"
                                data-tooltip="Verifikasi FPD"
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

    // ================= DETAIL MODAL COLUMNS =================
    const detailColumns = [
        {
            key: 'no',
            label: '#',
            render: (_, row, idx) => idx + 1,
        },
        {
            key: 'nama_rka',
            label: 'Nama RKA',
            render: (_, row) => row.NAMA_RKA || '-',
        },
        {
            key: 'qty',
            label: 'Qty',
            render: (_, row) => row.QTY,
        },
        {
            key: 'volume',
            label: 'Volume',
            render: (_, row) => row.VOLUME,
        },
        {
            key: 'harga_satuan',
            label: 'Harga Satuan',
            render: (_, row) => formatRupiah(row.HARGA_SATUAN),
        },
        {
            key: 'satuan',
            label: 'Satuan',
            render: (_, row) => row.SATUAN || '-',
        },
        {
            key: 'total',
            label: 'Total',
            render: (_, row) => formatRupiah(row.TOTAL || (row.QTY * row.VOLUME * row.HARGA_SATUAN)),
        },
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

    const detailCanVerify = detailData ? (canVerifyRow(detailData.STATUS, activeRole) && hasVerifyMenu) : false;

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <StatusLegend
                    title="Keterangan Status FPD"
                    items={[
                        { label: 'Draft', variant: getStatusVariant('Draft'), description: 'FPD baru dibuat, belum ada detail item.' },
                        { label: 'Diajukan', variant: getStatusVariant('Diajukan'), description: 'FPD sudah memiliki detail, menunggu verifikasi Waka.' },
                        { label: 'Di Acc Waka', variant: getStatusVariant('Di Acc Waka'), description: 'Telah disetujui oleh Waka, menunggu Bendahara.' },
                        { label: 'Di Acc Bendahara', variant: getStatusVariant('Di Acc Bendahara'), description: 'Telah disetujui oleh Bendahara, menunggu Kepsek.' },
                        { label: 'Disetujui', variant: getStatusVariant('Disetujui'), description: 'Telah disetujui oleh Kepala Sekolah.' },
                        { label: 'Dicairkan', variant: getStatusVariant('Dicairkan'), description: 'Dana sudah dicairkan / terkunci.' },
                    ]}
                />

                <DataTable
                    title="Data FPD - Verifikasi"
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
                                    { value: 'Dicairkan', label: 'Dicairkan' },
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
                title="Detail FPD"
                size="xl"
                footer={
                    <div className="d-flex justify-content-between w-100">
                        <div>
                            {detailCanVerify && (
                                <button
                                    className="btn btn-success"
                                    onClick={() => handleVerifikasi(detailData)}
                                    disabled={loading}
                                    title="Verifikasi FPD"
                                    data-tooltip="Verifikasi FPD"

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
                                    label: 'NIP Validator',
                                    value: detailData.NIP_VALIDATOR_FPD
                                        ? `${detailData.NIP_VALIDATOR_FPD}${detailData.JABATAN_VALIDATOR ? ` (${detailData.JABATAN_VALIDATOR})` : ''}`
                                        : '-',
                                },
                                { label: 'Nama Validator', value: detailData.NAMA_VALIDATOR || '-' },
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

export default HalamanVerifikasiFPD;
