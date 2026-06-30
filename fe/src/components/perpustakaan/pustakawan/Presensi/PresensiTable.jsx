import { Eye } from "lucide-react";
import { useMemo } from "react";
import DataTable from "../../../ui/DataTable.jsx";
import {
    calculateVisitDuration,
    formatVisitDate,
    formatVisitTime,
    getVisitStatus,
    getVisitStatusBadgeClass,
    hasExceededVisitCutoff,
} from "../../../../utils/perpustakaan/presensi/presensi.js";

const getStudent = (row) => row?.mst_siswa ?? row?.mstSiswa ?? {};

const mapRowToDetailData = (row) => {
    const student = getStudent(row);
    const statusKunjungan = getVisitStatus(row);
    const hasExceededCutoff = hasExceededVisitCutoff(row.START_KUNJUNGAN);

    return {
        visitor: {
            nama: student.NAMA_SISWA_TETAP ?? "-",
            nisn: student.NISN_SISWA ?? "-",
            role: student.ROLE ?? "Siswa",
        },
        visit: {
            idPresensi: row.ID_KUNJUNGAN ?? "-",
            tanggalKunjungan: formatVisitDate(row.START_KUNJUNGAN),
            jamMasuk: formatVisitTime(row.START_KUNJUNGAN),
            jamKeluar: row.END_KUNJUNGAN ? formatVisitTime(row.END_KUNJUNGAN) : "-",
            statusKunjungan,
            durasiKunjungan: row.END_KUNJUNGAN
                ? calculateVisitDuration(row.START_KUNJUNGAN, row.END_KUNJUNGAN)
                : hasExceededCutoff
                    ? "Tidak tercatat"
                    : "Belum selesai",
        },
    };
};

export default function PresensiTable({
    data,
    loading,
    pagination,
    filters,
    onSort,
    onPageChange,
    onPerPageChange,
    onDetail,
    title,
    searchActions,
    headerActions,
}) {
    const columns = useMemo(() => [
        {
            key: "no",
            label: "#",
            sortable: false,
            align: "center",
            render: (_value, _row, rowIndex) =>
                (pagination.currentPage - 1) * pagination.perPage + rowIndex + 1,
        },
        {
            key: "nama",
            label: "Nama Siswa",
            sortable: true,
            render: (_value, row) => getStudent(row).NAMA_SISWA_TETAP ?? "-",
        },
        {
            key: "nisn",
            label: "NISN",
            sortable: true,
            render: (_value, row) => getStudent(row).NISN_SISWA ?? "-",
        },
        {
            key: "START_KUNJUNGAN",
            label: "Presensi Masuk",
            sortable: true,
            render: (value) => formatVisitDate(value),
        },
        {
            key: "END_KUNJUNGAN",
            label: "Presensi Keluar",
            sortable: true,
            render: (value) => formatVisitDate(value),
        },
        {
            key: "status",
            label: "Status",
            sortable: false,
            render: (_value, row) => {
                const status = getVisitStatus(row);
                return <span className={getVisitStatusBadgeClass(status)}>{status}</span>;
            },
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_value, row) => (
                <button
                    type="button"
                    onClick={() => onDetail?.(mapRowToDetailData(row))}
                    className="inline-flex h-7 min-h-0 items-center justify-center gap-1 rounded border border-transparent bg-[#265F9C] px-2.5 text-[11px] font-semibold text-white shadow-none outline-none transition hover:bg-[#1f4f83] focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 [&>svg]:text-white [&>svg]:stroke-white"
                    aria-label={`Lihat presensi ${row.ID_KUNJUNGAN}`}
                >
                    <Eye size={14} strokeWidth={2.1} />
                    Detail
                </button>
            ),
        },
    ], [onDetail, pagination.currentPage, pagination.perPage]);

    const meta = {
        current_page: pagination.currentPage,
        per_page: pagination.perPage,
        total: pagination.totalRows,
        last_page: Math.max(1, Math.ceil(pagination.totalRows / pagination.perPage)),
    };

    return (
        <DataTable
            columns={columns}
            data={data}
            loading={loading}
            emptyText="Tidak ada data presensi."
            title={title}
            searchActions={searchActions}
            headerActions={headerActions}
            meta={meta}
            onPageChange={onPageChange}
            onPageSizeChange={onPerPageChange}
            onSort={onSort}
            sort={{ key: filters.sort_by, dir: filters.sort_direction }}
            skeletonRows={filters.per_page}
        />
    );
}
