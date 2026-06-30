import React from 'react';
import './Dashboard.css';

const ChartCard = ({ title, children, subtitle, height = 250 }) => {
    return (
        <div className="card shadow-sm border-0 h-100 dash-chart-card">
            <div className="card-body p-4 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-center mb-4">
                    <h6 className="m-0 font-weight-bold text-dark">{title}</h6>
                </div>
                {/* 
                  Inline style for height used to dynamically allocate size 
                  based on the specific chart requirements. 
                */}
                <div className="flex-fill d-flex align-items-center justify-content-center" style={{ width: '100%', height: height, minHeight: height, minWidth: 0 }}>
                    {children}
                </div>
                {subtitle && (
                    <div className="mt-3 text-center text-muted small px-2">
                        {subtitle}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ChartCard;
