import React from 'react';
import AttendanceChart from './AttendanceChart';
import { BarChart3, Download } from 'lucide-react';

export default function ReportsView({ weeklyData }) {
  const departments = [
    { name: 'Computer Science', total: 420, presentRate: '96.2%', status: 'Excellent' },
    { name: 'Electrical Engineering', total: 340, presentRate: '93.5%', status: 'Good' },
    { name: 'Mechanical Engineering', total: 310, presentRate: '88.4%', status: 'Average' },
    { name: 'Information Technology', total: 220, presentRate: '95.1%', status: 'Excellent' },
    { name: 'Civil Engineering', total: 160, presentRate: '86.0%', status: 'Needs Review' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">Reports & Attendance Analytics</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Department-level benchmarking, absenteeism warnings, and compliance metrics
          </p>
        </div>

        <button 
          type="button"
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all shadow-xs cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Download Executive PDF</span>
        </button>
      </div>

      {/* Chart */}
      <AttendanceChart weeklyData={weeklyData} />

      {/* Department Breakdown */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs">
        <h3 className="text-base font-bold text-[#0F172A] mb-4">
          Departmental Attendance Performance
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#0F172A]">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-3">Department</th>
                <th className="px-6 py-3">Total Students</th>
                <th className="px-6 py-3">Attendance Rate</th>
                <th className="px-6 py-3 text-right">Performance Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {departments.map((dept) => (
                <tr key={dept.name} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-6 py-4 font-semibold text-[#0F172A]">{dept.name}</td>
                  <td className="px-6 py-4 text-xs text-slate-600">{dept.total}</td>
                  <td className="px-6 py-4 font-bold text-[#16A34A]">{dept.presentRate}</td>
                  <td className="px-6 py-4 text-right">
                    <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      dept.status === 'Excellent'
                        ? 'bg-[#DCFCE7] text-[#16A34A]'
                        : dept.status === 'Good'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}>
                      {dept.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
