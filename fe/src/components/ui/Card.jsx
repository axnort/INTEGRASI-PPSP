import React from 'react';

export function Card({ children, className = '', ...props }) {
    return (
        <div className={`adminlte-card card ${className}`.trim()} {...props}>
            {children}
        </div>
    );
}

export function CardHeader({ children, className = '', ...props }) {
    return (
        <div className={`adminlte-card-header ${className}`.trim()} {...props}>
            {children}
        </div>
    );
}

export function CardTitle({ children, className = '', ...props }) {
    return (
        <h3 className={`adminlte-card-title ${className}`.trim()} {...props}>
            {children}
        </h3>
    );
}

export function CardBody({ children, className = '', ...props }) {
    return (
        <div className={`adminlte-card-body ${className}`.trim()} {...props}>
            {children}
        </div>
    );
}

export function CardFooter({ children, className = '', ...props }) {
    return (
        <div className={`adminlte-card-footer ${className}`.trim()} {...props}>
            {children}
        </div>
    );
}
