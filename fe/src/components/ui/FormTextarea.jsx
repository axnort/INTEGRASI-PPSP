import React from 'react';

const FormTextarea = ({ label, value, onChange, placeholder, error, name, disabled, helperText, required, rows = 3 }) => {
    return (
        <div className="mb-3">
            {label && (
                <label className="form-label">
                    {label} {required && <span className="text-danger">*</span>}
                </label>
            )}
            <textarea
                className={`form-control ${error ? 'is-invalid' : ''}`}
                value={value}
                onChange={onChange}
                placeholder={placeholder}
                name={name}
                disabled={disabled}
                rows={rows}
            />
            {helperText && !error && (
                <div className="form-text">{helperText}</div>
            )}
            {error && (
                <div className="invalid-feedback">{Array.isArray(error) ? error[0] : error}</div>
            )}
        </div>
    );
};

export default FormTextarea;
