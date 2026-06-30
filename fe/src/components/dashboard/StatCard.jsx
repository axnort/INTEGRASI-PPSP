import React from 'react';
import './Dashboard.css';

const StatCard = ({
    title,
    value,
    subtitle,
    icon,
    subtitleIcon,
    subtitleIconColorClass = '',
    topBorderColor,
    textColorClass = 'text-primary',
    hoverable = false,
    onClick,
    tooltip = ''
}) => {
    // Note: We use style={{ borderTop: ... }} only for dynamic color hex codes.
    // CSS classes are used for all other styling.
    const cardClass = `card shadow-sm border-0 h-100 dash-card ${hoverable ? 'dash-hoverable mb-4' : 'mb-4'}`;
    
    // We only use inline style here because topBorderColor can be a dynamic hex code (e.g. from props)
    // which cannot be easily pre-compiled in CSS without CSS variables.
    const cardStyle = topBorderColor ? { borderTop: `4px solid ${topBorderColor}` } : {};

    return (
        <div className={cardClass} style={cardStyle} onClick={onClick}>
            <div className="card-body p-4">
                {hoverable ? (
                    <div className="d-flex justify-content-between align-items-center">
                        <div>
                            <h6 className="card-title text-uppercase text-muted mb-1" style={/* Needed for smaller text in hoverable card */ { fontSize: '0.8rem' }}>{title}</h6>
                            <h3 className={`mb-0 ${textColorClass}`}>{value}</h3>
                        </div>
                        {icon && <i className={`bi ${icon} fs-1 opacity-50 ${textColorClass}`}></i>}
                    </div>
                ) : (
                    <>
                        <div className="text-muted small fw-bold text-uppercase mb-2">{title}</div>
                        <div className={`h4 fw-bold ${textColorClass} mb-0 text-truncate`} title={tooltip || (typeof value === 'string' ? value : '')}>
                            {value}
                        </div>
                        {subtitle && (
                            <div className="mt-2 small text-muted" title={tooltip}>
                                {subtitleIcon && <i className={`bi ${subtitleIcon} me-1 ${subtitleIconColorClass}`}></i>}
                                {subtitle}
                            </div>
                        )}
                    </>
                )}
            </div>
        </div>
    );
};

export default StatCard;
