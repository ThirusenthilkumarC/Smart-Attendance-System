import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from '../components/layout/Sidebar';
import TopNavbar from '../components/layout/TopNavbar';

export default function DashboardLayout({ user, onLogout }) {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const location = useLocation();

  const getTitle = () => {
    switch (location.pathname) {
      case '/':
      case '/dashboard':
        return 'Dashboard';
      case '/students':
        return 'Student Management';
      case '/students/add':
        return 'Enroll New Student';
      case '/face-recognition':
        return 'Face Recognition Terminal';
      case '/attendance':
        return 'Attendance Records';
      case '/reports':
        return 'Reports & Analytics';
      case '/settings':
        return 'System Settings';
      default:
        return 'Smart Attendance';
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#0F172A] flex selection:bg-[#DCFCE7] selection:text-[#16A34A]">
      {/* Fixed Sidebar */}
      <Sidebar
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onLogout={onLogout}
      />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <TopNavbar
          title={getTitle()}
          searchQuery={globalSearch}
          onSearchChange={setGlobalSearch}
          onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          user={user}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet context={{ globalSearch, setGlobalSearch }} />
        </main>
      </div>
    </div>
  );
}
