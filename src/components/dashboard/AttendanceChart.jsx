import React, { useState } from 'react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid 
} from 'recharts';
import { Calendar, BarChart2 } from 'lucide-react';

// Custom sleek tooltip declared outside component to prevent re-creation during render
function CustomTooltip({ active, payload, label }) {
  if (active && payload && payload.length) {
    const total = payload.reduce((acc, curr) => acc + (curr.value || 0), 0);
    return (
      <div className="bg-white p-3.5 rounded-xl shadow-lg border border-[#E5E7EB] text-xs">
        <p className="font-bold text-[#0F172A] mb-2">{label} Attendance</p>
        <div className="space-y-1.5">
          {payload.map((entry, index) => (
            <div key={`item-${index}`} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span 
                  className="w-2.5 h-2.5 rounded-full" 
                  style={{ backgroundColor: entry.color }}
                />
                <span className="text-slate-500 capitalize">{entry.name}:</span>
              </div>
              <span className="font-bold text-[#0F172A]">{entry.value.toLocaleString()}</span>
            </div>
          ))}
          <div className="pt-2 border-t border-[#E5E7EB] flex justify-between font-bold text-[#0F172A]">
            <span>Total Tracked:</span>
            <span>{total.toLocaleString()}</span>
          </div>
        </div>
      </div>
    );
  }
  return null;
}

export default function AttendanceChart({ weeklyData }) {
  const [timeframe, setTimeframe] = useState('weekly');

  const data = weeklyData || [
    { day: 'Mon', present: 1310, late: 42, absent: 98 },
    { day: 'Tue', present: 1345, late: 35, absent: 70 },
    { day: 'Wed', present: 1320, late: 54, absent: 76 },
    { day: 'Thu', present: 1360, late: 32, absent: 58 },
    { day: 'Fri', present: 1328, late: 48, absent: 74 },
    { day: 'Sat', present: 890, late: 25, absent: 45 },
  ];

  return (
    <div className="p-5 sm:p-6 bg-white rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
      {/* Chart Card Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <BarChart2 className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Weekly Attendance Overview
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time biometric logs segmented by Present, Late, and Absent students
          </p>
        </div>

        {/* Timeframe & Legend Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Legend Items */}
          <div className="flex items-center gap-3 text-xs font-semibold mr-2">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E]" />
              Present
            </span>
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
              Late
            </span>
            <span className="flex items-center gap-1.5 text-slate-600">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
              Absent
            </span>
          </div>

          <div className="flex rounded-xl bg-slate-50 p-1 border border-[#E5E7EB]">
            <button
              type="button"
              onClick={() => setTimeframe('weekly')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                timeframe === 'weekly'
                  ? 'bg-white text-[#16A34A] shadow-xs border border-[#E5E7EB]'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => setTimeframe('monthly')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                timeframe === 'monthly'
                  ? 'bg-white text-[#16A34A] shadow-xs border border-[#E5E7EB]'
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              Previous
            </button>
          </div>
        </div>
      </div>

      {/* Chart Canvas */}
      <div className="w-full h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={data} 
            margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
            barGap={4}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F1F5F9" />
            <XAxis 
              dataKey="day" 
              tickLine={false} 
              axisLine={false} 
              tick={{ fill: '#64748B', fontSize: 12, fontWeight: 500 }}
            />
            <YAxis 
              tickLine={false} 
              axisLine={false} 
              tick={{ fill: '#64748B', fontSize: 12 }}
              domain={[0, 1600]}
            />
            <Tooltip content={<CustomTooltip />} />
            {/* Grouped Bars */}
            <Bar 
              name="Present"
              dataKey="present" 
              fill="#22C55E" 
              radius={[4, 4, 0, 0]} 
              maxBarSize={28}
            />
            <Bar 
              name="Late"
              dataKey="late" 
              fill="#F59E0B" 
              radius={[4, 4, 0, 0]} 
              maxBarSize={28}
            />
            <Bar 
              name="Absent"
              dataKey="absent" 
              fill="#F43F5E" 
              radius={[4, 4, 0, 0]} 
              maxBarSize={28}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Micro-insight footer */}
      <div className="pt-4 mt-2 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-400 gap-2">
        <div className="flex items-center gap-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>Peak attendance recorded on <strong>Thursday (1,360 students)</strong></span>
        </div>
        <span className="text-[#16A34A] font-semibold">
          98.6% Verification Precision
        </span>
      </div>
    </div>
  );
}
