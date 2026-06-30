import React, { useState, useEffect } from 'react';

/**
 * TreeTable - Komponen tabel tree/hierarki bergaya AdminLTE card
 *
 * Menampilkan data hierarki (parent-children) dengan expand/collapse,
 * indentasi visual, dan pagination server-side.
 * Pagination hanya mempengaruhi root node, children selalu nested di dalam parent.
 *
 * @param {Array} columns - Definisi kolom: [{ key, label, render?, className?, headerClassName?, align? }]
 * @param {Array} data - Array data tree (tiap item bisa punya CHILDREN)
 * @param {string} childrenKey - Key untuk array children (default: 'CHILDREN')
 * @param {string} rowKey - Key untuk unique ID baris (default: 'id')
 * @param {boolean} loading - Status loading
 * @param {string} emptyText - Teks saat data kosong
 * @param {string} title - Judul card (opsional)
 * @param {React.ReactNode} searchActions - Aksi di bagian kanan header (Search)
 * @param {React.ReactNode} exportActions - Aksi tambahan seperti Export (diletakkan di body atas)
 * @param {React.ReactNode} headerActions - Aksi di bagian body kiri (misal: tambah data)
 * @param {object} meta - Metadata pagination dari server (root-level pagination)
 * @param {function} onPageChange - Callback ganti halaman
 * @param {number} skeletonRows - Jumlah baris skeleton saat loading (default: 5)
 */

/* ---------- Skeleton shimmer styles ---------- */
const skeletonKeyframes = `
@keyframes tt-skeleton-shimmer {
  0%   { background-position: -400px 0; }
  100% { background-position: 400px 0; }
}
`;

const SKELETON_WIDTHS = ['75%', '60%', '85%', '50%', '70%', '90%', '55%', '65%', '80%', '45%'];

const SkeletonCell = ({ colIndex, rowIndex }) => {
    const width = SKELETON_WIDTHS[(colIndex + rowIndex) % SKELETON_WIDTHS.length];
    return (
        <div
            style={{
                height: '14px',
                width,
                borderRadius: '4px',
                background: 'linear-gradient(90deg, #e9ecef 25%, #f8f9fa 37%, #e9ecef 63%)',
                backgroundSize: '800px 100%',
                animation: 'tt-skeleton-shimmer 1.4s ease infinite',
            }}
        />
    );
};

const SkeletonActionCell = () => (
    <div className="d-flex gap-1 justify-content-center">
        {[28, 28, 28].map((size, i) => (
            <div
                key={i}
                style={{
                    height: `${size}px`,
                    width: `${size}px`,
                    borderRadius: '4px',
                    background: 'linear-gradient(90deg, #e9ecef 25%, #f8f9fa 37%, #e9ecef 63%)',
                    backgroundSize: '800px 100%',
                    animation: 'tt-skeleton-shimmer 1.4s ease infinite',
                }}
            />
        ))}
    </div>
);

/* ---------- Inline styles for the tree toggle ---------- */
const toggleButtonStyle = {
    border: 'none',
    background: 'none',
    cursor: 'pointer',
    padding: '2px 4px',
    borderRadius: '4px',
    fontSize: '0.9rem',
    color: '#495057',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    flexShrink: 0,
    marginRight: '6px',
    transition: 'background-color 0.15s ease',
};

