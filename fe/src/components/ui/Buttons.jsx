import React from 'react';

export const ButtonAdd = ({ onClick, label = "Tambah", className = "", title }) => (
    <button
        type="button"
        className={`btn btn-sm btn-primary ${className}`}
        onClick={(event) => {
            event.preventDefault();
            onClick?.(event);
        }}
        title={title || label}
        data-tooltip={title || label}
    >
        <i className="bi bi-plus-lg me-1"></i><span>{label}</span>
    </button>
);

export const ButtonEdit = ({ onClick, disabled = false, label = "Edit", className = "", title }) => {
    const tooltipText = disabled ? "Tidak bisa edit" : (title || label);
    return (
        <button className={`btn btn-sm btn-warning text-white ${className}`} onClick={onClick} disabled={disabled} title={tooltipText} data-tooltip={tooltipText}>
            <i className="bi bi-pencil-square me-1"></i><span>{label}</span>
        </button>
    );
};

export const ButtonDelete = ({ onClick, label = "Hapus", disabled = false, className = "", title }) => {
    const tooltipText = disabled ? "Tidak bisa hapus" : (title || label);
    return (
        <button className={`btn btn-sm btn-danger ${className}`} onClick={onClick} disabled={disabled} title={tooltipText} data-tooltip={tooltipText}>
            <i className="bi bi-trash me-1"></i><span>{label}</span>
        </button>
    );
};

export const ButtonExportExcel = ({ onClick, label = "Excel", className = "", title }) => (
    <button className={`btn btn-sm btn-success ${className}`} onClick={onClick} title={title || label} data-tooltip={title || label}>
        <i className="bi bi-file-earmark-excel me-1"></i><span>{label}</span>
    </button>
);
ButtonExportExcel.isExportButton = true;

export const ButtonExportPdf = ({ onClick, label = "PDF", className = "", title }) => (
    <button className={`btn btn-sm btn-danger ${className}`} onClick={onClick} title={title || label} data-tooltip={title || label}>
        <i className="bi bi-file-earmark-pdf me-1"></i><span>{label}</span>
    </button>
);
ButtonExportPdf.isExportButton = true;

export const ButtonLocked = ({ label = "Terkunci", title = "Sudah dievaluasi / disetujui" }) => (
    <span className="badge text-bg-secondary d-inline-flex align-items-center gap-1 p-2" title={title} data-tooltip={title} style={{ borderRadius: '8px' }}>
        <i className="bi bi-lock-fill"></i><span>{label}</span>
    </span>
);

export const BadgePaid = ({ title = "Sudah lunas" }) => (
    <span className="text-success" title={title} data-tooltip={title}>
        <i className="bi bi-check-circle-fill"></i>
    </span>
);

export const ButtonPay = ({ onClick, label = "Bayar", className = "", title }) => (
    <button className={`btn btn-sm btn-primary ${className}`} onClick={onClick} title={title || label} data-tooltip={title || label}>
        <i className="bi bi-wallet2 me-1"></i><span>{label}</span>
    </button>
);

export const ButtonView = ({ onClick, label = "Lihat", title = "", className = "" }) => (
    <button className={`btn btn-sm btn-info text-white ${className}`} onClick={onClick} title={title || label} data-tooltip={title || label}>
        <i className="bi bi-eye me-1"></i><span>{label}</span>
    </button>
);

export const ButtonManage = ({ onClick, label = "Atur", title = "", className = "" }) => (
    <button className={`btn btn-sm btn-primary ${className}`} onClick={onClick} title={title || label} data-tooltip={title || label}>
        <i className="bi bi-gear-fill"></i><span>{label}</span>
    </button>
);

export const ActionGroup = ({ children }) => (
    <div className="d-inline-flex justify-content-center align-items-center gap-2 action-group">
        <style>{`
            .action-group .btn, .action-group .badge {
                min-width: 32px;
                height: 32px;
                padding: 0;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                border-radius: 8px;
                transition: transform 0.2s, box-shadow 0.2s;
                position: relative;
            }
            .action-group .btn span {
                display: none;
            }
            .action-group .btn i {
                margin: 0 !important;
                padding: 0 !important;
                line-height: 1;
                font-size: 1.1rem;
            }
            /* Custom CSS Tooltip */
            .action-group .btn::after, .action-group .badge::after {
                content: attr(data-tooltip);
                position: absolute;
                bottom: 100%;
                left: 50%;
                transform: translateX(-50%) translateY(0);
                background-color: rgba(33, 37, 41, 0.9);
                color: #fff;
                padding: 4px 8px;
                border-radius: 4px;
                font-size: 11px;
                font-weight: 500;
                white-space: nowrap;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.2s ease, transform 0.2s ease;
                pointer-events: none;
                z-index: 1000;
                box-shadow: 0 2px 4px rgba(0,0,0,0.1);
            }
            .action-group .btn:hover::after, .action-group .badge:hover::after {
                opacity: 1;
                visibility: visible;
                transform: translateX(-50%) translateY(-6px);
            }
            /* Arrow for tooltip */
            .action-group .btn::before, .action-group .badge::before {
                content: '';
                position: absolute;
                bottom: 100%;
                left: 50%;
                transform: translateX(-50%) translateY(4px);
                border-width: 4px;
                border-style: solid;
                border-color: rgba(33, 37, 41, 0.9) transparent transparent transparent;
                opacity: 0;
                visibility: hidden;
                transition: opacity 0.2s ease, transform 0.2s ease;
                pointer-events: none;
                z-index: 1000;
            }
            .action-group .btn:hover::before, .action-group .badge:hover::before {
                opacity: 1;
                visibility: visible;
                transform: translateX(-50%) translateY(-2px);
            }
            .action-group .btn:not(:disabled):hover {
                transform: translateY(-2px);
                box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            }
            .action-group .btn:disabled {
                pointer-events: auto !important;
                cursor: not-allowed;
            }
            .action-group .btn span, .action-group .badge span {
                display: none;
            }
            .action-group .btn i, .action-group .badge i {
                margin: 0 !important;
            }
        `}</style>
        {children}
    </div>
);
