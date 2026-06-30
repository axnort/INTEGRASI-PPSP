import React from 'react';

const SearchInput = ({ value, onChange, onSearch, placeholder = "Cari...", className = "" }) => {
    const handleKeyDown = (e) => {
        if (e.key === "Enter" && onSearch) {
            e.preventDefault();
            onSearch(value);
        }
    };

    return (
        <div className={`input-group input-group-sm ${className}`} style={{ width: "16rem" }}>
            <input
                type="search"
                className="form-control"
                placeholder={placeholder}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
            />
            <button
                type="button"
                className="input-group-text bg-primary text-white border-0"
                style={{ cursor: 'pointer' }}
                onClick={() => onSearch && onSearch(value)}
                aria-label="Cari"
            >
                <i className="bi bi-search"></i>
            </button>
        </div>
    );
};

SearchInput.isSearchInput = true;

export default SearchInput;
