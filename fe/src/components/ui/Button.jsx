import React from 'react';

export default function Button({
    children,
    variant = 'primary',
    type = 'button',
    size = 'md',
    className = '',
    style = {},
    ...props
}) {
    const getVariantClass = () => {
        switch (variant) {
            case 'primary':
                return 'btn-primary';
            case 'secondary':
                return 'btn-secondary';
            case 'danger':
                return 'btn-danger';
            case 'outline':
                return 'text-body bg-neutral-secondary-medium box-border border border-default-medium hover:bg-neutral-tertiary-medium hover:text-heading focus:ring-4 focus:ring-neutral-tertiary shadow-xs font-medium leading-5 rounded-base text-sm px-4 py-2.5 focus:outline-none';
            default:
                return '';
        }
    };

    const getSizeStyles = () => {
        switch (size) {
            case 'sm':
                return "btn-sm";
            case 'lg':
                return "btn-lg";
            case 'md':
            default:
                return "";
        }
    };

    return (
        <button
            type={type}
            className={`btn ${getVariantClass()} ${getSizeStyles()} ${className}`.trim()}
            style={{ ...style }}
            {...props}
        >
            {children}
        </button>
    );
}
