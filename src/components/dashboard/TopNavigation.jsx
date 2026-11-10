import React, { useState } from 'react';
import { 
  Search, 
  Bell, 
  Menu, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  X,
  ChevronDown
} from 'lucide-react';

const CURRENT_FORMATTED_DATE = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  year: 'numeric'
}).format(new Date());

export default function TopNavigation({ 
  title = 'Dashboard', 
  searchQuery, 
  onSearchChange, 
  onOpenMobileSidebar,
  user
}) {
  const [showNotifications, setShowNotifications] = useState(false);

  const mockNotifications = [
    {
      id: 1,
      title: 'Biometric Batch Synced',
      description: '142 attendance records uploaded from Terminal 01',
      time: '2 mins ago',
      unread: true,
    },
    {
      id: 2,
      title: 'Late Check-in Detected',
      description: 'Devin Vance checked in 18 minutes past threshold',
      time: '42 mins ago',
      unread: true,
    },
    {
      id: 3,
      title: 'System Health Check',
      description: 'All 18 camera terminals operating at 99.8% precision',
      time: '2 hours ago',
      unread: false,
    },
  ];

  return (
    <header className="h-18 px-4 sm:px-6 lg:px-8 bg-white border-b border-[#E5E7EB] sticky top-0 z-30 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu Toggle & Page Title */}
      <div className="flex items-center gap-3 sm:gap-4 min-w-0">
        <button
          onClick={onOpenMobileSidebar}
          className="lg:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] transition-colors cursor-pointer"
          aria-label="Open sidebar menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F172A] tracking-tight truncate">
            {title}
          </h1>
        </div>
      </div>

      {/* Middle: Working Search Bar */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-4">
        <div className="relative w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search student name, ID, or status..."
            className="w-full pl-10 pr-9 py-2 text-sm bg-slate-50 border border-[#E5E7EB] rounded-xl text-[#0F172A] placeholder-slate-400 focus:bg-white focus:outline-none focus:border-[#22C55E] focus:ring-2 focus:ring-[#DCFCE7] transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1 rounded-full cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right Controls: Date, Notification, Profile */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        {/* Date Display */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-[#E5E7EB] text-xs font-semibold text-slate-600">
          <Calendar className="w-3.5 h-3.5 text-[#16A34A]" />
          <span>{CURRENT_FORMATTED_DATE}</span>
        </div>

        {/* Notifications Icon with Badge & Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2.5 rounded-xl text-slate-600 hover:text-[#0F172A] hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="View notifications"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#22C55E] ring-2 ring-white" />
          </button>

          {/* Notifications Dropdown */}
          {showNotifications && (
            <>
              <div 
                className="fixed inset-0 z-30" 
                onClick={() => setShowNotifications(false)} 
              />
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-[#E5E7EB] p-4 z-40 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-[#0F172A]">Notifications</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A]">
                      2 New
                    </span>
                  </div>
                  <button 
                    onClick={() => setShowNotifications(false)}
                    className="text-xs text-slate-400 hover:text-slate-600"
                  >
                    Mark all read
                  </button>
                </div>

                <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto">
                  {mockNotifications.map((notif) => (
                    <div key={notif.id} className="py-3 flex gap-3 hover:bg-slate-50 px-2 rounded-lg transition-colors">
                      <div className="w-8 h-8 rounded-lg bg-[#DCFCE7] text-[#16A34A] flex items-center justify-center shrink-0 mt-0.5">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-[#0F172A] truncate">{notif.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{notif.description}</p>
                        <span className="text-[10px] text-slate-400 mt-1 block flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {notif.time}
                        </span>
                      </div>
                      {notif.unread && (
                        <div className="w-2 h-2 rounded-full bg-[#22C55E] shrink-0 mt-1.5" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        {/* User Profile Info */}
        <div className="flex items-center gap-3 pl-2 border-l border-[#E5E7EB]">
          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop&q=80"
              alt="User Avatar"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-cover border border-[#E5E7EB]"
            />
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[#22C55E] ring-2 ring-white" />
          </div>

          <div className="hidden md:block text-left">
            <span className="text-sm font-bold text-[#0F172A] block leading-tight">
              {user?.name || 'Dr. Sarah Mitchell'}
            </span>
            <span className="text-[11px] font-medium text-slate-400 block">
              {user?.role === 'admin' ? 'System Administrator' : 'Head of Attendance'}
            </span>
          </div>

          <ChevronDown className="w-4 h-4 text-slate-400 hidden sm:block" />
        </div>
      </div>
    </header>
  );
}
