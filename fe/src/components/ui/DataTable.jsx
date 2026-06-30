import React, { useEffect, useMemo, useState } from 'react';
import FormSelect from './FormSelect';

/**
 * DataTable - Komponen tabel reusable bergaya AdminLTE card
 * 
 * @param {Array} columns - Definisi kolom: [{ key, label, render?, className?, headerClassName?, skeletonWidth? }]
 * @param {Array} data - Array data yang ditampilkan
 * @param {boolean} loading - Status loading
 * @param {string} emptyText - Teks saat data kosong
 * @param {string} title - Judul card (opsional)
 * @param {React.ReactNode} headerActions - Aksi di bagian kanan header (tombol tambah, search, dll)
 * @param {number} skeletonRows - Jumlah baris skeleton saat loading (default: 10)
 */

/* ---------- Skeleton shimmer styles (scoped via CSS-in-JS) ---------- */
const skeletonKeyframes = `
@keyframes dt-skeleton-shimmer {
  0%   { background-position: -400px 0; }
  100% { background-position: 400px 0; }
}
`;

// Variasi lebar skeleton untuk setiap kolom agar tampil natural
const SKELETON_WIDTHS = ['75%', '60%', '85%', '50%', '70%', '90%', '55%', '65%', '80%', '45%'];

const SkeletonCell = ({ colIndex, rowIndex }) => {
    // Pilih lebar berdasarkan kombinasi kolom + baris agar bervariasi
    const width = SKELETON_WIDTHS[(colIndex + rowIndex) % SKELETON_WIDTHS.length];
    return (
        <div
            style={{
                height: '14px',
                width,
                borderRadius: '4px',
                background: 'linear-gradient(90deg, #e9ecef 25%, #f8f9fa 37%, #e9ecef 63%)',
                backgroundSize: '800px 100%',
                animation: 'dt-skeleton-shimmer 1.4s ease infinite',
            }}
        />
    );
};

const SkeletonActionCell = () => (
    <div className="d-flex gap-1 justify-content-center">
        {[28, 28].map((size, i) => (
            <div
                key={i}
                style={{
                    height: `${size}px`,
                    width: `${size}px`,
                    borderRadius: '4px',
                    background: 'linear-gradient(90deg, #e9ecef 25%, #f8f9fa 37%, #e9ecef 63%)',
                    backgroundSize: '800px 100%',
                    animation: 'dt-skeleton-shimmer 1.4s ease infinite',
                }}
            />
        ))}
    </div>
);

