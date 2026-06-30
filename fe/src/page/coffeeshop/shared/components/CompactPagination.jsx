import React from 'react'

export default function CompactPagination({
  currentPage,
  totalPages,
  onPageChange,
  totalItems,
  pageSize = 8,
  onPageSizeChange,
  summaryText = '',
}) {
  const resolvedTotalPages = Math.max(1, totalPages || 1)
  const resolvedCurrentPage = Math.max(1, Math.min(currentPage || 1, resolvedTotalPages))

  // Calculate items start and end if totalItems is provided
  const hasItemsCount = typeof totalItems === 'number'
  const currentItemsStart = hasItemsCount && totalItems > 0 ? (resolvedCurrentPage - 1) * pageSize + 1 : 0
  const currentItemsEnd = hasItemsCount && totalItems > 0 ? Math.min(resolvedCurrentPage * pageSize, totalItems) : 0

  const getVisiblePages = () => {
    const maxVisible = 6
    let start = Math.max(1, resolvedCurrentPage - Math.floor(maxVisible / 2))
    let end = start + maxVisible - 1

    if (end > resolvedTotalPages) {
      end = resolvedTotalPages
      start = Math.max(1, end - maxVisible + 1)
    }

    const pages = []
    for (let i = start; i <= end; i++) {
      pages.push(i)
    }
    return pages
  }

  return (
    <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
      {/* Left: Info showing items */}
      <div className="text-muted small fw-medium" role="status" aria-live="polite">
        {hasItemsCount ? (
          <>
            Menampilkan <span className="text-dark fw-bold">{currentItemsStart}</span> sampai{' '}
            <span className="text-dark fw-bold">{currentItemsEnd}</span> dari{' '}
            <span className="text-dark fw-bold">{totalItems}</span> data
          </>
        ) : (
          summaryText
        )}
      </div>

      {/* Right: page size + pagination list */}
      <div className="d-flex align-items-center gap-3 ms-auto">
        {onPageSizeChange && (
          <div className="d-flex align-items-center gap-2">
            <span className="text-muted small fw-medium text-nowrap">Per halaman</span>
            <select
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="form-select form-select-sm"
              style={{ width: '70px', cursor: 'pointer' }}
            >
              <option value={8}>8</option>
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
          </div>
        )}

        <ul className="pagination pagination-sm m-0">
          <li className={`page-item ${resolvedCurrentPage === 1 ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link border-0 text-secondary bg-transparent"
              onClick={() => onPageChange(resolvedCurrentPage - 1)}
              disabled={resolvedCurrentPage === 1}
              aria-label="Sebelumnya"
              style={{ boxShadow: 'none' }}
            >
              <i className="bi bi-chevron-left"></i>
            </button>
          </li>

          {getVisiblePages().map((page) => (
            <li
              key={page}
              className={`page-item ${resolvedCurrentPage === page ? 'active' : ''}`}
            >
              <button
                type="button"
                className={`page-link border-0 ${resolvedCurrentPage === page ? 'bg-primary text-white shadow-sm' : 'text-dark bg-transparent'}`}
                style={{ borderRadius: '8px', margin: '0 2px', fontWeight: resolvedCurrentPage === page ? 'bold' : 'normal' }}
                onClick={() => onPageChange(page)}
              >
                {page}
              </button>
            </li>
          ))}

          <li className={`page-item ${resolvedCurrentPage === resolvedTotalPages ? 'disabled' : ''}`}>
            <button
              type="button"
              className="page-link border-0 text-secondary bg-transparent"
              onClick={() => onPageChange(resolvedCurrentPage + 1)}
              disabled={resolvedCurrentPage === resolvedTotalPages}
              aria-label="Selanjutnya"
              style={{ boxShadow: 'none' }}
            >
              <i className="bi bi-chevron-right"></i>
            </button>
          </li>
        </ul>
      </div>
    </div>
  )
}
