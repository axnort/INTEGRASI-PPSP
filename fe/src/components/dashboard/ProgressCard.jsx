import React from 'react';
import './Dashboard.css';

const ProgressCard = ({
    title,
    icon = 'bi-speedometer2',
    labelLeft,
    labelRight,
    percentage,
    colorClass = 'bg-primary',
    bottomLeftLabel,
    bottomCenterLabel,
    bottomRightLabel
}) => {
    return (
        <div className="card shadow-sm border-0 mb-5 dash-progress-card">
            <div className="card-body p-4">
                <div className="d-flex justify-content-between align-items-center mb-3">
                    <h6 className="m-0 font-weight-bold text-dark">
                        <i className={`bi ${icon} me-2 text-primary`}></i>
                        {title}
                    </h6>
                    <span className="badge bg-light text-dark border p-2 shadow-sm">
                        {labelRight}
                    </span>
                </div>
                
                <div className="progress mt-4 dash-progress-container">
                    {/* Inline style for width is required to make the progress bar dynamic based on data */}
                    <div 
                        className={`progress-bar progress-bar-striped progress-bar-animated dash-progress-bar ${colorClass}`} 
                        role="progressbar" 
                        style={{ width: `${percentage}%` }} 
                        aria-valuenow={percentage} 
                        aria-valuemin="0" 
                        aria-valuemax="100"
                    >
                        <span className="fw-bold dash-progress-text">{percentage}%</span>
                    </div>
                </div>
                
                <div className="d-flex justify-content-between mt-3 text-muted small">
                    <span>
                        <i className="bi bi-circle-fill text-primary me-1" style={{ fontSize: '10px' }}></i> 
                        {bottomLeftLabel}
                    </span>
                    <span className="text-center d-none d-md-block opacity-75">
                        {bottomCenterLabel}
                    </span>
                    <span>
                        <i className="bi bi-flag-fill text-success me-1"></i> 
                        {bottomRightLabel}
                    </span>
                </div>
            </div>
        </div>
    );
};

export default ProgressCard;
