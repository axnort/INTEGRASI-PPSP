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
import { fetchEvaluasiRkt, getEvaluasiRktById, verifikasiEvaluasiRkt } from '../../../api/keuangan/evaluasiRkt.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

/**
 * Evaluasi RKT Verification page.
 * Similar pattern to HalamanVerifikasiRKT and HalamanVerifikasiFPD.
 *
 * The backend verifikasi endpoint sets NIP_VALIDATOR_PM on the TrPm record.
 * Only authorized users (based on check.menu:Memverifikasi Eval RKT) can verify.
 */
const canVerifyRow = (row) => {
    // Uses backend-computed field that checks all prerequisites:
    // not yet verified, deskripsi filled, ref PM selected,
    // program kerja has RKA, validated FPD, and FPD approved by Kepala Sekolah
    return !!row.CAN_VERIFY;
};

const HalamanVerifikasiEvaluasiRKT = () => {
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
            const res = await fetchEvaluasiRkt(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data Evaluasi RKT.');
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
            title: 'Verifikasi Evaluasi RKT?',
            message: `Apakah Anda yakin ingin memverifikasi evaluasi ini?`,
            confirmText: 'Ya, Lanjutkan'
        });
        if (!result) return;

        try {
            await verifikasiEvaluasiRkt(row.ID_PM);

            // Refresh table and detail modal if open
            await loadData(page);
            if (detailData && detailData.ID_PM === row.ID_PM) {
                const res = await getEvaluasiRktById(row.ID_PM);
                setDetailData(res.data || res);
            }

            alert.success('Evaluasi RKT berhasil diverifikasi.');
        } catch (err) {
            console.error('Verifikasi error:', err);
            const res = err.response?.data;
            alert.error(res?.message || 'Gagal memverifikasi Evaluasi RKT.');
        }
    };

    // ================= DETAIL =================
    const handleShowDetail = async (row) => {
        try {
            const res = await getEvaluasiRktById(row.ID_PM);
            setDetailData(res.data || res);
            openDetail();
        } catch (err) {
            console.error('Detail error:', err);
            alert.error('Gagal memuat detail Evaluasi RKT.');
        }
    };

    // ================= FORMAT =================
    const formatDate = (dateStr) => {
        if (!dateStr) return '-';
        const d = new Date(dateStr);
        return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' });
    };

    const getStatusVariant = (isVerified) => {
        return isVerified ? 'success' : 'warning';
    };

    const getStatusLabel = (row) => {
        if (row.IS_VERIFIED || row.NIP_VALIDATOR_PM) return 'Terverifikasi';
        return 'Belum Diverifikasi';
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'program_kerja',
            label: 'Program Kerja',
            render: (_, row) => row.PROGRAM_KERJA?.PROGRAM_KERJA || '-',
        },
        {
            key: 'standar_pm',
            label: 'Standar PM',
            render: (_, row) => {
                const refPm = row.ref_pm;
                if (!refPm) return '-';
                const parent = refPm.PARENT?.NAMA_PM;
                const child = refPm.NAMA_PM;
                return parent ? `${parent} > ${child}` : child || '-';
            },
        },
        {
            key: 'tanggal',
            label: 'Tanggal',
            render: (_, row) => formatDate(row.TGL_PM),
        },
        {
            key: 'deskripsi',
            label: 'Deskripsi',
            render: (_, row) => {
                const desc = row.DESKRIPSI_TR_PM || '-';
                return desc.length > 80 ? desc.substring(0, 80) + '...' : desc;
            },
        },
        {
            key: 'validator',
            label: 'Validator',
            render: (_, row) => {
                const v = row.VALIDATOR;
                if (!v) return <span className="text-muted">-</span>;
                return <span>{v.NAMA_KARYAWAN || v.NIP_KARYAWAN}</span>;
            },
        },
        {
            key: 'status',
            label: 'Status',
            render: (_, row) => (
                <Badge variant={getStatusVariant(row.IS_VERIFIED)}>
                    {getStatusLabel(row)}
                </Badge>
            ),
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => {
                const allowVerify = canVerifyRow(row);
                return (
                    <ActionGroup>
                        <ButtonView
                            onClick={() => handleShowDetail(row)}
                            title="Lihat Detail"
                        />
                        {allowVerify && (
                            <button
                                className="btn btn-sm btn-success"
                                title="Verifikasi Evaluasi RKT"
                                data-tooltip="Verifikasi Evaluasi RKT"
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

    // Detail modal verify button
    const detailCanVerify = detailData ? canVerifyRow(detailData) : false;

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <StatusLegend
                    title="Keterangan Status Evaluasi RKT"
                    items={[
                        { label: 'Belum Diverifikasi', variant: 'warning', description: 'Evaluasi RKT belum diverifikasi.' },
                        { label: 'Terverifikasi', variant: 'success', description: 'Evaluasi RKT sudah diverifikasi oleh validator.' },
                    ]}
                />

                <DataTable
                    title="Data Evaluasi RKT - Verifikasi"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data evaluasi RKT."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari evaluasi RKT..." />}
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
                title="Detail Evaluasi RKT"
                size="xl"
                footer={
                    <div className="d-flex justify-content-between w-100">
                        <div>
                            {detailCanVerify && (
                                <button
                                    className="btn btn-success"
                                    onClick={() => handleVerifikasi(detailData)}
                                    disabled={loading}
                                    title="Verifikasi Evaluasi RKT"
                                    data-tooltip="Verifikasi Evaluasi RKT"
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
                        {/* Program Kerja Info */}
                        {detailData.PROGRAM_KERJA && (
                            <InfoPanel
                                variant="light"
                                items={[
                                    { label: 'Program Kerja', value: detailData.PROGRAM_KERJA.PROGRAM_KERJA || '-' },
                                    { label: 'Indikator', value: detailData.PROGRAM_KERJA.INDIKATOR || '-' },
                                    { label: 'Sasaran', value: detailData.PROGRAM_KERJA.SASARAN || '-' },
                                    { label: 'Keluaran', value: detailData.PROGRAM_KERJA.KELUARAN_PROGKER || '-' },
                                ]}
                            />
                        )}

                        {/* PM Reference Info */}
                        <InfoPanel
                            variant="info"
                            items={[
                                {
                                    label: 'Standar PM',
                                    value: (() => {
                                        const refPm = detailData.REF_PM;
                                        if (!refPm) return '-';
                                        const parent = refPm.PARENT?.NAMA_PM;
                                        const child = refPm.NAMA_PM;
                                        return parent ? `${parent} > ${child}` : child || '-';
                                    })(),
                                },
                                { label: 'Deskripsi PM', value: detailData.REF_PM?.DESKRIPSI_PM || '-' },
                            ]}
                        />

                        {/* Evaluasi Details */}
                        <InfoPanel
                            variant="secondary"
                            items={[
                                { label: 'Tanggal PM', value: formatDate(detailData.TGL_PM) },
                                { label: 'Deskripsi/Catatan', value: detailData.DESKRIPSI_TR_PM || '-' },
                            ]}
                        />

                        {/* Waktu Info */}
                        {detailData.PROGRAM_KERJA && (
                            <InfoPanel
                                variant="light"
                                items={[
                                    { label: 'Waktu Awal', value: formatDate(detailData.PROGRAM_KERJA.WAKTU_AWAL) },
                                    { label: 'Waktu Akhir', value: formatDate(detailData.PROGRAM_KERJA.WAKTU_AKHIR) },
                                ]}
                            />
                        )}

                        {/* Status & Validator */}
                        <InfoPanel
                            variant={detailData.IS_VERIFIED ? 'success' : 'warning'}
                            items={[
                                { label: 'Status Verifikasi', value: getStatusLabel(detailData), bold: true },
                                { label: 'Validator', value: detailData.VALIDATOR?.NAMA_KARYAWAN || '-' },
                                { label: 'NIP Validator', value: detailData.VALIDATOR?.NIP_KARYAWAN || '-' },
                            ]}
                        />
                    </>
                )}
            </Modal>
        </>
    );
};

export default HalamanVerifikasiEvaluasiRKT;
