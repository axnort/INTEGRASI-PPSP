import { ChevronDown, ChevronUp } from "lucide-react";
import { useMemo, useState } from "react";
import FormSelect from "../../ui/FormSelect.jsx";

const widths = ["75%", "60%", "85%", "50%", "70%", "90%"];

const SkeletonCell = ({ index }) => (
    <div
        className="h-3.5 rounded bg-slate-200"
        style={{ width: widths[index % widths.length] }}
    />
);

export default function DataTable({
    columns = [],
    data = [],
    loading = false,
    emptyText = "Tidak ada data.",
    title,
    searchActions,
    headerActions,
    meta,
    onPageChange,
    onPageSizeChange,
    onSort,
    sort,
    skeletonRows = 10,
}) {
    const [sortConfig, setSortConfig] = useState({ key: null, direction: "asc" });

    const activeSort = sort
        ? { key: sort.key || null, direction: sort.dir || "asc" }
        : sortConfig;

    const sortedData = useMemo(() => {
        if (!activeSort.key || onSort) return data;
        return [...data].sort((a, b) => {
            const aValue = a[activeSort.key] ?? "";
            const bValue = b[activeSort.key] ?? "";
            return String(aValue).localeCompare(String(bValue)) *
                (activeSort.direction === "asc" ? 1 : -1);
        });
    }, [activeSort.direction, activeSort.key, data, onSort]);

    const handleSort = (column) => {
        if (column.sortable === false || column.key === "actions") return;
        const direction =
            activeSort.key === column.key && activeSort.direction === "asc" ? "desc" : "asc";
        setSortConfig({ key: column.key, direction });
        onSort?.(column.key, direction);
    };

    const visiblePages = useMemo(() => {
        if (!meta) return [];
        const start = Math.max(1, Math.min(meta.current_page - 2, meta.last_page - 5));
        const end = Math.min(meta.last_page, start + 5);
        return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
    }, [meta]);

    return (
        <div className="overflow-hidden bg-white">
            {(title || searchActions) && (
                <div className="flex flex-col gap-3 border-b border-slate-200 px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
                    {title && <div className="!mb-0 !font-heading !text-[16px] !font-bold !leading-6 !tracking-normal text-slate-900 sm:!text-[20px] sm:!leading-7">{title}</div>}
                    {searchActions && <div className="ml-auto w-full sm:w-auto">{searchActions}</div>}
                </div>
            )}
            {headerActions && (
                <div className="border-b border-slate-200 px-3 py-3 sm:px-4">
                    {headerActions}
                </div>
            )}

            <div className="w-full overflow-x-auto">
                <table className="min-w-[760px] w-full border-collapse text-left font-roboto text-[14px] leading-5 text-slate-900">
                    <thead className="bg-slate-50">
                        <tr>
                            {columns.map((column) => {
                                const sortable = column.sortable !== false && column.key !== "actions";
                                const sorted = activeSort.key === column.key;
                                return (
                                    <th
                                        key={column.key}
                                        onClick={() => handleSort(column)}
                                        className={`select-none whitespace-nowrap border-b-2 border-t border-slate-200 px-4 py-3 font-heading text-[13px] font-semibold uppercase tracking-[0.3px] text-slate-600 transition ${
                                            column.align === "center" || column.key === "actions" ? "text-center" : ""
                                        } ${sortable ? "cursor-pointer hover:bg-[#F3F7FB] hover:text-[#265F9C]" : ""}`}
                                    >
                                        <div className={`flex items-center gap-1 ${
                                            column.align === "center" || column.key === "actions"
                                                ? "justify-center"
                                                : "justify-start"
                                        }`}>
                                            <span>{column.label}</span>
                                            {sortable && (
                                                <span
                                                    className={`ml-0.5 inline-flex items-center ${
                                                        sorted ? "text-[#265F9C]" : "text-slate-400 opacity-50"
                                                    }`}
                                                    aria-hidden="true"
                                                >
                                                    {sorted && activeSort.direction === "asc" ? (
                                                        <ChevronUp size={13} strokeWidth={2.5} />
                                                    ) : (
                                                        <ChevronDown size={13} strokeWidth={2.5} />
                                                    )}
                                                </span>
                                            )}
                                        </div>
                                    </th>
                                );
                            })}
                        </tr>
                    </thead>
                    <tbody>
                        {loading
                            ? Array.from({ length: skeletonRows }, (_, rowIndex) => (
                                <tr key={`skeleton-${rowIndex}`}>
                                    {columns.map((column, columnIndex) => (
                                        <td key={column.key} className="border-b border-slate-200 px-4 py-3">
                                            <SkeletonCell index={rowIndex + columnIndex} />
                                        </td>
                                    ))}
                                </tr>
                            ))
                            : sortedData.length > 0
                                ? sortedData.map((row, rowIndex) => (
                                    <tr
                                        key={row.ID_KUNJUNGAN ?? row.id ?? rowIndex}
                                        className="odd:bg-white even:bg-slate-50 hover:bg-[#EAF2FB]"
                                    >
                                        {columns.map((column) => (
                                            <td
                                                key={column.key}
                                                className={`border-b border-slate-200 px-4 py-3 ${
                                                    column.align === "center" || column.key === "actions"
                                                        ? "text-center"
                                                        : ""
                                                }`}
                                            >
                                                {column.render
                                                    ? column.render(row[column.key], row, rowIndex)
                                                    : row[column.key]}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                                : (
                                    <tr>
                                        <td colSpan={columns.length} className="py-8 text-center text-slate-500">
                                            {emptyText}
                                        </td>
                                    </tr>
                                )}
                    </tbody>
                </table>
            </div>

            {meta && (
                <div className="flex flex-col gap-3 border-t border-slate-200 bg-white px-3 py-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:px-4">
                    <div className="font-roboto text-[12px] font-medium text-slate-600 sm:text-[14px]">
                        Menampilkan <strong className="text-slate-900">{meta.total > 0 ? (meta.current_page - 1) * meta.per_page + 1 : 0}</strong>
                        {" "}sampai <strong className="text-slate-900">{Math.min(meta.current_page * meta.per_page, meta.total)}</strong>
                        {" "}dari <strong className="text-slate-900">{meta.total}</strong> data
                    </div>
                    <div className="flex w-full flex-wrap items-center justify-end gap-1.5 sm:ml-auto sm:w-auto sm:gap-2">
                        <span className="mr-auto text-[12px] font-medium text-slate-600 sm:mr-0 sm:text-[14px]">Per halaman</span>
                        <FormSelect
                            value={meta.per_page}
                            onChange={(event) => onPageSizeChange?.(Number(event.target.value))}
                            options={[10, 25, 50, 100].map((value) => ({ value, label: String(value) }))}
                            wrapperClassName=""
                            className="h-8 rounded border border-slate-300 px-2 text-[12px] sm:h-9 sm:text-[14px]"
                            style={{ width: "68px" }}
                            placeholder={null}
                        />
                        <button
                            className="h-8 w-8 rounded border-0 bg-transparent p-0 text-[13px] text-slate-500 shadow-none outline-none hover:bg-slate-100 hover:text-[#265F9C] focus:outline-none focus:ring-0 disabled:opacity-40 sm:h-9 sm:w-9 sm:text-[14px]"
                            onClick={() => onPageChange?.(meta.current_page - 1)}
                            disabled={meta.current_page === 1}
                        >
                            &lt;
                        </button>
                        {visiblePages.map((page) => (
                            <button
                                key={page}
                                className={`h-8 min-w-8 rounded border-0 px-2 text-[13px] font-semibold shadow-none outline-none focus:outline-none focus:ring-0 sm:h-9 sm:min-w-9 sm:text-[14px] ${
                                    meta.current_page === page
                                        ? "bg-[#265F9C] font-bold text-white"
                                        : "text-slate-700 hover:bg-slate-100"
                                }`}
                                onClick={() => onPageChange?.(page)}
                            >
                                {page}
                            </button>
                        ))}
                        <button
                            className="h-8 w-8 rounded border-0 bg-transparent p-0 text-[13px] text-slate-500 shadow-none outline-none hover:bg-slate-100 hover:text-[#265F9C] focus:outline-none focus:ring-0 disabled:opacity-40 sm:h-9 sm:w-9 sm:text-[14px]"
                            onClick={() => onPageChange?.(meta.current_page + 1)}
                            disabled={meta.current_page === meta.last_page}
                        >
                            &gt;
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