const DataTable = ({
    columns = [],
    data = [],
    loading = false,
    emptyText = 'Tidak ada data.',
    title,
    headerActions,
    exportActions,
    searchActions,
    meta,
    onPageChange,
    onPageSizeChange,
    onSort,
    sort,
    skeletonRows = 10,
    onRowClick,
}) => {
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

    useEffect(() => {
        if (!sort) return;

        setSortConfig({
            key: sort.key || null,
            direction: sort.dir || 'asc',
        });
    }, [sort]);

    const handleSort = (key, sortable) => {
        if (sortable === false || key === 'actions') return;

        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });

        if (onSort) {
            onSort(key, direction);
        }
    };

    const sortedData = useMemo(() => {
        if (!sortConfig.key) return data;
        if (onSort) return data;

        return [...data].sort((a, b) => {
            let aValue = a[sortConfig.key];
            let bValue = b[sortConfig.key];

            const colDef = columns.find(c => c.key === sortConfig.key);
            if (colDef && colDef.sortValue) {
                aValue = colDef.sortValue(a);
                bValue = colDef.sortValue(b);
            }

            if (aValue === null || aValue === undefined) aValue = '';
            if (bValue === null || bValue === undefined) bValue = '';

            if (typeof aValue === 'string') aValue = aValue.toLowerCase();
            if (typeof bValue === 'string') bValue = bValue.toLowerCase();

            if (aValue < bValue) return sortConfig.direction === 'asc' ? -1 : 1;
            if (aValue > bValue) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }, [data, sortConfig, columns, onSort]);

    // Hitung halaman yang akan ditampilkan (maksimal 6 tab/tombol)
    const getVisiblePages = () => {
        if (!meta) return [];
        const maxVisible = 6;
        let start = Math.max(1, meta.current_page - Math.floor(maxVisible / 2));
        let end = start + maxVisible - 1;

        if (end > meta.last_page) {
            end = meta.last_page;
            start = Math.max(1, end - maxVisible + 1);
        }

        const pages = [];
        for (let i = start; i <= end; i++) {
            pages.push(i);
        }
        return pages;
    };

    // Render skeleton rows saat loading
    const renderSkeletonRows = () => {
        return Array.from({ length: skeletonRows }).map((_, rowIndex) => (
            <tr key={`skeleton-${rowIndex}`}>
                {columns.map((col, colIndex) => (
                    <td key={`skeleton-${rowIndex}-${col.key}`} className={col.className || ''}>
                        {col.key === 'actions' ? (
                            <SkeletonActionCell />
                        ) : (
                            <SkeletonCell colIndex={colIndex} rowIndex={rowIndex} />
                        )}
                    </td>
                ))}
            </tr>
        ));
    };

    return (
        <div className="card shadow-sm border-0 px-0 py-0" style={{ borderRadius: '8px', overflow: 'hidden' }}>
            {/* Inject skeleton keyframes */}
            <style>{skeletonKeyframes}</style>

            {/* Card Header */}
            {(title || searchActions) && (
                <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between px-3 py-2" style={{ padding: '6px 12px' }}>
                    {title && <h3 className="card-title mb-0" style={{ fontWeight: 700, fontSize: '20px' }}>{title}</h3>}
                    {searchActions && (
                        <div className="card-tools md:ms-auto py-2 md:py-0 md:px-3">
                            {searchActions}
                        </div>
                    )}
                </div>
            )}

            {/* Card Body */}
            <div className="card-body p-0">
                {(exportActions || headerActions) && (
                    <div className="d-flex flex-wrap align-items-center gap-2 px-3 py-3" style={{ borderBottom: '1px solid #f1f5f9' }}>
                        {exportActions}
                        {headerActions}
                    </div>
                )}
                <div className="table-responsive">
                    <table className="table table-striped-even table-hover align-middle mb-0">
                        <thead className="bg-white">
                            <tr>
                                {columns.map((col) => {
                                    const isSortable = col.sortable !== false && col.key !== 'actions';
                                    const isSorted = sortConfig.key === col.key;
                                    return (
                                        <th
                                            key={col.key}
                                            className={`${col.headerClassName || ''} fw-bold px-3 py-2 ${col.align === 'center' || col.key === 'actions' ? 'text-center' : col.align === 'right' ? 'text-end' : ''} ${isSortable ? 'cursor-pointer' : ''}`.trim()}
                                            onClick={() => handleSort(col.key, col.sortable)}
                                            style={isSortable ? { cursor: 'pointer', userSelect: 'none', whiteSpace: 'nowrap', borderTop: '1px solid #dee2e6', borderBottom: '2px solid #dee2e6', lineHeight: '1.2' } : { whiteSpace: 'nowrap', borderTop: '1px solid #dee2e6', borderBottom: '2px solid #dee2e6', lineHeight: '1.2' }}
                                        >
                                            <div className={`d-flex align-items-center ${col.align === 'center' || col.key === 'actions' ? 'justify-content-center' : col.align === 'right' ? 'justify-content-end' : 'justify-content-start'}`}>
                                                <span>{col.label}</span>
                                                {isSortable && (
                                                    <span className="ms-1" style={{ fontSize: '0.65rem', color: isSorted ? '#333' : '#aaa' }}>
                                                        {isSorted ? (
                                                            sortConfig.direction === 'asc'
                                                                ? <i className="bi bi-chevron-up"></i>
                                                                : <i className="bi bi-chevron-down"></i>
                                                        ) : (
                                                            <i className="bi bi-chevron-down opacity-50"></i>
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
                            {loading ? (
                                renderSkeletonRows()
                            ) : data.length > 0 ? (
                                data.map((row, rowIndex) => (
                                    <tr
                                        key={row.id || rowIndex}
                                        onClick={onRowClick ? (e) => {
                                            // Jangan picu row click jika mengklik ActionMenu atau button/link di dalam sel
                                            if (e.target.closest('button') || e.target.closest('a') || e.target.closest('.dropdown-menu')) return;
                                            onRowClick(row, rowIndex);
                                        } : undefined}
                                        style={onRowClick ? { cursor: 'pointer' } : undefined}
                                        className={onRowClick ? 'clickable-row' : ''}
                                    >
                                        {columns.map((col) => (
                                            <td key={col.key} className={`${col.className || ''} px-3 py-1 ${col.align === 'center' || col.key === 'actions' ? 'text-center' : col.align === 'right' ? 'text-end' : ''}`.trim()} style={{ lineHeight: '1.4', verticalAlign: 'middle' }}>
                                                {col.render
                                                    ? col.render(row[col.key], row, rowIndex)
                                                    : row[col.key]}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={columns.length} className="text-center py-4 text-muted">
                                        {emptyText}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Card Footer / Pagination */}
            {meta && (
                <div className="card-footer bg-white border-top px-3 py-2" style={{ borderColor: '#f1f5f9' }}>
                    <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
                        {/* Kiri: info menampilkan */}
                        <div className="text-muted small fw-medium" role="status" aria-live="polite">
                            Menampilkan <span className="text-dark fw-bold">{meta.total > 0 ? (meta.current_page - 1) * meta.per_page + 1 : 0}</span> sampai{' '}
                            <span className="text-dark fw-bold">{Math.min(meta.current_page * meta.per_page, meta.total)}</span> dari{' '}
                            <span className="text-dark fw-bold">{meta.total}</span> data
                        </div>

                        {/* Kanan: per halaman + pagination */}
                        <div className="d-flex align-items-center gap-3 ms-auto">
                            {onPageSizeChange && (
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted small fw-medium">Per halaman</span>
                                    <FormSelect
                                        value={meta.per_page}
                                        onChange={(e) => onPageSizeChange(Number(e.target.value))}
                                        options={[
                                            { value: 10, label: '10' },
                                            { value: 25, label: '25' },
                                            { value: 50, label: '50' },
                                            { value: 100, label: '100' },
                                        ]}
                                        wrapperClassName=""
                                        className="form-select-sm"
                                        style={{ width: '70px', cursor: 'pointer' }}
                                        placeholder={null}
                                    />
                                </div>
                            )}
                            <ul className="pagination pagination-sm m-0">
                                <li className={`page-item ${meta.current_page === 1 ? 'disabled' : ''}`}>
                                    <button
                                        className="page-link border-0 text-secondary bg-transparent"
                                        onClick={() => onPageChange(meta.current_page - 1)}
                                        disabled={meta.current_page === 1}
                                        aria-label="Sebelumnya"
                                        style={{ boxShadow: 'none' }}
                                    >
                                        <i className="bi bi-chevron-left"></i>
                                    </button>
                                </li>

                                {getVisiblePages().map((page) => (
                                    <li
                                        key={page}
                                        className={`page-item ${meta.current_page === page ? 'active' : ''}`}
                                    >
                                        <button
                                            className={`page-link border-0 ${meta.current_page === page ? 'bg-primary text-white shadow-sm' : 'text-dark bg-transparent'}`}
                                            style={{ borderRadius: '8px', margin: '0 2px', fontWeight: meta.current_page === page ? 'bold' : 'normal' }}
                                            onClick={() => onPageChange(page)}
                                        >
                                            {page}
                                        </button>
                                    </li>
                                ))}

                                <li className={`page-item ${meta.current_page === meta.last_page ? 'disabled' : ''}`}>
                                    <button
                                        className="page-link border-0 text-secondary bg-transparent"
                                        onClick={() => onPageChange(meta.current_page + 1)}
                                        disabled={meta.current_page === meta.last_page}
                                        aria-label="Selanjutnya"
                                        style={{ boxShadow: 'none' }}
                                    >
                                        <i className="bi bi-chevron-right"></i>
                                    </button>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );

};

export default DataTable;