import React from 'react';

/**
 * FilterSelect - Dropdown filter kecil untuk header tabel
 *
 * @param {string} value - Nilai terpilih
 * @param {function} onChange - Callback saat berubah (menerima value string)
 * @param {Array} options - Array { value, label }
 * @param {string} placeholder - Label opsi pertama (semua)
 * @param {number} width - Lebar dropdown (default 150)
 */
const FilterSelect = ({ value, onChange, options = [], placeholder = '-- Semua --', width = 150 }) => {
    return (
        <select
            className="form-select form-select-sm"
            style={{ width: `${width}px` }}
            value={value}
            onChange={(e) => onChange(e.target.value)}
        >
            <option value="">{placeholder}</option>
            {options.map((opt) => (
                <option key={opt.value} value={opt.value}>
                    {opt.label}
                </option>
            ))}
        </select>
    );
};

export default FilterSelect;
