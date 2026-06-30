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
import { PageRow, PageCol } from '../../../components/ui/PageLayout';

import { fetchRkt } from '../../../api/keuangan/rkt.api';
import { getRkaByProgramKerja, verifikasiRka } from '../../../api/keuangan/rka.api';
import { useDisclosure, useServerTable } from '../../../hooks';
import { useAlert } from '../../../hooks/useAlert';

/**
 * Tampilkan tombol verifikasi jika:
 * 1. User punya ability 'Memverifikasi RKA' (Kepala Sekolah)
 * 2. Status Program Kerja belum final (bukan 'Disetujui' atau 'Terkunci')
 * Validasi jabatan sesungguhnya dilakukan di backend.
 */
const canVerifyRow = (row, userMenus) => {
    if (!userMenus || !userMenus.includes('rka_verify')) return false;
    const verifiedStatuses = ['Disetujui', 'Terkunci'];
    return !verifiedStatuses.includes(row.STATUS);
};

const HalamanVerifikasiRKA = () => {
    const alert = useAlert();
    const { user } = useAuth();
    const userMenus = Array.isArray(user?.menus) ? user.menus.map(m => m.nama_menu) : [];
    const isSuperAdmin = Array.isArray(user?.jabatan) && user.jabatan.some(j => j.deskripsi_jabatan === "Super Admin");

    const [data, setData] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loading, setLoading] = useState(false);
    const [statusFilter, setStatusFilter] = useState('');
    const [detailData, setDetailData] = useState(null);   // { program_kerja, anggaran, rka[] }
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
            if (statusFilter) params.status = statusFilter;
            const res = await fetchRkt(params);
            setData(res.data || []);
            setMeta(res.meta || null);
        } catch (err) {
            console.error('Fetch error:', err);
            alert.error('Gagal memuat data RKA.');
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
        const programKerja = row.PROGRAM_KERJA || row.program_kerja?.PROGRAM_KERJA || '';
        const result = await alert.confirm({
            title: 'Verifikasi RKA?',
            message: `Apakah Anda yakin ingin memverifikasi RKA untuk program kerja "${programKerja}"?\n\nSistem akan memvalidasi: (1) RKA harus sudah diisi, (2) Total ≤ Pagu, (3) Sumber dana valid.`,
            confirmText: 'Ya, Verifikasi'
        });
        if (!result) return;

        const idProgramKerja = row.ID_PROGRAM_KERJA || row.program_kerja?.ID_PROGRAM_KERJA;

        try {
            await verifikasiRka(idProgramKerja);

            await loadData(page);
            // refresh detail jika sedang terbuka
            if (detailData && detailData.program_kerja?.ID_PROGRAM_KERJA === idProgramKerja) {
                const res = await getRkaByProgramKerja(idProgramKerja);
                setDetailData(res.data || null);
            }

            alert.success('RKA berhasil diverifikasi!');
        } catch (err) {
            console.error('Verifikasi error:', err);
            const msg = err.response?.data?.message || 'Gagal memverifikasi RKA.';
            alert.error(msg);
        }
    };

    // ================= DETAIL =================
    const handleShowDetail = async (row) => {
        try {
            const res = await getRkaByProgramKerja(row.ID_PROGRAM_KERJA);
            setDetailData(res.data || null);
            openDetail();
        } catch (err) {
            console.error('Detail error:', err);
            alert.error('Gagal memuat detail RKA.');
        }
    };

    // ================= FORMAT =================
    const formatRupiah = (num) => {
        if (!num && num !== 0) return '-';
        return new Intl.NumberFormat('id-ID', {
            style: 'currency', currency: 'IDR', minimumFractionDigits: 0,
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

    // Pengecekan constraint di sisi frontend (informatif, tidak menghalangi klik)
    const getConstraintWarnings = (row) => {
        const warnings = [];
        if (!row.TOTAL_PROGKER || row.TOTAL_PROGKER <= 0) warnings.push('Pagu RKT belum diisi');
        if (!row.STATUS || row.STATUS === 'Draft') warnings.push('RKA belum diajukan (masih Draft)');
        return warnings;
    };

    // ================= TABLE COLUMNS =================
    const columns = [
        {
            key: 'program_kerja',
            label: 'Program Kerja',
            render: (_, row) => (
                <div>
                    <div className="fw-semibold">{row.PROGRAM_KERJA || '-'}</div>
                    <small className="text-muted">{row.NAMA_KEGIATAN || ''}</small>
                </div>
            ),
        },
        {
            key: 'tahun_anggaran',
            label: 'Tahun Anggaran',
            render: (_, row) => row.TAHUN_ANGGARAN || '-',
        },
        {
            key: 'pagu',
            label: 'Pagu RKT',
            render: (_, row) => (
                <span className="fw-semibold text-primary">{formatRupiah(row.TOTAL_PROGKER)}</span>
            ),
        },
        {
            key: 'status',
            label: 'Status',
            sortable: true,
            render: (_, row) => (
                <Badge variant={getStatusVariant(row.STATUS)}>
                    {row.STATUS || '-'}
                </Badge>
            ),
        },
        {
            key: 'validator',
            label: 'Diverifikasi Oleh',
            render: (_, row) => {
                const v = row.VERIFIED_RKT_BY;
                if (!v) return <span className="text-muted fst-italic">Belum diverifikasi</span>;
                return (
                    <div>
                        <div>{v.NAMA || v.NIP}</div>
                        {v.JABATAN && <small className="text-muted">{v.JABATAN}</small>}
                    </div>
                );
            },
        },
        {
            key: 'actions',
            label: 'Aksi',
            render: (_, row) => {
                const allowVerify = canVerifyRow(row, userMenus);
                const warnings = getConstraintWarnings(row);

                return (
                    <ActionGroup>
                        <ButtonView onClick={() => handleShowDetail(row)} title="Lihat Detail RKA" />
                        {allowVerify && (
                            <button
                                className="btn btn-sm btn-success"
                                title={warnings.length ? warnings.join('; ') : 'Verifikasi RKA'}
                                data-tooltip={warnings.length ? warnings.join('; ') : 'Verifikasi RKA'}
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

    const detailCanVerify = detailData
        ? canVerifyRow({ ...detailData.program_kerja, STATUS: detailData.program_kerja?.STATUS }, userMenus)
        : false;

    const detailAnggaran = detailData?.anggaran;
    const sisaPagu = detailAnggaran ? detailAnggaran.SISA_PAGU : 0;
    const isTotalExceed = detailAnggaran && detailAnggaran.TOTAL_DIPAKAI > detailAnggaran.TOTAL_PAGU;

    // ================= RENDER =================
    return (
        <>
            
            <PageContainer>
                <StatusLegend
                    title="Keterangan Status & Constraint Verifikasi RKA"
                    items={[
                        { label: 'Draft', variant: 'secondary', description: 'Belum ada RKA / belum diajukan.' },
                        { label: 'Diajukan', variant: 'primary', description: 'RKA sudah diisi, menunggu verifikasi.' },
                        { label: 'Disetujui', variant: 'success', description: 'Telah diverifikasi oleh Kepala Sekolah.' },
                        { label: 'Terkunci', variant: 'dark', description: 'Sudah digunakan dalam transaksi.' },
                    ]}
                />

                <DataTable
                    title="Data Program Kerja - Verifikasi RKA"
                    columns={columns}
                    data={data}
                    meta={meta}
                    sort={sort}
                    onPageChange={setPage}
                    onPageSizeChange={setLimit}
                    onSort={handleSort}
                    loading={loading}
                    emptyText="Tidak ada data Program Kerja."
                    
                    searchActions={<SearchInput value={search} onChange={setSearch} placeholder="Cari program kerja..." />}
                    headerActions={
                        <>
                            <FilterSelect
                                value={statusFilter}
                                onChange={(val) => { setStatusFilter(val); setPage(1); }}
                                placeholder="Semua Status"
                                options={[
                                    { value: 'Draft', label: 'Draft' },
                                    { value: 'Diajukan', label: 'Diajukan' },
                                    { value: 'Disetujui', label: 'Disetujui' },
                                    { value: 'Terkunci', label: 'Terkunci' },
                                ]}
                            />
                            
                        </>
                    }
                />
            </PageContainer>

            {/* Detail & Verifikasi Modal */}
            <Modal
                show={showDetail}
                onClose={() => { closeDetail(); setDetailData(null); }}
                title="Detail RKA - Program Kerja"
                size="xl"
                footer={
                    <div className="d-flex justify-content-between w-100">
                        <div>
                            {detailCanVerify && !isTotalExceed && (
                                <button
                                    className="btn btn-success"
                                    onClick={() => handleVerifikasi(detailData?.program_kerja)}
                                    disabled={loading}
                                    title={'Verifikasi RKA'}
                                >
                                    <i className="bi bi-check-lg me-1"></i>
                                </button>
                            )}
                            {isTotalExceed && (
                                <span className="text-danger fw-semibold">
                                    <i className="bi bi-exclamation-triangle me-1"></i>
                                    Total RKA melebihi pagu — tidak dapat diverifikasi
                                </span>
                            )}
                        </div>
                        <button
                            className="btn btn-secondary"
                            onClick={() => { closeDetail(); setDetailData(null); }}
                        >
                            Tutup
                        </button>
                    </div>
                }
            >
                {detailData && (
                    <>
                        {/* Info Program Kerja */}
                        <InfoPanel
                            variant="light"
                            items={[
                                { label: 'Program Kerja', value: detailData.program_kerja?.PROGRAM_KERJA || '-' },
                                { label: 'Kegiatan', value: detailData.program_kerja?.NAMA_KEGIATAN || '-' },
                                { label: 'COA', value: `${detailData.program_kerja?.KODE_COA || ''} - ${detailData.program_kerja?.NAMA_COA || '-'}` },
                                { label: 'Tahun Anggaran', value: detailData.program_kerja?.TAHUN_ANGGARAN || '-' },
                            ]}
                        />

                        {/* Ringkasan Anggaran */}
                        {detailAnggaran && (
                            <InfoPanel
                                variant={isTotalExceed ? 'danger' : 'info'}
                                items={[
                                    { label: 'Pagu RKT', value: formatRupiah(detailAnggaran.TOTAL_PAGU), bold: true },
                                    { label: 'Total RKA (dipakai)', value: formatRupiah(detailAnggaran.TOTAL_DIPAKAI) },
                                    { label: 'Sisa Pagu', value: formatRupiah(sisaPagu), bold: true },
                                ]}
                            />
                        )}

                        {/* Peringatan melebihi pagu */}
                        {isTotalExceed && (
                            <div className="alert alert-danger mb-3">
                                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                                <strong>Constraint Gagal:</strong> Total RKA melebihi Pagu RKT sebesar{' '}
                                <strong>{formatRupiah(Math.abs(sisaPagu))}</strong>.
                                Sesuaikan nominal rincian sebelum verifikasi.
                            </div>
                        )}

                        {/* Tabel Rincian RKA */}
                        <h6 className="mt-3 mb-2 fw-bold">
                            <i className="bi bi-list-ul me-2"></i>
                            Rincian RKA ({detailData.rka?.length || 0} item)
                        </h6>
                        <div className="table-responsive">
                            <table className="table table-bordered table-hover table-sm align-middle mb-0">
                                <thead className="table-light">
                                    <tr>
                                        <th>#</th>
                                        <th>Sumber Dana</th>
                                        <th className="text-center">Qty</th>
                                        <th className="text-center">Volume</th>
                                        <th>Satuan</th>
                                        <th className="text-end">Harga Satuan</th>
                                        <th className="text-end">Nominal</th>
                                        <th className="text-center">Status Dana</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {detailData.rka && detailData.rka.length > 0 ? (
                                        detailData.rka.map((item, idx) => {
                                            const validDana = item.NAMA_SUMBER_DANA || item.DESKRIPSI_SUMBER_DANA;
                                            return (
                                                <tr key={item.ID_DT_PROGKER || idx}>
                                                    <td>{idx + 1}</td>
                                                    <td>
                                                        {validDana
                                                            ? <span className="text-success">{validDana}</span>
                                                            : <span className="text-danger fw-semibold"><i className="bi bi-exclamation-circle me-1"></i>Belum diisi</span>
                                                        }
                                                    </td>
                                                    <td className="text-center">{item.QTY ?? '-'}</td>
                                                    <td className="text-center">{item.VOLUME ?? '-'}</td>
                                                    <td>{item.SATUAN || '-'}</td>
                                                    <td className="text-end">{formatRupiah(item.HARGA_SATUAN)}</td>
                                                    <td className="text-end fw-semibold">{formatRupiah(item.NOMINAL)}</td>
                                                    <td className="text-center">
                                                        {validDana
                                                            ? <Badge variant="success">Valid</Badge>
                                                            : <Badge variant="danger">Tidak Valid</Badge>
                                                        }
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr>
                                            <td colSpan="8" className="text-center text-muted py-3">
                                                <i className="bi bi-inbox me-2"></i>
                                                Belum ada rincian RKA untuk program kerja ini.
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                                {detailData.rka?.length > 0 && (
                                    <tfoot>
                                        <tr className="table-secondary fw-bold">
                                            <td colSpan="6" className="text-end">Total</td>
                                            <td className="text-end">
                                                {formatRupiah(detailData.rka.reduce((s, i) => s + (i.NOMINAL || 0), 0))}
                                            </td>
                                            <td></td>
                                        </tr>
                                    </tfoot>
                                )}
                            </table>
                        </div>
                    </>
                )}
            </Modal>
        </>
    );
};

export default HalamanVerifikasiRKA;
