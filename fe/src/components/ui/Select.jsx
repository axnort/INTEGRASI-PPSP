import React from 'react';

export default function Select({
    label,
    required = false,
    error,
    className = '',
    containerClassName = '',
    children,
    id,
    ...props
}) {
    const selectEl = (
        <select
            id={id}
            className={`form-select adminlte-select ${className}`.trim()}
            required={required}
            {...props}
        >
            {children}
        </select>
    );

    // If it's a form input (has error, or has id/label for block forms), layout it like standard form inputs
    if (error || id) {
        return (
            <div className={containerClassName}>
                {label && (
                    <label className="text-body-small" style={{ fontWeight: 600, display: "block", marginBottom: "4px" }} htmlFor={id}>
                        {label} {required && <span style={{ color: "red" }}>*</span>}
                    </label>
                )}
                {selectEl}
                {error && (
                    <div className="text-caption" style={{ color: "var(--error)", marginTop: "4px" }}>
                        {error}
                    </div>
                )}
            </div>
        );
    }

    if (label) {
        return (
            <label className={`adminlte-filter ${containerClassName}`.trim()}>
                <span>{label}</span>
                {selectEl}
            </label>
        );
    }

    return selectEl;
}

