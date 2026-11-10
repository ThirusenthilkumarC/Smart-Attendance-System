import React from 'react';
import RecentAttendanceTable from './RecentAttendanceTable';
import { CalendarCheck, Download, Calendar } from 'lucide-react';

export default function AttendanceRecordsView({ records = [], searchQuery = '' }) {
  return (
    <div className="space-y-6">
      {/* View Header */}
      <div className="bg-white p-6 rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <CalendarCheck className="w-4 h-4" />
            </div>
            <h2 className="text-xl font-bold text-[#0F172A]">Attendance Records & Historical Logs</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Audit, verify, and export all biometric time stamps and classroom presence data
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button 
            type="button"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <Calendar className="w-4 h-4 text-slate-500" />
            <span>Select Date Range</span>
          </button>
          <button 
            type="button"
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all shadow-xs cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export Report</span>
          </button>
        </div>
      </div>

      {/* Main Records Table */}
      <RecentAttendanceTable records={records} searchQuery={searchQuery} />
    </div>
  );
}
