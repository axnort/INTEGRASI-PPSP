import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import { Download } from "lucide-react";
import { useAuth } from "../../../context/AuthContext.jsx";
import { useAlert } from "../../../hooks/useAlert.js";
import ActionMenu from "../../../components/ActionMenu.jsx";
import Badge from "../../../components/ui/Badge.jsx";
import Button from "../../../components/ui/Button.jsx";
import DataTable from "../../../components/ui/DataTable.jsx";
import FormSelect from "../../../components/ui/FormSelect.jsx";
import Modal from "../../../components/ui/Modal.jsx";
import SearchInput from "../../../components/ui/SearchInput.jsx";
import { useMenuAccess } from "../../../utils/hasMenuAccess.js";
import {
    fetchKoleksiLaporan,
    fetchDataById,
    fetchKoleksiLaporanPeriodeOptions,
    deleteKoleksiLaporan,
    fetchPKLProgramOptions,
    exportLaporanTerverifikasiPKL,
} from "../../../api/kurikulum/apiKoleksiLaporan.js";

const VERIFIED_REPORT_STATUS = "Laporan Terverifikasi";

const SORT_OPTIONS = [
    { value: "desc", label: "Nilai Tertinggi" },
    { value: "asc", label: "Nilai Terendah" },
];

const getPklSiswa = (row) => row?.pkl_siswa || row?.pklSiswa || row?.raw?.pkl_siswa || row?.raw?.pklSiswa || {};

const getProgramName = (pklSiswa) =>
    pklSiswa?.siswa?.program_keahlian?.NAMA_PROG_KEAHLIAN ||
    pklSiswa?.siswa?.programKeahlian?.NAMA_PROG_KEAHLIAN ||
    "-";

