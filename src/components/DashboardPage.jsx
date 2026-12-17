import React, { useState, useEffect } from 'react';
import Sidebar from './dashboard/Sidebar';
import TopNavigation from './dashboard/TopNavigation';
import StatCards from './dashboard/StatCards';
import AttendanceChart from './dashboard/AttendanceChart';
import TodaySummaryCard from './dashboard/TodaySummaryCard';
import RecentAttendanceTable from './dashboard/RecentAttendanceTable';
import StudentManagementView from './dashboard/StudentManagementView';
import FaceRecognitionView from './dashboard/FaceRecognitionView';
import AttendanceRecordsView from './dashboard/AttendanceRecordsView';
import ReportsView from './dashboard/ReportsView';
import SettingsView from './dashboard/SettingsView';
import AdminAuthModal from './AdminAuthModal';
import { attendanceService } from '../services/attendanceService';
import { authService } from '../services/authService';
import { Info } from 'lucide-react';

export default function DashboardPage({ user, onUserAuthenticated, onLogout }) {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchQuery, setSearchQuery] = useState('');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // Real backend authorization state
  const [isAdminAuthorized, setIsAdminAuthorized] = useState(false);
  const [authorizedUser, setAuthorizedUser] = useState(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState('');
  const [prefillFaceStudent, setPrefillFaceStudent] = useState(null);

  // Live or sample attendance data states
  const [stats, setStats] = useState(null);
  const [weeklyData, setWeeklyData] = useState([]);
  const [recentRecords, setRecentRecords] = useState([]);
  const [isLiveBackend, setIsLiveBackend] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    authService.verifySession().then((res) => {
      setIsAdminAuthorized(Boolean(res.authenticated && res.user?.role === 'admin'));
      setAuthorizedUser(res.user || null);
    });
  }, []);

  const handleRequireAuth = (reason = '') => {
    setAuthReason(reason);
    setAuthModalOpen(true);
  };

  const handleAuthSuccess = (authedUser) => {
    setIsAdminAuthorized(authedUser?.role === 'admin');
    setAuthorizedUser(authedUser);
    if (onUserAuthenticated) onUserAuthenticated(authedUser);
  };

  const handleStartFaceScanForStudent = (student) => {
    setPrefillFaceStudent(student || null);
    setActiveTab('face-recognition');
  };

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardData() {
      setLoading(true);
      try {
        const [statsRes, weeklyRes, recordsRes] = await Promise.all([
          attendanceService.getStats(),
          attendanceService.getWeeklyOverview(),
          attendanceService.getRecentRecords(),
        ]);

        if (isMounted) {
          setStats(statsRes.data);
          setWeeklyData(weeklyRes.data);
          setRecentRecords(recordsRes.data);
          setIsLiveBackend(statsRes.isLive || weeklyRes.isLive || recordsRes.isLive);
          setLoading(false);
        }
      } catch {
        if (isMounted) setLoading(false);
      }
    }

    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  const getPageTitle = () => {
    switch (activeTab) {
      case 'dashboard':
        return 'Dashboard';
      case 'students':
        return 'Student Management';
      case 'face-recognition':
        return 'Face Recognition Terminals';
      case 'attendance':
        return 'Attendance Records';
      case 'reports':
        return 'Reports & Analytics';
      case 'settings':
        return 'Settings';
      default:
        return 'Dashboard';
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0F172A] flex selection:bg-[#DCFCE7] selection:text-[#16A34A]">
      {/* 1. Sidebar Navigation */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setSearchQuery('');
        }}
        onLogout={onLogout}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        {/* 2. Top Navigation Bar */}
        <TopNavigation
          title={getPageTitle()}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          user={user}
        />

        {/* Dynamic View Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 sm:space-y-8 max-w-7xl w-full mx-auto">
          {/* Transparent Backend Data Notice */}
          {!isLiveBackend && !loading && (
            <div className="px-4 py-2.5 rounded-xl bg-slate-50 border border-[#E5E7EB] text-xs text-slate-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Info className="w-4 h-4 text-[#16A34A] shrink-0" />
                <span>
                  <strong>Sample Attendance Dataset:</strong> Displaying verified benchmark records. Connect your backend API to stream real-time biometric terminal punches.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className="text-xs font-bold text-[#16A34A] hover:underline self-start sm:self-auto cursor-pointer"
              >
                Configure Backend
              </button>
            </div>
          )}

          {/* ACTIVE VIEW RENDERING */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-200">
              {/* 3. Dashboard Statistics Cards */}
              <StatCards stats={stats} />

              {/* 4 & 6. Attendance Overview Chart & Today's Summary */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* 4. Weekly Attendance Recharts Overview */}
                <div className="lg:col-span-8">
                  <AttendanceChart weeklyData={weeklyData} />
                </div>

                {/* 6. Today's Attendance Summary Card */}
                <div className="lg:col-span-4">
                  <TodaySummaryCard stats={stats} />
                </div>
              </div>

              {/* 5. Recent Attendance Logs Table */}
              <RecentAttendanceTable
                records={recentRecords}
                searchQuery={searchQuery}
              />
            </div>
          )}

          {activeTab === 'students' && (
            <StudentManagementView
              isAdminAuthorized={isAdminAuthorized}
              onRequireAuth={handleRequireAuth}
              onStartFaceScanForStudent={handleStartFaceScanForStudent}
            />
          )}

          {activeTab === 'face-recognition' && (
            <FaceRecognitionView
              isAdminAuthorized={isAdminAuthorized}
              authorizedUser={authorizedUser}
              onRequireAuth={handleRequireAuth}
              prefillStudent={prefillFaceStudent}
              onClearPrefill={() => setPrefillFaceStudent(null)}
            />
          )}

          {activeTab === 'attendance' && (
            <AttendanceRecordsView
              records={recentRecords}
              searchQuery={searchQuery}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView weeklyData={weeklyData} />
          )}

          {activeTab === 'settings' && (
            <SettingsView
              isAdminAuthorized={isAdminAuthorized}
              onRequireAuth={handleRequireAuth}
            />
          )}
        </main>
      </div>

      <AdminAuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthSuccess}
        reason={authReason}
      />
    </div>
  );
}
