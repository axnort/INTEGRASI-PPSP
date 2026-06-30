import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import DataTable from "../../components/ui/DataTable.jsx";
import FormSelect from "../../components/ui/FormSelect.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { ButtonExportPdf } from "../../components/ui/Buttons.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import {
    exportRekapPoinSiswaPdf,
    getRekapPoinSiswa,
} from "../../api/kesiswaan/rekap-poin-siswa-api.js";

const numberFormatter = new Intl.NumberFormat("id-ID");

const formatNumber = (value) => numberFormatter.format(Number(value || 0));

const normalizeAllValue = (value) => (value === "all" ? "" : value);

const toRekapParams = ({ page, perPage, searchQuery, kodeTa, kelasId, kategoriPelanggaranId }) => ({
    page,
    per_page: perPage,
    search: searchQuery,
    kode_ta: normalizeAllValue(kodeTa),
    kelas_id: normalizeAllValue(kelasId),
    kategori_pelanggaran_id: normalizeAllValue(kategoriPelanggaranId),
});

const RekapPoinSiswaPage = () => {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [rows, setRows] = useState([]);
    const [filters, setFilters] = useState({});
    const [isLoading, setIsLoading] = useState(false);
    const [isExporting, setIsExporting] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [kodeTa, setKodeTa] = useState("all");
    const [kelasId, setKelasId] = useState("all");
    const [kategoriPelanggaranId, setKategoriPelanggaranId] = useState("all");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const userMenus = user && Array.isArray(user.menus) ? user.menus.map((menu) => menu.nama_menu) : [];
    const canExport = userMenus.includes("rekap_poin_siswa_export");

    const requestParams = useMemo(() => toRekapParams({
        page,
        perPage,
        searchQuery,
        kodeTa,
        kelasId,
        kategoriPelanggaranId,
    }), [kategoriPelanggaranId, kelasId, kodeTa, page, perPage, searchQuery]);

    const fetchData = useCallback(async () => {
        setIsLoading(true);

        try {
            const response = await getRekapPoinSiswa(requestParams);
            setRows(response.data);
            setMeta(response.meta);
            setFilters(response.filters);
        } catch (error) {
            alert.error(error.message || "Gagal memuat rekap poin siswa.");
        } finally {
            setIsLoading(false);
        }
    }, [alert, requestParams]);

    useEffect(() => {
        if (user) {
            fetchData();
        }
    }, [fetchData, user]);

    const sortedRows = useMemo(() => {
        if (!sortConfig.key) return rows;

        return [...rows].sort((a, b) => {
            const columnSortValue = {
                row_number: (item) => rows.indexOf(item),
                kelas: (item) => item.kelas?.KODE_KELAS || "",
                tahun_ajaran: (item) => `${item.tahun_ajaran?.TA || ""} ${item.tahun_ajaran?.SEMESTER || ""}`,
                rekomendasi_surat: (item) => item.rekomendasi_surat?.label || "",
            }[sortConfig.key];

            let aValue = columnSortValue ? columnSortValue(a) : a[sortConfig.key];
            let bValue = columnSortValue ? columnSortValue(b) : b[sortConfig.key];

            if (aValue === null || aValue === undefined) aValue = "";
            if (bValue === null || bValue === undefined) bValue = "";
            if (typeof aValue === "string") aValue = aValue.toLowerCase();
            if (typeof bValue === "string") bValue = bValue.toLowerCase();

            if (aValue < bValue) return sortConfig.direction === "asc" ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === "asc" ? 1 : -1;
            return 0;
        });
    }, [rows, sortConfig]);

    const tahunAjaranOptions = (filters.tahun_ajaran || []).map((item) => ({
        value: String(item.KODE_TA),
        label: `${item.TA} - ${item.SEMESTER}${item.IS_CURRENT ? " (Aktif)" : ""}`,
    }));

    const kelasOptions = (filters.kelas || []).map((item) => ({
        value: String(item.ID_KELAS),
        label: item.KODE_KELAS,
    }));

    const kategoriOptions = (filters.kategori_pelanggaran || []).map((item) => ({
        value: String(item.ID_KATEGORI_PELANGGARAN),
        label: item.JENIS_PELANGGARAN,
    }));

    const getRowNumber = (index) => {
        const currentPage = meta?.current_page || page;
        const rowsPerPage = meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + index + 1;
    };

    const handleSearch = () => {
        setPage(1);
        setSearchQuery(filterInput);
    };

    const handleExport = async () => {
        setIsExporting(true);

        try {
            await exportRekapPoinSiswaPdf({
                search: searchQuery,
                kode_ta: normalizeAllValue(kodeTa),
                kelas_id: normalizeAllValue(kelasId),
                kategori_pelanggaran_id: normalizeAllValue(kategoriPelanggaranId),
            });
            alert.success("Rekap poin siswa berhasil diekspor.");
        } catch (error) {
            alert.error(error.message || "Gagal mengekspor rekap poin siswa.");
        } finally {
            setIsExporting(false);
        }
    };

    if (loading) return <div>Memuat...</div>;
    if (!user) return <Navigate to="/login" replace />;

    const columns = [
        {
            key: "row_number",
            label: "#",
            align: "center",
            render: (_, __, index) => getRowNumber(index),
        },
        {
            key: "NAMA_SISWA_TETAP",
            label: "Siswa",
            render: (value, item) => (
                <div>
                    <div className="fw-semibold">{value}</div>
                    <div className="small text-muted">NISN {item.NISN_SISWA || "-"}</div>
                </div>
            ),
        },
        {
            key: "kelas",
            label: "Kelas",
            align: "center",
            render: (value) => value?.KODE_KELAS || "-",
        },
        {
            key: "JURUSAN",
            label: "Program Keahlian",
            render: (value) => value || "-",
        },
        {
            key: "tahun_ajaran",
            label: "Tahun Ajaran",
            render: (value) => value ? `${value.TA} - ${value.SEMESTER}` : "-",
        },
        {
            key: "total_poin_prestasi",
            label: "Poin Prestasi",
            align: "center",
            render: (value) => <span className="badge text-bg-success">{formatNumber(value)}</span>,
        },
        {
            key: "total_poin_pelanggaran",
            label: "Poin Pelanggaran",
            align: "center",
            render: (value) => <span className="badge text-bg-danger">{formatNumber(value)}</span>,
        },
        {
            key: "sisa_poin_pelanggaran",
            label: "Poin SP",
            align: "center",
            render: (value) => <span className="badge text-bg-warning">{formatNumber(value)}</span>,
        },
        {
            key: "rekomendasi_surat",
            label: "Rekomendasi",
            align: "center",
            render: (value) => value?.label
                ? <span className="badge text-bg-danger">{value.label}</span>
                : <span className="badge text-bg-success">Aman</span>,
        },
    ];

    return (
        <div className="d-flex flex-column gap-3">
            <DataTable
                columns={columns}
                data={sortedRows}
                loading={isLoading}
                emptyText="Data rekap poin siswa tidak ditemukan."
                title="Rekap Poin Siswa"
                exportActions={(
                    <div className="d-flex flex-wrap align-items-center gap-2">
                        {canExport && (
                            <ButtonExportPdf
                                label={isExporting ? "Mengekspor..." : "Export PDF"}
                                onClick={handleExport}
                                className={isExporting ? "disabled" : ""}
                            />
                        )}
                        <FormSelect
                            value={kodeTa}
                            onChange={(event) => {
                                setKodeTa(event.target.value);
                                setPage(1);
                            }}
                            options={tahunAjaranOptions}
                            placeholder="Semua tahun ajaran"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ width: "13rem" }}
                        />
                        <FormSelect
                            value={kelasId}
                            onChange={(event) => {
                                setKelasId(event.target.value);
                                setPage(1);
                            }}
                            options={kelasOptions}
                            placeholder="Semua kelas"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ width: "10rem" }}
                        />
                        <FormSelect
                            value={kategoriPelanggaranId}
                            onChange={(event) => {
                                setKategoriPelanggaranId(event.target.value);
                                setPage(1);
                            }}
                            options={kategoriOptions}
                            placeholder="Semua kategori"
                            wrapperClassName="mb-0"
                            className="form-select-sm"
                            style={{ width: "13rem" }}
                        />
                    </div>
                )}
                searchActions={(
                    <SearchInput
                        placeholder="Cari nama atau NISN..."
                        value={filterInput}
                        onChange={(value) => {
                            setFilterInput(value);
                            if (value === "") {
                                setPage(1);
                                setSearchQuery("");
                            }
                        }}
                        onSearch={handleSearch}
                    />
                )}
                meta={meta}
                onPageChange={setPage}
                onPageSizeChange={(nextSize) => {
                    setPerPage(nextSize);
                    setPage(1);
                }}
                onSort={(key, direction) => setSortConfig({ key, direction })}
                sort={{ key: sortConfig.key, dir: sortConfig.direction }}
            />
        </div>
    );
};

export default RekapPoinSiswaPage;
