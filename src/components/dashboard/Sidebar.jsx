import React from 'react';
import { 
  LayoutDashboard, 
  GraduationCap, 
  ScanFace, 
  CalendarCheck, 
  BarChart3, 
  Settings, 
  LogOut, 
  X,
  ShieldCheck
} from 'lucide-react';

export default function Sidebar({ 
  activeTab, 
  onSelectTab, 
  onLogout, 
  isMobileOpen, 
  onCloseMobile 
}) {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'students', label: 'Student Management', icon: GraduationCap },
    { id: 'face-recognition', label: 'Face Recognition', icon: ScanFace },
    { id: 'attendance', label: 'Attendance Records', icon: CalendarCheck },
    { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleItemClick = (id) => {
    onSelectTab(id);
    if (onCloseMobile) onCloseMobile();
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
            <div className="flex items-center gap-3">
              {/* Green Logo Badge */}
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
            </div>

            {/* Mobile Close Button */}
            <button
              onClick={onCloseMobile}
              className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1.5">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Main Menu
            </div>
            {menuItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleItemClick(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-semibold transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-[#DCFCE7] text-[#16A34A] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F172A] hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`w-5 h-5 transition-transform ${isActive ? 'scale-105 stroke-[2.2]' : 'stroke-[1.8]'}`} />
                  <span>{item.label}</span>
                  {isActive && (
                    <div className="ml-auto w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Sidebar Footer / System Badge & Logout */}
        <div className="p-4 border-t border-[#E5E7EB] space-y-3">
          {/* Real-time Terminal Engine Status Badge */}
          <div className="p-3 rounded-xl bg-slate-50 border border-[#E5E7EB] flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] flex items-center justify-center text-[#16A34A] shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] animate-pulse" />
                <span className="text-xs font-bold text-[#0F172A] truncate">Terminals Online</span>
              </div>
              <p className="text-[10px] text-slate-400 font-medium truncate">AI Match Engine v4.2</p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={onLogout}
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
