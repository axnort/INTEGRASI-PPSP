import React from 'react';

const FormSelect = ({ label, value, onChange, options = [], error, placeholder = "-- Pilih --", name, disabled, helperText, required, className = '', style = {}, wrapperClassName = 'mb-3' }) => {
    return (
        <div className={wrapperClassName}>
            {label && (
                <label className="form-label">
                    {label} {required && <span className="text-danger">*</span>}
                </label>
            )}
            <select
                className={`form-select ${error ? 'is-invalid' : ''} ${className}`}
                value={value}
                onChange={onChange}
                name={name}
                disabled={disabled}
                style={style}
            >
                {placeholder !== null && <option value="">{placeholder}</option>}
                {options.map((opt, i) => (
                    <option key={`${opt.value ?? ''}-${i}`} value={opt.value}>
                        {opt.label}
                    </option>
                ))}
            </select>
            {helperText && !error && (
                <div className="form-text">{helperText}</div>
            )}
            {error && (
                <div className="invalid-feedback">{Array.isArray(error) ? error[0] : error}</div>
            )}
        </div>
    );
};

export default FormSelect;

