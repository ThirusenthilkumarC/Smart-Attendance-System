import React, { useState, useEffect } from 'react';
import { NavLink, useOutletContext } from 'react-router-dom';
import StatCards from '../components/dashboard/StatCards';
import AttendanceChart from '../components/dashboard/AttendanceChart';
import TodaySummaryCard from '../components/dashboard/TodaySummaryCard';
import RecentAttendanceTable from '../components/dashboard/RecentAttendanceTable';
import { attendanceService } from '../services/attendanceService';
import { 
  ScanFace, 
  UserPlus, 
  FileSpreadsheet, 
  RefreshCw, 
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ArrowRight
} from 'lucide-react';

export default function DashboardPage() {
  const { globalSearch } = useOutletContext() || {};
  const [stats, setStats] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [recentRecords, setRecentRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = async () => {
    try {
      const [statsRes, analyticsRes, recentRes] = await Promise.all([
        attendanceService.getDashboardStats(),
        attendanceService.getAnalytics(),
        attendanceService.getRecentAttendance(),
      ]);

      if (statsRes.success) {
        setStats(statsRes.data);
      }
      if (analyticsRes.success) {
        setWeeklyData(analyticsRes.weekly);
      }
      if (recentRes.success) {
        setRecentRecords(recentRes.data);
      }
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  return (
    <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
      {/* Top Banner: Welcome & Quick Action Bar */}
      <div className="bg-white p-6 rounded-3xl border border-[#E5E7EB] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] animate-pulse" />
            <span className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Live Terminal Network Active
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] mt-1">
            Smart Attendance Management Center
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time biometric facial recognition attendance streaming from terminal edge nodes.
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="p-2.5 rounded-xl border border-[#E5E7EB] text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
            title="Refresh database stats"
            aria-label="Refresh database stats"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin text-[#16A34A]' : ''}`} />
          </button>

          <NavLink
            to="/face-recognition"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] shadow-md shadow-[#22C55E]/20 transition-all cursor-pointer"
          >
            <ScanFace className="w-4 h-4" />
            <span>Open Face Scanner</span>
          </NavLink>

          <NavLink
            to="/students/add"
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold text-[#0F172A] bg-slate-50 hover:bg-slate-100 border border-[#E5E7EB] transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#16A34A]" />
            <span>Add Student</span>
          </NavLink>
        </div>
      </div>

      {/* 1. Statistics Cards */}
      <StatCards stats={stats} />

      {/* 2. Charts & Live Summary Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Attendance Overview (Recharts) */}
        <div className="lg:col-span-8">
          <AttendanceChart weeklyData={weeklyData} />
        </div>

        {/* Today's Attendance Progress Summary */}
        <div className="lg:col-span-4">
          <TodaySummaryCard stats={stats} />
        </div>
      </div>

      {/* 3. Recent Attendance Table */}
      <RecentAttendanceTable
        records={recentRecords}
        searchQuery={globalSearch}
      />
    </div>
  );
}
