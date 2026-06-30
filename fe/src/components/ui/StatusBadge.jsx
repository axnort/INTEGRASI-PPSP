import React from 'react';

/**
 * StatusBadge - Badge status reusable (Aktif/Tidak Aktif)
 * 
 * @param {boolean} active - Apakah status aktif
 * @param {string} activeText - Teks saat aktif (default: "Aktif")
 * @param {string} inactiveText - Teks saat tidak aktif (default: "Tidak Aktif")
 */
const StatusBadge = ({ active, activeText = 'Aktif', inactiveText = 'Tidak Aktif' }) => {
    return (
        <span className={`badge ${active ? 'text-bg-success' : 'text-bg-secondary'}`}>
            {active ? activeText : inactiveText}
        </span>
    );
};

export default StatusBadge;