export default function RekapPKLSiswaPage() {
    const { user, loading } = useAuth();
    const alert = useAlert();
    const { hasMenuAccess } = useMenuAccess();

    const canView = hasMenuAccess("rekap_pkl_read");
    const canDelete = hasMenuAccess("rekap_pkl_delete");
    const canDownload = hasMenuAccess("nilai_pkl_export");

    const [items, setItems] = useState([]);
    const [meta, setMeta] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [isActionLoading, setIsActionLoading] = useState(false);

    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [appliedKeyword, setAppliedKeyword] = useState("");
    const [periodeFilter, setPeriodeFilter] = useState("");
    const [programFilter, setProgramFilter] = useState("");
    const [sortNilai, setSortNilai] = useState("");

    const [programOptions, setProgramOptions] = useState([]);
    const [periodeOptions, setPeriodeOptions] = useState([]);

    const [showDetail, setShowDetail] = useState(false);
    const [selectedRow, setSelectedRow] = useState(null);

    const loadData = useCallback(async (targetPage = 1, targetPerPage = 10, keyword = "", period = "", program = "", sort = "") => {
        if (!canView) return;
        setIsLoading(true);
        try {
            const params = {
                page: targetPage,
                per_page: targetPerPage,
                STATUS_PKL_SISWA: VERIFIED_REPORT_STATUS,
            };

            const cleanKeyword = keyword.trim();
            if (cleanKeyword) params.keyword = cleanKeyword;
            if (period) params.KODE_TA = period;
            if (program) params.ID_PROG_KEAHLIAN = program;
            if (sort) params.sort_nilai = sort;

            const res = await fetchKoleksiLaporan(params);

            const payload = res?.data ?? res;
            let list = [];
            let metaSource = null;
            if (Array.isArray(payload?.[0])) {
                list = payload[0];
                metaSource = payload[1] || null;
            } else if (Array.isArray(payload?.data)) {
                list = payload.data;
                metaSource = payload.meta || payload.pagination || null;
            } else if (Array.isArray(payload)) {
                list = payload;
            }

            setItems(list);
            setMeta(metaSource || res?.meta || res?.pagination || null);
        } catch (err) {
            alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil data rekap nilai PKL.");
            setItems([]);
            setMeta(null);
        } finally {
            setIsLoading(false);
        }
    }, [canView, alert]);

    const loadOptions = useCallback(async () => {
        if (!canView) return;
        try {
            const [progRes, periRes] = await Promise.all([
                fetchPKLProgramOptions(),
                fetchKoleksiLaporanPeriodeOptions(),
            ]);

            const programRows = Array.isArray(progRes?.data) ? progRes.data : (Array.isArray(progRes) ? progRes : []);
            const mappedPrograms = programRows.map((item) => ({
                value: String(item.ID_PROG_KEAHLIAN),
                label: item.NAMA_PROG_KEAHLIAN || `Program #${item.ID_PROG_KEAHLIAN}`,
            }));
            setProgramOptions(mappedPrograms);

            const periodeRows = Array.isArray(periRes?.data) ? periRes.data : (Array.isArray(periRes) ? periRes : []);
            const mappedPeriodes = periodeRows.map((item) => ({
                value: String(item.KODE_TA),
                label: item.TA || `Periode #${item.KODE_TA}`,
            }));
            setPeriodeOptions(mappedPeriodes);
        } catch (err) {
            console.error("Gagal memuat opsi filter", err);
        }
    }, [canView]);

    useEffect(() => {
        if (user && canView) {
            let cancelled = false;
            const run = async () => {
                if (cancelled) return;
                await Promise.all([
                    loadData(1, 10, "", "", "", ""),
                    loadOptions(),
                ]);
            };
            void run();
            return () => {
                cancelled = true;
            };
        }
    }, [canView, loadData, loadOptions, user]);

    const handleSearch = () => {
        setPage(1);
        setAppliedKeyword(filterInput);
        loadData(1, perPage, filterInput, periodeFilter, programFilter, sortNilai);
    };

    const handlePeriodeChange = (val) => {
        setPeriodeFilter(val);
        setPage(1);
        loadData(1, perPage, appliedKeyword, val, programFilter, sortNilai);
    };

    const handleProgramChange = (val) => {
        setProgramFilter(val);
        setPage(1);
        loadData(1, perPage, appliedKeyword, periodeFilter, val, sortNilai);
    };

    const handleSortNilaiChange = (val) => {
        setSortNilai(val);
        setPage(1);
        loadData(1, perPage, appliedKeyword, periodeFilter, programFilter, val);
    };

    const handlePageChange = (nextPage) => {
        setPage(nextPage);
        loadData(nextPage, perPage, appliedKeyword, periodeFilter, programFilter, sortNilai);
    };

    const handlePageSizeChange = (nextPerPage) => {
        setPerPage(nextPerPage);
        setPage(1);
        loadData(1, nextPerPage, appliedKeyword, periodeFilter, programFilter, sortNilai);
    };

    const openDetail = async (row) => {
        const rowId = row?.raw?.ID_MST_LAPORAN || row?.id;
        if (!rowId) return;

        setIsLoading(true);
        try {
            const response = await fetchDataById(rowId);
            setSelectedRow(response?.data || row?.raw || row);
            setShowDetail(true);
        } catch (err) {
            alert.error(err?.response?.data?.message || err?.message || "Gagal mengambil detail rekap nilai PKL.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (row) => {
        const rowId = row?.raw?.ID_MST_LAPORAN || row?.id;
        if (!rowId) return;

        const confirmed = await alert.confirm({
            title: "Hapus Rekap Nilai",
            message: `Apakah Anda yakin ingin menghapus data rekap nilai PKL siswa "${row?.namaSiswa || ""}"?`,
            confirmText: "Ya, hapus",
            confirmClassName: "btn-danger",
        });

        if (!confirmed) return;

        setIsActionLoading(true);
        try {
            await deleteKoleksiLaporan(rowId);
            alert.success("Data rekap nilai PKL berhasil dihapus.");
            loadData(page, perPage, appliedKeyword, periodeFilter, programFilter, sortNilai);
        } catch (err) {
            alert.error(err?.response?.data?.message || err?.message || "Gagal menghapus data rekap nilai PKL.");
        } finally {
            setIsActionLoading(false);
        }
    };

    const handleDownload = async () => {
        if (!canDownload) {
            alert.warning("Anda tidak memiliki akses untuk mengunduh rekap nilai PKL.");
            return;
        }

        if (items.length === 0) {
            alert.warning("Tidak ada rekap nilai PKL sesuai filter untuk diunduh.");
            return;
        }

        setIsActionLoading(true);
        try {
            const params = {};
            const cleanKeyword = appliedKeyword.trim();
            if (cleanKeyword) params.keyword = cleanKeyword;
            if (periodeFilter) params.KODE_TA = periodeFilter;
            if (programFilter) params.ID_PROG_KEAHLIAN = programFilter;
            if (sortNilai) params.sort_nilai = sortNilai;

            const response = await exportLaporanTerverifikasiPKL(params);

            const contentDisposition = response.headers?.["content-disposition"] || "";
            const filenameMatch = contentDisposition.match(/filename\*?=(?:UTF-8''|")?([^";]+)/i);
            const filename = filenameMatch?.[1]
                ? decodeURIComponent(filenameMatch[1].replace(/"/g, ""))
                : "rekap-nilai-pkl-siswa.xlsx";

            const blob = response.data;
            const url = URL.createObjectURL(blob);
            const link = document.createElement("a");
            link.href = url;
            link.download = filename;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            alert.success("Rekap nilai PKL berhasil diunduh.");
        } catch (err) {
            alert.error(err?.message || "Gagal mengunduh rekap nilai PKL.");
        } finally {
            setIsActionLoading(false);
        }
    };

    const tableRows = useMemo(() => {
        return items.map((row, index) => {
            const pklSiswa = getPklSiswa(row);
            return {
                no: ((meta?.current_page || page) - 1) * (meta?.per_page || perPage) + index + 1,
                id: row.ID_MST_LAPORAN || `${page}-${index}`,
                namaSiswa: pklSiswa?.siswa?.NAMA_SISWA_TETAP || "-",
                nisnSiswa: pklSiswa?.siswa?.NISN_SISWA || "-",
                tahunAjaran: pklSiswa?.tahun_ajaran?.TA || pklSiswa?.tahunAjaran?.TA || "-",
                programKeahlian: getProgramName(pklSiswa),
                namaMitra: pklSiswa?.mitra_pkl?.NAMA_MITRA_PKL || "-",
                namaPembimbing: pklSiswa?.karyawan?.NAMA_KARYAWAN || "-",
                nilaiPKL: pklSiswa?.NILAI_PKL ?? 0,
                linkLaporan: pklSiswa?.LINK_LAPORAN_PKL || "-",
                raw: row,
            };
        });
    }, [items, page, perPage, meta?.current_page, meta?.per_page]);

    const tableColumns = [
        {
            key: "no",
            label: "No",
            align: "center",
            sortable: false,
        },
        {
            key: "namaSiswa",
            label: "Nama Siswa",
            align: "left",
            sortable: true,
        },
        {
            key: "nisnSiswa",
            label: "NISN",
            align: "center",
            sortable: true,
        },
        {
            key: "tahunAjaran",
            label: "Periode",
            align: "center",
            sortable: true,
        },
        {
            key: "programKeahlian",
            label: "Program Keahlian",
            align: "left",
            sortable: true,
        },
        {
            key: "namaMitra",
            label: "Perusahaan",
            align: "left",
            sortable: true,
        },
        {
            key: "namaPembimbing",
            label: "Guru Pembimbing",
            align: "left",
            sortable: true,
        },
        {
            key: "nilaiPKL",
            label: "Nilai",
            align: "center",
            sortable: true,
        },
        {
            key: "actions",
            label: "Aksi",
            align: "center",
            sortable: false,
            render: (_, row) => {
                const actions = [
                    {
                        label: "Detail",
                        onClick: () => openDetail(row),
                        color: "var(--brand-primary-500)",
                    },
                    ...(canDelete ? [{
                        label: "Hapus",
                        onClick: () => handleDelete(row),
                        color: "var(--color-error)",
                    }] : []),
                ];
                return (
                    <div onClick={(e) => e.stopPropagation()}>
                        <ActionMenu actions={actions} />
                    </div>
                );
            },
        },
    ];

    if (loading) {
        return <div className="p-8 text-center text-muted">Memuat...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!canView) {
        return <Navigate to="/403" replace />;
    }

    return (
        <div className="p-0">
            <DataTable
                title="Rekap Nilai PKL Siswa"
                columns={tableColumns}
                data={tableRows}
                loading={isLoading || isActionLoading}
                emptyText="Rekap nilai PKL siswa tidak tersedia."
                searchActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 justify-content-end">
                        <SearchInput
                            placeholder="Cari siswa, NISN, pembimbing..."
                            value={filterInput}
                            onChange={(val) => {
                                setFilterInput(val);
                                if (val === "") {
                                    setPage(1);
                                    setAppliedKeyword("");
                                    loadData(1, perPage, "", periodeFilter, programFilter, sortNilai);
                                }
                            }}
                            onSearch={handleSearch}
                            className="w-auto"
                        />
                    </div>
                }
                headerActions={
                    <div className="d-flex flex-wrap align-items-center gap-2 w-100">
                        <div className="d-flex flex-wrap align-items-center gap-2">
                            {canDownload ? (
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    onClick={handleDownload}
                                    disabled={isActionLoading}
                                >
                                    <div className="d-flex align-items-center gap-1">
                                    <Download size={16} className="me-2" />
                                    Unduh
                                    </div>
                                </Button>
                            ) : null}
                        </div>
                        <div className="d-flex flex-wrap align-items-center gap-2 ms-auto">
                            <FormSelect
                                label={null}
                                value={periodeFilter}
                                onChange={(e) => handlePeriodeChange(e.target.value)}
                                options={periodeOptions}
                                placeholder="Semua Periode"
                                wrapperClassName="mb-0"
                                className="form-select-sm"
                                style={{ minWidth: "160px" }}
                            />
                            <FormSelect
                                label={null}
                                value={programFilter}
                                onChange={(e) => handleProgramChange(e.target.value)}
                                options={programOptions}
                                placeholder="Semua Program"
                                wrapperClassName="mb-0"
                                className="form-select-sm"
                                style={{ minWidth: "180px" }}
                            />
                            <FormSelect
                                label={null}
                                value={sortNilai}
                                onChange={(e) => handleSortNilaiChange(e.target.value)}
                                options={SORT_OPTIONS}
                                placeholder="Urutan Nilai"
                                wrapperClassName="mb-0"
                                className="form-select-sm"
                                style={{ minWidth: "160px" }}
                            />
                        </div>
                    </div>
                }
                meta={meta}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
            />

            {showDetail && selectedRow && (() => {
                const selectedPklSiswa = getPklSiswa(selectedRow);
                return (
                    <Modal
                        isOpen={showDetail}
                        onClose={() => setShowDetail(false)}
                        title="Detail Rekap Nilai PKL"
                        size="lg"
                    >
                        <div className="table-responsive mb-4 text-start">
                            <table className="table table-striped table-bordered table-sm">
                                <tbody>
                                    <tr>
                                        <th style={{ width: "35%" }}>Nama Siswa</th>
                                        <td>{selectedPklSiswa?.siswa?.NAMA_SISWA_TETAP || "-"}</td>
                                    </tr>
                                    <tr>
                                        <th>NISN</th>
                                        <td>{selectedPklSiswa?.siswa?.NISN_SISWA || "-"}</td>
                                    </tr>
                                    <tr>
                                        <th>Periode</th>
                                        <td>{selectedPklSiswa?.tahun_ajaran?.TA || selectedPklSiswa?.tahunAjaran?.TA || "-"}</td>
                                    </tr>
                                    <tr>
                                        <th>Program Keahlian</th>
                                        <td>{getProgramName(selectedPklSiswa)}</td>
                                    </tr>
                                    <tr>
                                        <th>Nama Perusahaan</th>
                                        <td>{selectedPklSiswa?.mitra_pkl?.NAMA_MITRA_PKL || "-"}</td>
                                    </tr>
                                    <tr>
                                        <th>Alamat Perusahaan</th>
                                        <td>{selectedPklSiswa?.mitra_pkl?.ALAMAT_MITRA_PKL || "-"}</td>
                                    </tr>
                                    <tr>
                                        <th>Guru Pembimbing</th>
                                        <td>{selectedPklSiswa?.karyawan?.NAMA_KARYAWAN || "-"}</td>
                                    </tr>
                                    <tr>
                                        <th>NIP Pembimbing</th>
                                        <td>{selectedPklSiswa?.NIP_KARYAWAN || selectedPklSiswa?.karyawan?.NIP_KARYAWAN || "-"}</td>
                                    </tr>
                                    <tr>
                                        <th>Nilai PKL</th>
                                        <td><strong>{selectedPklSiswa?.NILAI_PKL ?? "-"}</strong></td>
                                    </tr>
                                    <tr>
                                        <th>Link Laporan PKL</th>
                                        <td>
                                            {selectedPklSiswa?.LINK_LAPORAN_PKL ? (
                                                <a
                                                    href={selectedPklSiswa.LINK_LAPORAN_PKL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="btn btn-xs btn-outline-primary animate-pulse"
                                                >
                                                    <i className="bi bi-file-earmark-pdf me-1"></i> Buka Laporan (PDF)
                                                </a>
                                            ) : (
                                                "-"
                                            )}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <div className="d-flex justify-content-end mt-4">
                            <Button variant="secondary" onClick={() => setShowDetail(false)}>
                                Tutup
                            </Button>
                        </div>
                    </Modal>
                );
            })()}
        </div>
    );
}
