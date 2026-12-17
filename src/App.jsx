import React, { useState } from 'react';
import BrandingSection from './components/BrandingSection';
import LoginCard from './components/LoginCard';
import DashboardPage from './components/DashboardPage';
import { authService } from './services/authService';

export default function App() {
  // Allow direct access to the requested Dashboard while keeping the Login page intact
  const [currentView, setCurrentView] = useState('dashboard');
  const [currentUser, setCurrentUser] = useState({
    name: 'Dr. Sarah Mitchell',
    email: 'sarah.mitchell@faceattend.edu',
    role: 'admin',
    department: 'Attendance & Biometrics',
  });

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    setCurrentView('dashboard');
  };

  const handleLogout = async () => {
    await authService.logout();
    setCurrentView('login');
  };

  return (
    <div className="min-h-screen bg-white">
      {currentView === 'dashboard' ? (
        <DashboardPage
          user={currentUser}
          onUserAuthenticated={(authedUser) => setCurrentUser(authedUser)}
          onLogout={handleLogout}
        />
      ) : (
        /* Preserved Login Page */
        <div className="relative min-h-screen w-full flex flex-col lg:flex-row bg-white selection:bg-[#DCFCE7] selection:text-[#16A34A]">
          {/* Quick link to return to Dashboard during development / review */}
          <button
            onClick={() => setCurrentView('dashboard')}
            className="fixed top-4 right-4 z-50 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#16A34A] bg-[#DCFCE7] border border-[#22C55E]/30 shadow-sm hover:bg-[#22C55E] hover:text-white transition-all cursor-pointer"
          >
            ← Open Smart Attendance Dashboard
          </button>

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
    </div>
  );
}