const TreeTable = ({
    columns = [],
    data = [],
    childrenKey = 'CHILDREN',
    rowKey = 'id',
    loading = false,
    emptyText = 'Tidak ada data.',
    title,
    searchActions,
    exportActions,
    headerActions,
    meta,
    onPageChange,
    onPageSizeChange,
    skeletonRows = 10,
}) => {
    // Semua row dimulai collapsed (expanded = {})
    const [expanded, setExpanded] = useState({});

    const toggleExpand = (id) => {
        setExpanded((prev) => ({
            ...prev,
            [id]: !prev[id],
        }));
    };

    // Reset expand state saat data berubah (misal ganti halaman)
    useEffect(() => {
        setExpanded({});
    }, [data]);

    // ========== Recursive row rendering ==========
    let visibleIndex = 0;
    const startIndex = meta ? (meta.current_page - 1) * meta.per_page : 0;

    const renderRows = (nodes, depth = 0) => {
        if (!nodes || nodes.length === 0) return [];

        return nodes.flatMap((row) => {
            const id = row[rowKey];
            const children = row[childrenKey] || [];
            const hasChildren = children.length > 0;
            const isOpen = !!expanded[id];

            // Warna background sedikit berbeda per depth untuk visual hierarchy
            const rowBgColor = depth === 0 ? undefined : `rgba(0, 0, 0, ${Math.min(depth * 0.02, 0.06)})`;

            const currentIndex = startIndex + visibleIndex + 1;
            visibleIndex++;

            const currentRow = (
                <tr key={id} style={rowBgColor ? { backgroundColor: rowBgColor } : undefined}>
                    <td className="px-4 py-3 text-center text-muted fw-medium">
                        {currentIndex}
                    </td>
                    {columns.map((col, colIndex) => {
                        const cellValue = row[col.key];
                        const renderedContent = col.render
                            ? col.render(cellValue, row, depth)
                            : cellValue;

                        // Kolom pertama: tambahkan indentasi + toggle arrow
                        if (colIndex === 0) {
                            return (
                                <td
                                    key={col.key}
                                    className={`${col.className || ''} px-4 py-3`}
                                    style={{ paddingLeft: `${16 + depth * 24}px` }}
                                >
                                    <div style={{ display: 'flex', alignItems: 'center' }}>
                                        {/* Toggle arrow */}
                                        {hasChildren ? (
                                            <button
                                                style={{
                                                    ...toggleButtonStyle,
                                                    ...(isOpen ? {} : {}),
                                                }}
                                                onClick={() => toggleExpand(id)}
                                                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#e9ecef'}
                                                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                                                title={isOpen ? 'Tutup' : 'Buka'}
                                            >
                                                <i
                                                    className={`bi ${isOpen ? 'bi-chevron-down' : 'bi-chevron-right'}`}
                                                    style={{ fontSize: '0.8rem', fontWeight: 'bold' }}
                                                ></i>
                                            </button>
                                        ) : (
                                            <span style={{ width: 24, flexShrink: 0, marginRight: 6 }} />
                                        )}

                                        <span style={{ fontWeight: depth === 0 ? 600 : 'normal' }}>
                                            {renderedContent}
                                        </span>
                                    </div>
                                </td>
                            );
                        }

                        // Kolom lain: render biasa
                        return (
                            <td
                                key={col.key}
                                className={`${col.className || ''} px-4 py-3 ${col.align === 'center' || col.key === 'actions' ? 'text-center' : col.align === 'right' ? 'text-end' : ''}`.trim()}
                            >
                                {renderedContent}
                            </td>
                        );
                    })}
                </tr>
            );

            // Hanya render children jika row di-expand
            if (isOpen && hasChildren) {
                return [currentRow, ...renderRows(children, depth + 1)];
            }

            return [currentRow];
        });
    };

    // ========== Skeleton rows ==========
    const renderSkeletonRows = () => {
        return Array.from({ length: skeletonRows }).map((_, rowIndex) => (
            <tr key={`skeleton-${rowIndex}`}>
                <td className="px-4 py-3 text-center"><span className="placeholder col-12"></span></td>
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

    // ========== Pagination ==========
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

    // ========== Render ==========
    return (
        <div className="card shadow-sm border-0 mb-4" style={{ borderRadius: '15px', overflow: 'hidden', padding: 0 }}>
            {/* Inject skeleton keyframes */}
            <style>{skeletonKeyframes}</style>

            {/* Card Header */}
            {(title || searchActions) && (
                <div className="card-header bg-white">
                    {title && <h3 className="card-title">{title}</h3>}
                    {searchActions && (
                        <div className="card-tools">
                            {searchActions}
                        </div>
                    )}
                </div>
            )}

            {/* Card Body */}
            <div className="card-body p-0">
                {/* Export & Header Actions Row */}
                {(exportActions || headerActions) && (
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-3 mt-3 px-4">
                        {exportActions}
                        {headerActions}
                    </div>
                )}
                <div className="table-responsive">
                    <table className="table table-striped-even table-hover align-middle mb-0">
                        <thead className="bg-white">
                            <tr>
                                <th 
                                    className="fw-bold px-4 py-3 text-center" 
                                    style={{ width: '50px', whiteSpace: 'nowrap', borderTop: '1px solid #dee2e6', borderBottom: '2px solid #dee2e6' }}
                                >
                                    #
                                </th>
                                {columns.map((col) => (
                                    <th
                                        key={col.key}
                                        className={`${col.headerClassName || ''} fw-bold px-4 py-3 ${col.align === 'center' || col.key === 'actions' ? 'text-center' : col.align === 'right' ? 'text-end' : ''}`.trim()}
                                        style={{ whiteSpace: 'nowrap', borderTop: '1px solid #dee2e6', borderBottom: '2px solid #dee2e6' }}
                                    >
                                        {col.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                renderSkeletonRows()
                            ) : data.length > 0 ? (
                                renderRows(data)
                            ) : (
                                <tr>
                                    <td colSpan={columns.length + 1} className="text-center py-5 text-muted">
                                        <i className="bi bi-diagram-3 fs-1 d-block mb-3 text-secondary opacity-50"></i>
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
                <div className="card-footer bg-white border-top py-3 px-4" style={{ borderColor: '#f1f5f9' }}>
                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
                        <div className="d-flex align-items-center">
                            <div className="text-muted small fw-medium" role="status" aria-live="polite">
                                Menampilkan <span className="text-dark fw-bold">{meta.total > 0 ? (meta.current_page - 1) * meta.per_page + 1 : 0}</span> sampai{' '}
                                <span className="text-dark fw-bold">{Math.min(meta.current_page * meta.per_page, meta.total)}</span> dari{' '}
                                <span className="text-dark fw-bold">{meta.total}</span> data
                            </div>
                        </div>
                        <div className="d-flex flex-wrap justify-content-end align-items-center gap-4">
                            {onPageSizeChange && (
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted small fw-medium">Per Halaman</span>
                                    <select
                                        className="form-select form-select-sm"
                                        style={{ width: '70px', borderRadius: '8px', cursor: 'pointer' }}
                                        value={meta.per_page}
                                        onChange={(e) => onPageSizeChange(Number(e.target.value))}
                                    >
                                        <option value={10}>10</option>
                                        <option value={25}>25</option>
                                        <option value={50}>50</option>
                                        <option value={100}>100</option>
                                    </select>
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

                                {getVisiblePages().map((p) => (
                                    <li
                                        key={p}
                                        className={`page-item ${meta.current_page === p ? 'active' : ''}`}
                                    >
                                        <button
                                            className={`page-link border-0 ${meta.current_page === p ? 'bg-primary text-white shadow-sm' : 'text-dark bg-transparent'}`}
                                            style={{ borderRadius: '8px', margin: '0 2px', fontWeight: meta.current_page === p ? 'bold' : 'normal' }}
                                            onClick={() => onPageChange(p)}
                                        >
                                            {p}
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

export default TreeTable;
