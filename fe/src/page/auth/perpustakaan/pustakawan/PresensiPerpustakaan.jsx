import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import PresensiFilter from "../../../../components/perpustakaan/pustakawan/Presensi/PresensiFilter.jsx";
import PresensiTable from "../../../../components/perpustakaan/pustakawan/Presensi/PresensiTable.jsx";
import DetailPresensiModal from "../../../../components/perpustakaan/pustakawan/Presensi/detailPresensiModal.jsx";
import DownloadKunjunganModal from "../../../../components/perpustakaan/pustakawan/Presensi/DownloadKunjunganModal.jsx";
import SearchInput from "../../../../components/perpustakaan/ui/SearchInput.jsx";
import usePresensi from "../../../../hooks/perpustakaan/usePresensi.js";
import {
    downloadDistribusiKunjunganHari,
    downloadDistribusiKunjunganKelas,
    downloadRekapKunjunganBulanan,
    getKelas,
} from "../../../../api/perpustakaan/presensi-api.js";

const initialFilters = {
    search: "",
    tanggal: "",
    sort_by: "START_KUNJUNGAN",
    sort_direction: "desc",
    page: 1,
    per_page: 10,
    id_kelas: "",
};

const downloadBlob = (blob, filename) => {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

const pageVariants = {
    hidden: { opacity: 0, y: 16 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.45,
            ease: "easeOut",
            staggerChildren: 0.08,
        },
    },
};

const itemVariants = {
    hidden: { opacity: 0, y: 18 },
    visible: {
        opacity: 1,
        y: 0,
        transition: {
            duration: 0.42,
            ease: [0.16, 1, 0.3, 1],
        },
    },
};

export default function PresensiPerpustakaan() {
    const [filters, setFilters] = useState(initialFilters);
    const [searchInput, setSearchInput] = useState("");
    const [kelasList, setKelasList] = useState([]);
    const [selectedPresensi, setSelectedPresensi] = useState(null);
    const [isDownloadModalOpen, setIsDownloadModalOpen] = useState(false);

    const {
        presensi,
        pagination,
        loading,
        error,
        refetchPresensi,
    } = usePresensi(filters);

    useEffect(() => {
        getKelas()
            .then((data) => setKelasList(Array.isArray(data) ? data : []))
            .catch(() => setKelasList([]));
    }, []);

    const handleSort = (sortBy, sortDirection) => {
        setFilters((current) => ({
            ...current,
            sort_by: sortBy,
            sort_direction: sortDirection,
            page: 1,
        }));
    };

    const handlePageChange = (page) => {
        setFilters((current) => ({ ...current, page }));
    };

    const handlePerPageChange = (perPage) => {
        setFilters((current) => ({
            ...current,
            page: 1,
            per_page: perPage,
        }));
    };

    const handlePresensiSuccess = async () => {
        setFilters((current) => ({
            ...current,
            page: 1,
            sort_by: "START_KUNJUNGAN",
            sort_direction: "desc",
        }));
        await refetchPresensi();
    };

    const handleDownloadHari = async (tanggal) => {
        const report = await downloadDistribusiKunjunganHari(tanggal);
        downloadBlob(report.blob, report.filename);
    };

    const handleDownloadKelas = async (tanggal, idKelas) => {
        const report = await downloadDistribusiKunjunganKelas(tanggal, idKelas);
        downloadBlob(report.blob, report.filename);
    };

    const handleDownloadRekap = async (tahun) => {
        const report = await downloadRekapKunjunganBulanan(tahun);
        downloadBlob(report.blob, report.filename);
    };

    return (
        <motion.main
            className="flex-1 p-0 font-roboto"
            initial="hidden"
            animate="visible"
            variants={pageVariants}
        >
            {error && (
                <motion.div
                    className="mb-3 rounded border border-red-200 bg-red-50 px-4 py-3 text-[14px] text-red-700"
                    variants={itemVariants}
                >
                    {error.message || "Gagal mengambil data presensi."}
                </motion.div>
            )}

            <motion.div variants={itemVariants}>
                <PresensiTable
                    data={presensi}
                    loading={loading}
                    pagination={pagination}
                    filters={filters}
                    onSort={handleSort}
                    onPageChange={handlePageChange}
                    onPerPageChange={handlePerPageChange}
                    onDetail={setSelectedPresensi}
                    title="Data Presensi"
                    searchActions={(
                        <div className="w-full sm:w-64">
                            <SearchInput
                                value={searchInput}
                                onChange={(event) => {
                                    const value = event.target.value;
                                    setSearchInput(value);

                                    if (value === "") {
                                        setFilters((current) => ({
                                            ...current,
                                            search: "",
                                            page: 1,
                                        }));
                                    }
                                }}
                                onSearch={() => setFilters((current) => ({
                                    ...current,
                                    search: searchInput.trim(),
                                    page: 1,
                                }))}
                                placeholder="Cari nama / NISN..."
                            />
                        </div>
                    )}
                    headerActions={(
                        <PresensiFilter
                            filters={filters}
                            onFilterChange={setFilters}
                            onSuccess={handlePresensiSuccess}
                            kelasList={kelasList}
                            onOpenDownload={() => setIsDownloadModalOpen(true)}
                        />
                    )}
                />
            </motion.div>

            <DetailPresensiModal
                isOpen={Boolean(selectedPresensi)}
                data={selectedPresensi}
                onClose={() => setSelectedPresensi(null)}
            />

            <DownloadKunjunganModal
                isOpen={isDownloadModalOpen}
                onClose={() => setIsDownloadModalOpen(false)}
                onDownloadHari={handleDownloadHari}
                onDownloadKelas={handleDownloadKelas}
                onDownloadRekap={handleDownloadRekap}
                selectedDate={filters.tanggal}
                selectedKelas={filters.id_kelas}
                kelasList={kelasList}
            />
        </motion.main>
    );
}
