import React, { forwardRef } from 'react';

/**
 * FormFileInput - Input file untuk form
 *
 * @param {string} label - Label input
 * @param {string} id - ID untuk element
 * @param {string} accept - MIME types yang diterima
 * @param {function} onChange - Callback saat file berubah
 * @param {string|Array} error - Error message
 * @param {string} helperText - Teks bantuan
 * @param {boolean} required - Wajib diisi
 */
const FormFileInput = forwardRef(({ label, id, accept, onChange, error, helperText, required, className = "", ...props }, ref) => {
    return (
        <div className="mb-3">
            {label && (
                <label className="form-label" htmlFor={id}>
                    {label} {required && <span className="text-danger">*</span>}
                </label>
            )}
            <input
                type="file"
                id={id}
                accept={accept}
                ref={ref}
                className={`form-control ${error ? 'is-invalid' : ''} ${className}`.trim()}
                onChange={onChange}
                {...props}
            />
            {helperText && !error && (
                <div className="form-text">{helperText}</div>
            )}
            {error && (
                <div className="invalid-feedback">{Array.isArray(error) ? error[0] : error}</div>
            )}
        </div>
    );
});

export default FormFileInput;
