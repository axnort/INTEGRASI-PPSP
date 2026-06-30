import React from 'react';

export function Table({ children, responsive = true, className = '', ...props }) {
    const tableEl = (
        <table className={`adminlte-table table-striped-even ${className}`.trim()} {...props}>
            {children}
        </table>
    );

    if (responsive) {
        return <div className="table-responsive">{tableEl}</div>;
    }
    return tableEl;
}

export function Thead({ children, ...props }) {
    return <thead {...props}>{children}</thead>;
}

export function Tbody({ children, ...props }) {
    return <tbody {...props}>{children}</tbody>;
}

export function Tr({ children, ...props }) {
    return <tr {...props}>{children}</tr>;
}

export function Td({ children, ...props }) {
    return <td {...props}>{children}</td>;
}

export function Th({ children, ...props }) {
    return <th {...props}>{children}</th>;
}

export function SortableTh({
    sortKey,
    currentSortKey,
    direction,
    onSort,
    children,
    className = '',
    style = {},
    ...props
}) {
    const isSorted = currentSortKey === sortKey;
    const icon = isSorted ? (direction === "asc" ? "^" : "v") : "<>";

    return (
        <th className={className} style={style} {...props}>
            <button
                type="button"
                className={`adminlte-sort-header ${isSorted ? "active" : ""}`}
                onClick={() => onSort(sortKey)}
                aria-label={`Urutkan berdasarkan ${children}`}
            >
                <span>{children}</span>
                <span className="adminlte-sort-icon" aria-hidden="true">{icon}</span>
            </button>
        </th>
    );
}
