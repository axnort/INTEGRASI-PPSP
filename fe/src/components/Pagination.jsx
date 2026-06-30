import React from 'react';

export default function Pagination({ currentPage, totalPages, onPageChange }) {
    // Apabila data kosong atau cuma ada 1 halaman, bisa juga dikontrol di masing-masing page.
    // Tapi sebaiknya kita handle saja minimal satu button kalau totalPages < 1.
    const _totalPages = Math.max(1, totalPages || 1);
    const _currentPage = Math.max(1, Math.min(currentPage || 1, _totalPages));

    const getPageNumbers = () => {
        const pages = [];
        if (_totalPages <= 7) {
            for (let i = 1; i <= _totalPages; i++) {
                pages.push(i);
            }
        } else {
            if (_currentPage <= 4) {
                pages.push(1, 2, 3, 4, 5, '...', _totalPages);
            } else if (_currentPage >= _totalPages - 3) {
                pages.push(1, '...', _totalPages - 4, _totalPages - 3, _totalPages - 2, _totalPages - 1, _totalPages);
            } else {
                pages.push(1, '...', _currentPage - 1, _currentPage, _currentPage + 1, '...', _totalPages);
            }
        }
        return pages;
    };

    return (
        <nav aria-label="Navigasi Halaman" style={{ display: "flex", gap: "var(--space-2)" }}>
            <button 
                disabled={_currentPage <= 1} 
                onClick={() => onPageChange(_currentPage - 1)} 
                style={{ padding: "6px 12px", background: "#fff", border: "1px solid #E5E7EB", borderRadius: "4px", cursor: _currentPage <= 1 ? "not-allowed" : "pointer" }}
                aria-label="Halaman Sebelumnya"
            >
                &lt;
            </button>
            
            {getPageNumbers().map((p, index) => (
                p === '...' ? (
                    <span key={`ellipsis-${index}`} style={{ padding: "6px 12px", display: "flex", alignItems: "center", color: "var(--text-low-emphasis)" }} aria-hidden="true">...</span>
                ) : (
                    <button 
                        key={p}
                        onClick={() => onPageChange(p)}
                        aria-label={`Ke halaman ${p}`}
                        aria-current={_currentPage === p ? "page" : undefined}
                        style={{ 
                            padding: "6px 12px", 
                            background: _currentPage === p ? "var(--brand-primary-500)" : "#fff", 
                            color: _currentPage === p ? "white" : "var(--text-high-emphasis)", 
                            border: _currentPage === p ? "1px solid var(--brand-primary-500)" : "1px solid #E5E7EB", 
                            borderRadius: "4px", 
                            fontWeight: _currentPage === p ? "bold" : "normal",
                            cursor: _currentPage === p ? "default" : "pointer" 
                        }}
                    >
                        {p}
                    </button>
                )
            ))}
            
            <button 
                disabled={_currentPage >= _totalPages} 
                onClick={() => onPageChange(_currentPage + 1)} 
                style={{ padding: "6px 12px", background: "#fff", border: "1px solid #E5E7EB", borderRadius: "4px", cursor: _currentPage >= _totalPages ? "not-allowed" : "pointer" }}
                aria-label="Halaman Selanjutnya"
            >
                &gt;
            </button>
        </nav>
    );
}
