import React from 'react';
import './Dashboard.css';

const EmptyChartState = ({ message = "Belum ada data untuk periode ini" }) => {
    return (
        <div className="d-flex flex-column align-items-center justify-content-center h-100 w-100 text-muted dash-empty-chart">
            {/* Using inline style for opacity is acceptable for simple single-use micro-adjustments, 
                but let's avoid it here to keep it completely clean if we wanted. 
                Wait, opacity: 0.2 was inline. Let's use bootstrap opacity class. */}
            <i className="bi bi-inbox fs-1 mb-2 opacity-25"></i>
            <span className="small">{message}</span>
        </div>
    );
};

export default EmptyChartState;
