import { Eye, MoreVertical, Pencil, X } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import DataTable from "../../../ui/DataTable.jsx";
import { formatVisitDate } from "../../../../utils/perpustakaan/presensi/presensi.js";

const actionItems = [
    { key: "detail", label: "Detail", icon: Eye, className: "text-[#265F9C]" },
    { key: "edit", label: "Edit", icon: Pencil, className: "text-[#D97706]" },
    { key: "cancel", label: "Batal Peminjaman", icon: X, className: "text-red-600" },
];

function PeminjamBadge({ type }) {
    const isGuru = String(type || "").toLowerCase() === "guru";

    return (
        <span
            className={`inline-flex min-h-6 items-center justify-center rounded px-2.5 py-1 text-xs font-semibold leading-none text-white ${
                isGuru ? "bg-[#2F855A]" : "bg-[#265F9C]"
            }`}
        >
            {isGuru ? "Guru" : "Siswa"}
        </span>
    );
}

function StatusBadge({ status }) {
    const normalizedStatus = String(status || "").toLowerCase();
    const className = normalizedStatus.includes("terlambat")
        ? "bg-[#DC2626] text-white"
        : normalizedStatus.includes("dipinjam") || normalizedStatus.includes("diperpanjang")
            ? "bg-[#356AA8] text-white"
            : "bg-[#6B7280] text-white";

    return (
        <span
            className={`inline-flex min-h-[28px] min-w-[78px] items-center justify-center rounded-[6px] px-3 py-1 text-[12px] font-semibold leading-none ${className}`}
        >
            {status || "-"}
        </span>
    );
}

