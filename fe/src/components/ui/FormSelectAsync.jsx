import React from 'react';
import AsyncSelect from 'react-select/async';

const FormSelectAsync = ({ 
    label, 
    value, 
    onChange, 
    loadOptions, 
    error, 
    placeholder = "-- Cari dan Pilih --", 
    disabled, 
    required,
    maxMenuHeight = 200
}) => {
    // Custom styles for react-select to match Bootstrap/Modern Flat UI
    const customStyles = {
        control: (base, state) => ({
            ...base,
            borderRadius: '8px',
            borderColor: error ? '#dc3545' : (state.isFocused ? '#86b7fe' : '#dee2e6'),
            boxShadow: state.isFocused ? (error ? '0 0 0 0.25rem rgba(220, 53, 69, 0.25)' : '0 0 0 0.25rem rgba(13, 110, 253, 0.25)') : 'none',
            '&:hover': {
                borderColor: error ? '#dc3545' : '#86b7fe',
            },
            padding: '2px',
            fontSize: '14px',
            backgroundColor: disabled ? '#e9ecef' : '#fff',
        }),
        placeholder: (base) => ({
            ...base,
            color: '#6c757d',
        }),
        menu: (base) => ({
            ...base,
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            zIndex: 9999,
        }),
        option: (base, state) => ({
            ...base,
            backgroundColor: state.isSelected ? '#0d6efd' : (state.isFocused ? '#f8f9fa' : 'transparent'),
            color: state.isSelected ? '#fff' : '#212529',
            fontSize: '14px',
            '&:active': {
                backgroundColor: '#0d6efd',
                color: '#fff',
            }
        })
    };

    return (
        <div className="mb-3">
            {label && (
                <label className="form-label">
                    {label} {required && <span className="text-danger">*</span>}
                </label>
            )}
            <AsyncSelect
                cacheOptions
                defaultOptions
                loadOptions={loadOptions}
                value={value}
                onChange={onChange}
                isDisabled={disabled}
                placeholder={placeholder}
                styles={customStyles}
                maxMenuHeight={maxMenuHeight}
                classNamePrefix="react-select"
                isClearable
                noOptionsMessage={() => "Data tidak ditemukan"}
                loadingMessage={() => "Mencari..."}
            />
            {error && (
                <div className="d-block invalid-feedback" style={{ marginTop: '0.25rem' }}>
                    {Array.isArray(error) ? error[0] : error}
                </div>
            )}
        </div>
    );
};

export default FormSelectAsync;
