import React from 'react';

export default function Badge({ 
    children, 
    variant = 'secondary', 
    icon, 
    className = '',
    style = {},
    ...props 
}) {
    // Map old variants to Bootstrap 5 / AdminLTE variants
    const bootstrapVariant = {
        default: 'secondary',
        success: 'success',
        danger: 'danger',
        warning: 'warning',
        info: 'info',
        primary: 'primary',
        secondary: 'secondary'
    }[variant] || variant;

    return (
        <span 
            className={`badge bg-${bootstrapVariant} ${className}`}
            style={style}
            {...props}
        >
            {icon && <i className={`bi ${icon}${children ? ' me-1' : ''}`}></i>}
            {children}
        </span>
    );
}
