import React, { useState } from 'react';
import BrandingSection from './components/BrandingSection';
import LoginCard from './components/LoginCard';
import { LogOut, CheckCircle2, ShieldCheck, Clock, Users } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
  };

  const handleSignOut = () => {
    setCurrentUser(null);
    sessionStorage.removeItem('faceattend_auth_token');
  };

  return (
    <main className="min-h-screen bg-white text-[#374151] flex flex-col justify-between selection:bg-[#DCFCE7] selection:text-[#16A34A]">
      {/* If authenticated, show a professional welcome dashboard overview */}
      {currentUser ? (
        <div className="min-h-screen bg-white flex flex-col">
          {/* Top Bar */}
          <header className="border-b border-[#E5E7EB] bg-white sticky top-0 z-30 px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#22C55E] flex items-center justify-center text-white shadow-sm">
                <span className="font-extrabold text-lg">FA</span>
              </div>
              <div>
                <h1 className="text-base font-bold text-[#374151]">FaceAttend Workspace</h1>
                <p className="text-xs text-[#9CA3AF]">
                  Connected as <span className="text-[#16A34A] font-semibold">{currentUser.email || currentUser.name}</span>
                </p>
              </div>
            </div>

            <button
              onClick={handleSignOut}
              className="py-2 px-4 rounded-xl text-xs sm:text-sm font-semibold text-[#374151] bg-[#F9FAFB] border border-[#E5E7EB] hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </header>

          {/* Authenticated Dashboard Quick State */}
          <div className="flex-1 p-6 sm:p-12 max-w-5xl mx-auto w-full">
            <div className="mb-8 p-6 rounded-3xl bg-[#DCFCE7]/40 border border-[#22C55E]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-[#22C55E] text-white flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[#374151]">
                    Session Authenticated Successfully
                  </h2>
                  <p className="text-xs text-[#16A34A] font-medium mt-0.5">
                    Role: {currentUser.role?.toUpperCase() || 'OPERATOR'} · Authentication Method: {currentUser.authMethod || 'Standard Credentials'}
                  </p>
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="py-2.5 px-5 rounded-xl text-xs font-semibold text-white bg-[#22C55E] hover:bg-[#16A34A] transition-all cursor-pointer"
              >
                Return to Login Page
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
              <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs">
                <div className="flex items-center justify-between text-[#9CA3AF] mb-3">
                  <span className="text-xs font-semibold uppercase">Daily Attendance</span>
                  <Users className="w-4 h-4 text-[#16A34A]" />
                </div>
                <div className="text-2xl font-extrabold text-[#374151]">1,284 / 1,320</div>
                <p className="text-xs text-[#16A34A] mt-1 font-medium">97.3% on-time punch</p>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs">
                <div className="flex items-center justify-between text-[#9CA3AF] mb-3">
                  <span className="text-xs font-semibold uppercase">Recognition Terminals</span>
                  <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
                </div>
                <div className="text-2xl font-extrabold text-[#374151]">18 Active</div>
                <p className="text-xs text-[#16A34A] mt-1 font-medium">0 hardware alerts</p>
              </div>

              <div className="p-6 rounded-2xl bg-white border border-[#E5E7EB] shadow-xs">
                <div className="flex items-center justify-between text-[#9CA3AF] mb-3">
                  <span className="text-xs font-semibold uppercase">Avg Verification Speed</span>
                  <Clock className="w-4 h-4 text-[#16A34A]" />
                </div>
                <div className="text-2xl font-extrabold text-[#374151]">0.24s</div>
                <p className="text-xs text-[#16A34A] mt-1 font-medium">Neural face detection v4.2</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* The Enterprise Split-Screen Login Experience */
        <div className="min-h-screen w-full flex flex-col lg:flex-row">
          {/* Left Section: Branding & Facial Biometric Showcase */}
          <div className="w-full lg:w-1/2 xl:w-5/12">
            <BrandingSection />
          </div>

          {/* Right Section: Enterprise Login Card */}
          <div className="w-full lg:w-1/2 xl:w-7/12 flex items-center justify-center bg-white">
            <LoginCard onLoginSuccess={handleLoginSuccess} />
          </div>
        </div>
      )}
    </main>
  );
}
