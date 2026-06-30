import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts';

const CHART_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

const HorizontalBarChart = ({ data, formatRupiah }) => {
    return (
        <ResponsiveContainer width="99%" height={350}>
            <BarChart 
                data={data} 
                layout="vertical"
                margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
            >
                <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#f1f5f9" />
                <XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 10 }} tickFormatter={(value) => `Rp ${value / 1000000}jt`} />
                <YAxis 
                    type="category" 
                    dataKey="label" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#475569', fontSize: 10, fontWeight: 500 }}
                    width={120}
                    tickFormatter={(value) => value.length > 25 ? value.substring(0, 25) + '...' : value}
                />
                <Tooltip 
                    contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                        maxWidth: '280px',
                        whiteSpace: 'normal',
                        lineHeight: '1.4'
                    }}
                    itemStyle={{ fontSize: '13px', fontWeight: 'bold', color: '#0f172a' }}
                    labelStyle={{ fontSize: '12px', marginBottom: '8px', color: '#64748b' }}
                    formatter={(value) => formatRupiah(value)} 
                    cursor={{ fill: '#f1f5f9' }} 
                />
                <Bar 
                    name="Total" 
                    dataKey="value" 
                    radius={[0, 8, 8, 0]} 
                    barSize={18}
                    activeBar={{ fillOpacity: 0.6, strokeWidth: 1 }}
                >
                    {data.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                    ))}
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
};

export default HorizontalBarChart;
