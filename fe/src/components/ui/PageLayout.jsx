import React from 'react';

export const PageRow = ({ children, className = "" }) => {
    return (
        <div className={`row ${className}`.trim()}>
            {children}
        </div>
    );
};

export const PageCol = ({ children, size = 6, className = "" }) => {
    return (
        <div className={`col-${size} ${className}`.trim()}>
            {children}
        </div>
    );
};
