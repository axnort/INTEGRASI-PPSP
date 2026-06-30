import React from 'react';

export default function Input({
    label,
    required = false,
    error,
    type = 'text',
    className = '',
    containerClassName = '',
    id,
    ...props
}) {
    return (
        <div className={containerClassName}>
            {label && (
                <label className="text-body-small" style={{ fontWeight: 600, display: "block", marginBottom: "4px" }} htmlFor={id}>
                    {label} {required && <span style={{ color: "red" }}>*</span>}
                </label>
            )}
            {type === 'textarea' ? (
                <textarea
                    id={id}
                    className={`input-field ${className}`.trim()}
                    required={required}
                    {...props}
                />
            ) : (
                <input
                    id={id}
                    type={type}
                    className={`input-field ${className}`.trim()}
                    required={required}
                    {...props}
                />
            )}
            {error && (
                <div className="text-caption" style={{ color: "var(--error)", marginTop: "4px" }}>
                    {error}
                </div>
            )}

        </div>
    );
}
