import React from 'react';

const FormInput = ({ label, type = "text", value, onChange, placeholder, error, name, disabled, helperText, required, min, max, step, prefix, datalistId, datalistOptions, inputMode, maxLength, wrapperClassName = "mb-3" }) => {
    const inputEl = (
        <input
            type={type}
            className={`form-control ${error ? 'is-invalid' : ''}`}
            value={value}
            onChange={onChange}
            placeholder={placeholder}
            name={name}
            disabled={disabled}
            min={min}
            max={max}
            step={step}
            inputMode={inputMode}
            maxLength={maxLength}
            list={datalistId}
        />
    );

    return (
        <div className={wrapperClassName}>
            {label && (
                <label className="form-label">
                    {label} {required && <span className="text-danger">*</span>}
                </label>
            )}
            {prefix ? (
                <div className="input-group">
                    <span className="input-group-text">{prefix}</span>
                    {inputEl}
                    {error && (
                        <div className="invalid-feedback">{Array.isArray(error) ? error[0] : error}</div>
                    )}
                </div>
            ) : (
                <>
                    {inputEl}
                    {error && (
                        <div className="invalid-feedback">{Array.isArray(error) ? error[0] : error}</div>
                    )}
                </>
            )}
            {datalistId && datalistOptions && (
                <datalist id={datalistId}>
                    {datalistOptions.map((opt, i) => (
                        <option key={i} value={opt.value} label={opt.label} />
                    ))}
                </datalist>
            )}
            {helperText && !error && (
                <div className="form-text text-warning">{helperText}</div>
            )}
        </div>
    );
};

export default FormInput;
