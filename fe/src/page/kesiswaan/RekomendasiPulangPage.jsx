import { useCallback, useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router";
import DataTable from "../../components/ui/DataTable.jsx";
import SearchInput from "../../components/ui/SearchInput.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useAlert } from "../../hooks/useAlert.js";
import { getRekomendasiPulang } from "../../api/kesiswaan/rekomendasi-pulang-api.js";

const numberFormatter = new Intl.NumberFormat("id-ID");

const formatNumber = (value) => numberFormatter.format(Number(value || 0));

const RekomendasiPulangPage = () => {
    const { user, loading } = useAuth();
    const alert = useAlert();

    const [rows, setRows] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [filterInput, setFilterInput] = useState("");
    const [searchQuery, setSearchQuery] = useState("");
    const [meta, setMeta] = useState(null);
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const fetchData = useCallback(async () => {
        setIsLoading(true);

        try {
            const response = await getRekomendasiPulang({
                page,
                per_page: perPage,
                search: searchQuery,
            });

            setRows(response.data);
            setMeta(response.meta);
        } catch (error) {
            alert.error(error.message || "Gagal memuat rekomendasi pulang.");
        } finally {
            setIsLoading(false);
        }
    }, [alert, page, perPage, searchQuery]);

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
                tingkat: (item) => item.tingkat?.NAMA_TINGKATAN || "",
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

    const getRowNumber = (index) => {
        const currentPage = meta?.current_page || page;
        const rowsPerPage = meta?.per_page || perPage;
        return ((currentPage - 1) * rowsPerPage) + index + 1;
    };

    const handleSearch = () => {
        setPage(1);
        setSearchQuery(filterInput);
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
                    <div className="fw-semibold">{value || "-"}</div>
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
            key: "tingkat",
            label: "Tingkat",
            align: "center",
            render: (value) => value?.NAMA_TINGKATAN || "-",
        },
        {
            key: "JURUSAN",
            label: "Program Keahlian",
            render: (value) => value || "-",
        },
        {
            key: "total_keterlambatan",
            label: "Total Keterlambatan",
            align: "center",
            render: (value) => <span className="badge text-bg-danger">{formatNumber(value)}</span>,
        },
        {
            key: "rekomendasi",
            label: "Rekomendasi",
            align: "center",
            sortable: false,
            render: () => <span className="badge text-bg-warning">Pulang</span>,
        },
    ];

    return (
        <DataTable
            columns={columns}
            data={sortedRows}
            loading={isLoading}
            emptyText="Data rekomendasi pulang tidak ditemukan."
            title="Rekomendasi Pulang"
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
    );
};

export default RekomendasiPulangPage;
