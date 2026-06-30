import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const VerticalBarChart = ({ data, formatRupiah, barFill = "#10b981", name = "Total" }) => {
    return (
        <ResponsiveContainer width="99%" height={250}>
            <BarChart 
                data={data} 
                margin={{ top: 5, right: 20, left: 20, bottom: 5 }}
            >
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                    dataKey="label" 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#475569', fontSize: 11 }}
                    tickFormatter={(value) => value.length > 15 ? value.substring(0, 15) + '...' : value}
                />
                <YAxis 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fill: '#94a3b8', fontSize: 10 }} 
                    tickFormatter={(value) => `Rp ${value / 1000000}jt`} 
                />
                <Tooltip 
                    contentStyle={{ 
                        borderRadius: '12px', 
                        border: 'none', 
                        boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)',
                    }}
                    formatter={(value) => formatRupiah(value)} 
                    cursor={{ fill: '#f1f5f9' }} 
                />
                <Bar 
                    name={name} 
                    dataKey="value" 
                    radius={[4, 4, 0, 0]} 
                    barSize={30}
                    fill={barFill}
                    activeBar={{ fillOpacity: 0.8 }}
                />
            </BarChart>
        </ResponsiveContainer>
    );
};

export default VerticalBarChart;
