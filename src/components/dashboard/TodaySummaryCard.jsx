import React from 'react';
import { CheckCircle2, Clock, XCircle, ArrowUpRight, Zap } from 'lucide-react';

export default function TodaySummaryCard({ stats }) {
  const present = stats?.presentToday || 1328;
  const absent = stats?.absentToday || 74;
  const late = stats?.lateToday || 48;
  const total = stats?.totalStudents || (present + absent + late);

  const presentPct = ((present / total) * 100).toFixed(1);
  const latePct = ((late / total) * 100).toFixed(1);
  const absentPct = ((absent / total) * 100).toFixed(1);

  return (
    <div className="p-5 sm:p-6 bg-white rounded-2xl border border-[#E5E7EB] shadow-xs flex flex-col justify-between">
      {/* Header */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] animate-pulse" />
              <h2 className="text-base sm:text-lg font-bold text-[#0F172A]">
                Today's Attendance
              </h2>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Live biometric session progress
            </p>
          </div>

          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/30 flex items-center gap-1">
            <Zap className="w-3 h-3 text-[#16A34A]" />
            Live Sync
          </span>
        </div>

        {/* Big Overall Percentage */}
        <div className="my-5 flex items-baseline justify-between">
          <div>
            <span className="text-3xl sm:text-4xl font-extrabold text-[#0F172A] tracking-tight">
              {presentPct}%
            </span>
            <span className="ml-2 text-xs text-slate-400 font-medium">
              present today
            </span>
          </div>

          <div className="text-right">
            <span className="text-xs font-bold text-[#16A34A] flex items-center gap-0.5 justify-end">
              <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
              +1.8%
            </span>
            <span className="text-[11px] text-slate-400">vs yesterday</span>
          </div>
        </div>

        {/* Multi-Segment Stacked Progress Bar */}
        <div className="space-y-1.5 mb-6">
          <div className="w-full h-3 rounded-full bg-slate-100 flex overflow-hidden p-0.5">
            <div 
              style={{ width: `${presentPct}%` }}
              className="bg-[#22C55E] h-full rounded-l-full transition-all duration-500"
              title={`Present: ${present} (${presentPct}%)`}
            />
            <div 
              style={{ width: `${latePct}%` }}
              className="bg-[#F59E0B] h-full transition-all duration-500"
              title={`Late: ${late} (${latePct}%)`}
            />
            <div 
              style={{ width: `${absentPct}%` }}
              className="bg-[#F43F5E] h-full rounded-r-full transition-all duration-500"
              title={`Absent: ${absent} (${absentPct}%)`}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-400 font-medium">
            <span>0%</span>
            <span>Target: 90%</span>
            <span>100%</span>
          </div>
        </div>

        {/* Detailed Breakdown Counters */}
        <div className="space-y-3">
          {/* Present */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-[#E5E7EB]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#0F172A] block leading-tight">Present</span>
                <span className="text-[10px] text-slate-400">Marked on time</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-sm font-extrabold text-[#0F172A] block leading-tight">
                {present.toLocaleString()}
              </span>
              <span className="text-[11px] font-semibold text-[#16A34A]">{presentPct}%</span>
            </div>
          </div>

          {/* Late */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-[#E5E7EB]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#0F172A] block leading-tight">Late Arrival</span>
                <span className="text-[10px] text-slate-400">After 09:00 AM</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-sm font-extrabold text-[#0F172A] block leading-tight">
                {late.toLocaleString()}
              </span>
              <span className="text-[11px] font-semibold text-amber-600">{latePct}%</span>
            </div>
          </div>

          {/* Absent */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-[#E5E7EB]">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center">
                <XCircle className="w-4 h-4 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-xs font-bold text-[#0F172A] block leading-tight">Absent</span>
                <span className="text-[10px] text-slate-400">No punch record</span>
              </div>
            </div>
            <div className="text-right">
              <span className="text-sm font-extrabold text-[#0F172A] block leading-tight">
                {absent.toLocaleString()}
              </span>
              <span className="text-[11px] font-semibold text-rose-600">{absentPct}%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Target Status Footer */}
      <div className="mt-5 pt-4 border-t border-[#E5E7EB] flex items-center justify-between text-xs">
        <span className="text-slate-400">Total Enrolled:</span>
        <span className="font-extrabold text-[#0F172A]">{total.toLocaleString()} Students</span>
      </div>
    </div>
  );
}
