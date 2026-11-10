import React, { useState } from 'react';
import { 
  CheckCircle2, 
  Clock, 
  XCircle, 
  ArrowUpDown, 
  Filter, 
  FileSpreadsheet,
  ScanFace
} from 'lucide-react';

export default function RecentAttendanceTable({ records = [], searchQuery = '' }) {
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Filter records based on both search query and status tab
  const filteredRecords = records.filter((student) => {
    const matchesSearch = 
      !searchQuery ||
      student.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.department.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.status.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = 
      statusFilter === 'ALL' || 
      student.status.toUpperCase() === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Present':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30">
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.5]" />
            Present
          </span>
        );
      case 'Late':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
            <Clock className="w-3.5 h-3.5 stroke-[2.5]" />
            Late
          </span>
        );
      case 'Absent':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
            <XCircle className="w-3.5 h-3.5 stroke-[2.5]" />
            Absent
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E5E7EB] shadow-xs overflow-hidden">
      {/* Table Top Controls & Filter Tabs */}
      <div className="p-5 sm:p-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
              <ScanFace className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
              Recent Attendance Logs
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time biometric facial recognition check-in entries
          </p>
        </div>

        {/* Filter Pills */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl bg-slate-50 p-1 border border-[#E5E7EB]">
            {['ALL', 'PRESENT', 'LATE', 'ABSENT'].map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-white text-[#16A34A] shadow-xs border border-[#E5E7EB]'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#E5E7EB] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#16A34A]" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm text-[#0F172A]">
          <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-500 border-b border-[#E5E7EB]">
            <tr>
              <th scope="col" className="px-6 py-3.5">
                <span className="flex items-center gap-1">
                  Student ID
                  <ArrowUpDown className="w-3 h-3 text-slate-400" />
                </span>
              </th>
              <th scope="col" className="px-6 py-3.5">Student Name</th>
              <th scope="col" className="px-6 py-3.5">Date</th>
              <th scope="col" className="px-6 py-3.5">Check-in Time</th>
              <th scope="col" className="px-6 py-3.5">Terminal / Camera</th>
              <th scope="col" className="px-6 py-3.5 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB]">
            {filteredRecords.length > 0 ? (
              filteredRecords.map((item) => (
                <tr 
                  key={item.id} 
                  className="hover:bg-slate-50/70 transition-colors group"
                >
                  {/* Student ID */}
                  <td className="px-6 py-4 whitespace-nowrap font-mono text-xs font-bold text-slate-600 group-hover:text-[#16A34A]">
                    {item.id}
                  </td>

                  {/* Student Name with Avatar & Department */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <img
                        src={item.avatar}
                        alt={item.name}
                        className="w-9 h-9 rounded-xl object-cover border border-[#E5E7EB]"
                      />
                      <div>
                        <span className="font-bold text-[#0F172A] block leading-tight">
                          {item.name}
                        </span>
                        <span className="text-xs text-slate-400 block">
                          {item.department}
                        </span>
                      </div>
                    </div>
                  </td>

                  {/* Date */}
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-600 font-medium">
                    {item.date}
                  </td>

                  {/* Check-in Time */}
                  <td className="px-6 py-4 whitespace-nowrap text-xs font-bold text-[#0F172A]">
                    {item.checkInTime}
                  </td>

                  {/* Terminal / Confidence */}
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-slate-500">
                    <span className="block font-medium">{item.terminal}</span>
                    {item.confidence !== '—' && (
                      <span className="text-[10px] text-[#16A34A] font-semibold">
                        Match Confidence: {item.confidence}
                      </span>
                    )}
                  </td>

                  {/* Status Badge */}
                  <td className="px-6 py-4 whitespace-nowrap text-right">
                    {getStatusBadge(item.status)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center">
                    <Filter className="w-8 h-8 text-slate-300 mb-2" />
                    <p className="text-sm font-semibold text-slate-600">No attendance records found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchQuery ? `No records matching "${searchQuery}"` : 'Try adjusting the active filters'}
                    </p>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Table Pagination Footer */}
      <div className="px-6 py-4 border-t border-[#E5E7EB] bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-2">
        <span>
          Showing <strong className="text-[#0F172A]">{filteredRecords.length}</strong> of{' '}
          <strong className="text-[#0F172A]">{records.length}</strong> recent entries
        </span>
        <div className="flex items-center gap-1">
          <button 
            type="button" 
            disabled 
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-slate-300 cursor-not-allowed font-medium"
          >
            Previous
          </button>
          <button 
            type="button" 
            className="px-3 py-1.5 rounded-lg border border-[#22C55E] bg-[#DCFCE7] text-[#16A34A] font-bold"
          >
            1
          </button>
          <button 
            type="button" 
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
          >
            2
          </button>
          <button 
            type="button" 
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white text-slate-600 hover:bg-slate-100 font-medium cursor-pointer"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