function ActionMenu({ row, isOpen, openUpward, onToggle, onAction, menuRef }) {
    const triggerRef = useRef(null);
    const [menuPosition, setMenuPosition] = useState({ left: 0, top: 0, bottom: "auto" });

    useLayoutEffect(() => {
        if (!isOpen || !triggerRef.current) return undefined;

        const updateMenuPosition = () => {
            const rect = triggerRef.current.getBoundingClientRect();
            const menuWidth = 190;
            const left = Math.min(
                window.innerWidth - menuWidth - 12,
                Math.max(12, rect.right - menuWidth),
            );

            setMenuPosition(
                openUpward
                    ? { left, top: "auto", bottom: window.innerHeight - rect.top + 8 }
                    : { left, top: rect.bottom + 8, bottom: "auto" },
            );
        };

        updateMenuPosition();
        window.addEventListener("resize", updateMenuPosition);
        window.addEventListener("scroll", updateMenuPosition, true);

        return () => {
            window.removeEventListener("resize", updateMenuPosition);
            window.removeEventListener("scroll", updateMenuPosition, true);
        };
    }, [isOpen, openUpward]);

    return (
        <div ref={menuRef} className="relative inline-flex justify-center">
            <button
                ref={triggerRef}
                type="button"
                onClick={() => onToggle(row.idPeminjaman)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 bg-white p-0 text-slate-500 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#265F9C]/20 sm:h-9 sm:w-9"
                aria-label={`Buka aksi untuk peminjaman ${row.idPeminjaman || ""}`}
                aria-expanded={isOpen}
            >
                <MoreVertical size={17} strokeWidth={2.2} />
            </button>

            {isOpen && (
                <div
                    className="fixed z-[90] w-[180px] overflow-hidden rounded-lg border border-slate-200 bg-white py-1.5 text-left shadow-[0_12px_30px_rgba(15,23,42,0.16)] sm:w-[190px] sm:py-2"
                    style={menuPosition}
                >
                    {actionItems.map((item) => {
                        const Icon = item.icon;
                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => onAction(item.key, row)}
                                className={`flex h-9 w-full items-center !justify-start gap-2 px-3 !text-left !text-[12px] font-semibold leading-4 transition hover:bg-slate-50 sm:h-10 sm:px-4 sm:!text-[13px] ${item.className}`}
                            >
                                <Icon className="shrink-0" size={16} strokeWidth={2} />
                                <span className="min-w-0 flex-1 whitespace-nowrap text-left">{item.label}</span>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default function PeminjamanTable({
    data = [],
    isLoading = false,
    onAction,
    title,
    searchActions,
    headerActions,
}) {
    const [currentPage, setCurrentPage] = useState(1);
    const [perPage, setPerPage] = useState(10);
    const [sort, setSort] = useState({ key: null, dir: "asc" });
    const [openActionId, setOpenActionId] = useState(null);
    const actionMenuRef = useRef(null);
    const lastPage = Math.max(1, Math.ceil(data.length / perPage));
    const activePage = Math.min(currentPage, lastPage);
    const visibleRowCount = Math.min(
        perPage,
        Math.max(0, data.length - (activePage - 1) * perPage),
    );

    useEffect(() => {
        function handleClickOutside(event) {
            if (actionMenuRef.current && !actionMenuRef.current.contains(event.target)) {
                setOpenActionId(null);
            }
        }

        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const columns = useMemo(() => [
        {
            key: "no",
            label: "#",
            sortable: false,
            align: "center",
            render: (_value, _row, rowIndex) => (activePage - 1) * perPage + rowIndex + 1,
        },
        {
            key: "memberName",
            label: "Nama",
            sortable: true,
            render: (_value, row) => (
                <div className="py-1">
                    <div className="font-semibold text-slate-800">{row.memberName || "-"}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                        {row.tipePeminjam === "Guru" ? "NIP" : "NISN"}:{" "}
                        {row.tipePeminjam === "Guru" ? row.nip || "-" : row.nisn || "-"}
                    </div>
                </div>
            ),
        },
        {
            key: "tipePeminjam",
            label: "Peminjam",
            sortable: true,
            align: "center",
            render: (value) => <PeminjamBadge type={value} />,
        },
        {
            key: "judulBuku",
            label: "Judul Koleksi",
            sortable: true,
            render: (_value, row) => (
                <div className="py-1">
                    <div className="font-semibold text-slate-800">{row.judulBuku || "-"}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                        {row.collectionType === "laporan" ? "Laporan PKL" : "Buku"}
                    </div>
                </div>
            ),
        },
        {
            key: "borrowDate",
            label: "Tgl Pinjam",
            sortable: true,
            render: (value) => formatVisitDate(value),
        },
        {
            key: "dueDate",
            label: "Jatuh Tempo",
            sortable: true,
            render: (value) => formatVisitDate(value),
        },
        {
            key: "statusLabel",
            label: "Status",
            sortable: true,
            align: "center",
            render: (value) => <StatusBadge status={value} />,
        },
        {
            key: "actions",
            label: "Aksi",
            sortable: false,
            align: "center",
            render: (_value, row, rowIndex) => (
                <ActionMenu
                    row={row}
                    isOpen={openActionId === row.idPeminjaman}
                    openUpward={rowIndex >= Math.max(0, Math.floor(visibleRowCount / 2))}
                    onToggle={(id) => {
                        setOpenActionId((currentId) => (currentId === id ? null : id));
                    }}
                    onAction={(action, selectedRow) => {
                        setOpenActionId(null);
                        onAction?.(action, selectedRow);
                    }}
                    menuRef={openActionId === row.idPeminjaman ? actionMenuRef : null}
                />
            ),
        },
    ], [activePage, onAction, openActionId, perPage, visibleRowCount]);

    const sortedData = useMemo(() => {
        if (!sort.key) return data;

        return [...data].sort((firstRow, secondRow) => {
            const firstValue = firstRow[sort.key] ?? "";
            const secondValue = secondRow[sort.key] ?? "";
            const comparison = String(firstValue).localeCompare(String(secondValue), "id", {
                numeric: true,
                sensitivity: "base",
            });

            return sort.dir === "asc" ? comparison : -comparison;
        });
    }, [data, sort]);

    const paginatedData = useMemo(() => {
        const startIndex = (activePage - 1) * perPage;
        return sortedData.slice(startIndex, startIndex + perPage);
    }, [activePage, perPage, sortedData]);

    const meta = {
        current_page: activePage,
        per_page: perPage,
        total: data.length,
        last_page: lastPage,
    };

    return (
        <DataTable
            columns={columns}
            data={paginatedData}
            loading={isLoading}
            emptyText="Belum ada data peminjaman."
            title={title}
            searchActions={searchActions}
            headerActions={headerActions}
            meta={meta}
            onPageChange={setCurrentPage}
            onPageSizeChange={(pageSize) => {
                setPerPage(pageSize);
                setCurrentPage(1);
            }}
            onSort={(key, direction) => {
                setSort({ key, dir: direction });
                setCurrentPage(1);
            }}
            sort={sort}
            skeletonRows={perPage}
        />
    );
}
