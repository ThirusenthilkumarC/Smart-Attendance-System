import React from 'react';
import { ScanFace, Check, Building2, Shield } from 'lucide-react';
import BiometricIllustration from './BiometricIllustration';

export default function BrandingSection() {
  return (
    <div className="relative w-full h-full flex flex-col justify-between p-8 sm:p-12 lg:p-16 bg-white overflow-hidden border-b lg:border-b-0 lg:border-r border-[#E5E7EB]">
      {/* Background radial accent glow */}
      <div 
        className="absolute top-0 right-0 w-[500px] h-[500px] bg-gradient-to-br from-[#DCFCE7]/70 via-[#DCFCE7]/20 to-transparent rounded-full blur-3xl pointer-events-none -z-10"
        aria-hidden="true"
      />
      <div 
        className="absolute bottom-0 left-0 w-80 h-80 bg-[#DCFCE7]/40 rounded-full blur-2xl pointer-events-none -z-10"
        aria-hidden="true"
      />

      {/* Top Header & Branding */}
      <div>
        <div className="flex items-center gap-3 mb-10">
          {/* Logo with Green Background */}
          <div className="w-11 h-11 rounded-2xl bg-[#22C55E] flex items-center justify-center shadow-md shadow-[#22C55E]/30 text-white transition-transform hover:scale-105 duration-200">
            <ScanFace className="w-6 h-6 stroke-[2.2]" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight text-[#374151]">
                Face<span className="text-[#22C55E]">Attend</span>
              </span>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-[#DCFCE7] text-[#16A34A] border border-[#22C55E]/20">
                Enterprise
              </span>
            </div>
            <p className="text-xs text-[#9CA3AF] font-medium">
              Biometric Attendance & Workforce System
            </p>
          </div>
        </div>

        {/* Welcome Section */}
        <div className="max-w-md">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#374151] tracking-tight leading-tight">
            Welcome Back!
          </h1>
          <p className="mt-3 text-base text-[#9CA3AF] leading-relaxed">
            Sign in to manage your attendance system.
          </p>
        </div>
      </div>

      {/* Central Face Recognition Illustration */}
      <div className="my-10 lg:my-8 flex justify-center items-center">
        <BiometricIllustration />
      </div>

      {/* Trust & Enterprise Value Points Footer in Left Section */}
      <div className="pt-6 border-t border-[#E5E7EB]">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-[#DCFCE7] flex items-center justify-center shrink-0">
              <Check className="w-3 h-3 text-[#16A34A] stroke-[3]" />
            </div>
            <span className="text-xs text-[#374151] font-medium">
              Live Face Verification
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-[#DCFCE7] flex items-center justify-center shrink-0">
              <Shield className="w-3 h-3 text-[#16A34A] stroke-[3]" />
            </div>
            <span className="text-xs text-[#374151] font-medium">
              99.9% Fraud Prevention
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-[#DCFCE7] flex items-center justify-center shrink-0">
              <Building2 className="w-3 h-3 text-[#16A34A] stroke-[3]" />
            </div>
            <span className="text-xs text-[#374151] font-medium">
              Multi-Branch Sync
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
