import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  GraduationCap, 
  ScanFace, 
  CalendarCheck, 
  BarChart3, 
  Settings, 
  LogOut, 
  X,
  ShieldCheck,
  UserPlus
} from 'lucide-react';

export default function Sidebar({ isMobileOpen, onCloseMobile, onLogout }) {
  const navigate = useNavigate();

  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/students', label: 'Student Management', icon: GraduationCap },
    { to: '/face-recognition', label: 'Face Recognition', icon: ScanFace },
    { to: '/attendance', label: 'Attendance Records', icon: CalendarCheck },
    { to: '/reports', label: 'Reports & Analytics', icon: BarChart3 },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const handleLogoutClick = () => {
    if (onLogout) {
      onLogout();
    } else {
      localStorage.removeItem('faceattend_token');
      sessionStorage.removeItem('faceattend_token');
      navigate('/login');
    }
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isMobileOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-40 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r border-[#E5E7EB] flex flex-col justify-between transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Header / Branding */}
        <div>
          <div className="h-18 px-6 border-b border-[#E5E7EB] flex items-center justify-between">
            <NavLink to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#22C55E] flex items-center justify-center text-white shadow-sm shadow-[#22C55E]/30">
                <ScanFace className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div>
                <span className="text-base font-extrabold tracking-tight text-[#0F172A] block leading-tight">
                  Smart<span className="text-[#22C55E]">Attendance</span>
                </span>
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#16A34A] block">
                  Biometric Cloud
                </span>
              </div>
            </NavLink>

            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Quick Action: Register Student */}
          <div className="p-4 pb-2">
            <NavLink
              to="/students/add"
              onClick={onCloseMobile}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl text-xs font-bold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all shadow-sm shadow-[#22C55E]/20"
            >
              <UserPlus className="w-4 h-4" />
              <span>Enroll New Student</span>
            </NavLink>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 pt-1 space-y-1">
            <div className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Navigation
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={onCloseMobile}
                  className={({ isActive }) =>
                    `w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-all duration-200 ${
                      isActive
                        ? 'bg-[#DCFCE7] text-[#16A34A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-105 stroke-[2.2]' : 'stroke-[1.8]'}`} />
                      <span>{item.label}</span>
                      {isActive && (
                        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer / Telemetry & Logout */}
        <div className="p-4 border-t border-[#E5E7EB] space-y-3">
          <div className="p-3 rounded-xl bg-slate-50 border border-[#E5E7EB] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] flex items-center justify-center text-[#16A34A] shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                <span className="text-xs font-bold text-[#0F172A] truncate">Biometric Engine</span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium truncate">OpenCV Neural Sync</p>
            </div>
          </div>

          <button
            onClick={handleLogoutClick}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4 stroke-[2]" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}
