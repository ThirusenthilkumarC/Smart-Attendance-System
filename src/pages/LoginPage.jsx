import React from 'react';
import { useNavigate } from 'react-router-dom';
import BrandingSection from '../components/BrandingSection';
import LoginCard from '../components/LoginCard';

export default function LoginPage({ onLoginSuccess }) {
  const navigate = useNavigate();

  const handleSuccess = (user) => {
    if (onLoginSuccess) {
      onLoginSuccess(user);
    }
    navigate('/');
  };

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-white selection:bg-[#DCFCE7] selection:text-[#16A34A]">
      {/* Left Section: Branding & Facial Biometric Showcase */}
      <div className="w-full lg:w-1/2 xl:w-5/12">
        <BrandingSection />
      </div>

      {/* Right Section: Enterprise Login Card */}
      <div className="w-full lg:w-1/2 xl:w-7/12 flex items-center justify-center bg-white">
        <LoginCard onLoginSuccess={handleSuccess} />
      </div>
    </div>
  );
}
