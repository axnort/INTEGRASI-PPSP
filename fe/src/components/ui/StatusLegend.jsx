import React from 'react';

/**
 * StatusLegend - Panel keterangan status dengan badge warna
 *
 * @param {string} title - Judul panel (default: "Keterangan Status")
 * @param {Array} items - Array { label, variant, description }
 */
const StatusLegend = ({ title = 'Keterangan Status', items = [] }) => {
    return (
        <div className="alert alert-light border shadow-sm mb-4">
            <h6 className="alert-heading mb-2 fw-bold">
                <i className="bi bi-info-circle me-2"></i>{title}
            </h6>
            <div className="d-flex flex-wrap gap-3 small">
                {items.map((item, idx) => {
                    const isWhiteText = ['warning', 'info'].includes(item.variant);
                    // Use !text-white to ensure Tailwind overrides any Bootstrap !important rules
                    const badgeClass = item.className || (isWhiteText ? `bg-${item.variant} text-white !text-white` : `text-bg-${item.variant}`);
                    
                    return (
                        <div key={idx} className="d-flex align-items-center">
                            <span className={`badge ${badgeClass} me-2`}>
                                {item.label}
                            </span>
                            <span className="text-muted">{item.description}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
};

export default StatusLegend;
