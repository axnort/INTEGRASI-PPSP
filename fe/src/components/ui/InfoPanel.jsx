import React from 'react';

/**
 * InfoPanel - Panel info ringkasan data (key-value pairs)
 *
 * @param {Array} items - Array of { label, value }
 * @param {string} variant - Variant alert (info, warning, success, danger)
 */
const InfoPanel = ({ items = [], variant = "info" }) => {
    if (!items || items.length === 0) return null;

    return (
        <div className={`alert alert-${variant} mb-3`}>
            {items.map((item, idx) => (
                <div key={idx} className="d-flex justify-content-between">
                    <strong>{item.label}:</strong>
                    <span className={item.bold ? 'fw-bold' : ''}>{item.value}</span>
                </div>
            ))}
        </div>
    );
};

export default InfoPanel;
