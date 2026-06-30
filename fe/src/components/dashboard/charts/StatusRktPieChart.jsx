import React from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const StatusRktPieChart = ({ data, tooltipFormatter = (value) => value }) => {
    return (
        <ResponsiveContainer width="99%" height={250}>
            <PieChart>
                <Pie
                    data={data}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={85}
                    paddingAngle={8}
                    dataKey="value"
                    nameKey="label"
                >
                    {data && data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                </Pie>
                <Tooltip formatter={tooltipFormatter} />
                <Legend verticalAlign="bottom" align="center" iconType="circle" />
            </PieChart>
        </ResponsiveContainer>
    );
};

export default StatusRktPieChart;
