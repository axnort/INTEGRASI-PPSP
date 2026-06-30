import React from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';

function KepatuhanDonutChart({ title, data, color }) {
    // data format expected:
    // {
    //   sudah_membuat: { jumlah: 10, persentase: 80 },
    //   belum_membuat: { jumlah: 2, persentase: 20 }
    // }

    const sudah = data?.sudah_membuat || { jumlah: 0, persentase: 0 };
    const belum = data?.belum_membuat || { jumlah: 0, persentase: 0 };
    const total = sudah.jumlah + belum.jumlah;

    const chartData = [
        { name: 'Sudah', value: sudah.jumlah, color: color || '#3b82f6' }, // primary color
        { name: 'Belum', value: belum.jumlah, color: '#f1f5f9' }, // very light slate
    ];

    const percentage = sudah.persentase;

    const CustomTooltip = ({ active, payload }) => {
        if (active && payload && payload.length) {
            return (
                <div className="bg-white border border-slate-200 shadow-lg rounded-lg p-3 text-sm">
                    <p className="font-medium text-slate-800 m-0">{payload[0].name}</p>
                    <p className="text-slate-600 m-0">Jumlah: <span className="font-bold">{payload[0].value}</span></p>
                </div>
            );
        }
        return null;
    };

    return (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col items-center relative transition-all hover:shadow-md">
            <h4 className="text-slate-500 font-semibold text-sm uppercase tracking-wider mb-4 m-0 w-full text-center">
                {title}
            </h4>
            
            {total === 0 ? (
                <div className="h-[200px] flex items-center justify-center text-slate-400 text-sm">
                    Belum ada data
                </div>
            ) : (
                <div className="relative w-full h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                            <Pie
                                data={chartData}
                                cx="50%"
                                cy="50%"
                                innerRadius={60}
                                outerRadius={85}
                                stroke="none"
                                dataKey="value"
                                startAngle={90}
                                endAngle={-270}
                            >
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                    </ResponsiveContainer>
                    
                    {/* Center Text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-3xl font-bold text-slate-800" style={{ color: color }}>
                            {percentage}%
                        </span>
                    </div>
                </div>
            )}
            
            <div className="w-full mt-4 flex justify-center gap-4 text-xs font-medium">
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
                    <span className="text-slate-600">Sudah ({sudah.jumlah})</span>
                </div>
                <div className="flex items-center gap-1.5">
                    <div className="w-3 h-3 rounded-full bg-slate-100"></div>
                    <span className="text-slate-600">Belum ({belum.jumlah})</span>
                </div>
            </div>
        </div>
    );
}

export default KepatuhanDonutChart;
