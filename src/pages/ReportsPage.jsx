import React, { useState, useEffect } from 'react';
import AttendanceChart from '../components/dashboard/AttendanceChart';
import { attendanceService } from '../services/attendanceService';
import { reportsService } from '../services/reportsService';
import { 
  BarChart3, 
  Download, 
  Calendar, 
  Building2,
  Printer
} from 'lucide-react';

const DEFAULT_TODAY = new Date().toISOString().split('T')[0];

export default function ReportsPage() {
  const [weeklyData, setWeeklyData] = useState([]);
  const [deptStats, setDeptStats] = useState([]);
  const [dailyData, setDailyData] = useState(null);
  const [selectedDate, setSelectedDate] = useState(DEFAULT_TODAY);

  useEffect(() => {
    let isMounted = true;
    async function loadReports() {
      try {
        const [analyticsRes, dailyRes] = await Promise.all([
          attendanceService.getAnalytics(),
          reportsService.getDailyReport(selectedDate),
        ]);

        if (isMounted) {
          if (analyticsRes.success) {
            setWeeklyData(analyticsRes.weekly);
            setDeptStats(analyticsRes.departments);
          }
          if (dailyRes.success) {
            setDailyData(dailyRes);
          }
        }
      } catch (err) {
        console.error('Failed to load reports:', err);
      }
    }
    loadReports();
    return () => {
      isMounted = false;
    };
  }, [selectedDate]);

  const handleExportCSV = () => {
    const url = reportsService.getExportUrl({ start_date: selectedDate });
    window.open(url, '_blank');
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <BarChart3 className="w-4 h-4" />
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A]">
              Reports & Attendance Analytics
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Institutional attendance reports, departmental benchmarking, and export center.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={handlePrint}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <Printer className="w-4 h-4 text-slate-500" />
            <span>Print PDF</span>
          </button>

          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Date Filter for Daily Summary */}
      <div className="bg-white p-4 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-[#16A34A]" />
          <span className="text-xs font-bold text-[#0F172A]">Audit Specific Date:</span>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="px-3 py-1.5 text-xs font-semibold bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] focus:outline-none focus:border-[#22C55E] cursor-pointer"
          />
        </div>

        {dailyData?.summary && (
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <span className="text-slate-600">
              Total: <strong className="text-[#0F172A]">{dailyData.summary.total}</strong>
            </span>
            <span className="text-[#16A34A]">
              Present: <strong className="font-bold">{dailyData.summary.present}</strong>
            </span>
            <span className="text-amber-600">
              Late: <strong className="font-bold">{dailyData.summary.late}</strong>
            </span>
            <span className="text-rose-600">
              Absent: <strong className="font-bold">{dailyData.summary.absent}</strong>
            </span>
            <span className="px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] font-bold">
              Rate: {dailyData.summary.rate}
            </span>
          </div>
        )}
      </div>

      {/* Chart: Weekly Attendance Comparison */}
      <AttendanceChart weeklyData={weeklyData} />

      {/* Department-wise Attendance Performance */}
      <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Building2 className="w-5 h-5 text-[#16A34A]" />
          <h3 className="text-base font-bold text-[#0F172A]">
            Departmental Attendance Breakdown (Database Records)
          </h3>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-[#0F172A]">
            <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-[#E5E7EB]">
              <tr>
                <th className="px-6 py-3.5">Department Name</th>
                <th className="px-6 py-3.5">Total Enrolled</th>
                <th className="px-6 py-3.5">Present Today</th>
                <th className="px-6 py-3.5 text-right">Attendance Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E7EB]">
              {deptStats.length > 0 ? (
                deptStats.map((dept) => (
                  <tr key={dept.department} className="hover:bg-slate-50/70 transition-colors">
                    <td className="px-6 py-4 font-bold text-[#0F172A]">{dept.department}</td>
                    <td className="px-6 py-4 text-xs text-slate-600">{dept.total} Students</td>
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-[#0F172A]">{dept.presentToday}</td>
                    <td className="px-6 py-4 text-right">
                      <span className="inline-flex px-3 py-1 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30">
                        {dept.attendanceRate}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-slate-400">
                    Loading departmental records...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
